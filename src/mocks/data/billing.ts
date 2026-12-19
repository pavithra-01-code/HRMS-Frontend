import {
  addDays,
  addMonths,
  endOfMonth,
  format,
  isBefore,
  parseISO,
  startOfMonth,
  subDays,
  subMonths,
  subYears,
} from 'date-fns';

import {
  INVOICE_NET_DAYS,
  MONTHS_PER_YEAR,
  SEAT_PRODUCT_META,
  USAGE_MONTHS,
  type SeatProduct,
} from '@/modules/billing/constants/billing.constants';
import type {
  BillingPlan,
  Invoice,
  InvoiceLine,
  SeatLine,
  UsageMonth,
} from '@/modules/billing/types/billing.types';
import {
  financialYear,
  invoiceTotals,
  proRatedSeatCost,
} from '@/modules/billing/utils/billingMath';
import { toISODate } from '@/utils/date/parseDate';

import { between, createRandom } from './random';
import { rosterEmployees } from './shifts';

const USAGE_SEED = 3301;
const MONTH_FORMAT = 'yyyy-MM';
/** The term renews on the first day of the month after this many months. */
const RENEWAL_IN_MONTHS = 3;
const TRUE_UP_MONTHS_AGO = 4;
const TRUE_UP_DAY = 10;
const SEQUENCE_PAD = 5;

/** List price per seat per month (₹, excluding GST) on the customer's contract. */
export const SEAT_PRICES: Record<SeatProduct, number> = {
  CORE: 199,
  PAYROLL: 79,
  RECRUITMENT: 59,
  LEARNING: 49,
};

/** Core HR seats over time: previous term, current term, after the mid-term true-up. */
const CORE_SEATS = { previousTerm: 65, termStart: 70, afterTrueUp: 75 } as const;
const RECRUITMENT_SEATS = { previousTerm: 10, termStart: 15 } as const;
const LEARNING_SEATS = { licensed: 50, active: 41 } as const;
const RECRUITMENT_ACTIVE = 12;

export function createBillingPlan(now = new Date()): BillingPlan {
  const renewal = addDays(endOfMonth(addMonths(now, RENEWAL_IN_MONTHS)), 1);
  return {
    name: 'Enterprise',
    cycle: 'ANNUAL',
    termStart: toISODate(subYears(renewal, 1)),
    renewalDate: toISODate(renewal),
    paymentMethod: {
      type: 'NACH',
      provider: 'HDFC Bank',
      last4: '4417',
      reference: 'UMRN HDFC7021804417',
    },
    billingContact: { name: 'Kavita Menon', email: 'accounts.payable@demo.com' },
    gstin: '29AAGCD4821K1Z5',
    accountManager: 'Arjun Nair',
  };
}

export function createSeats(): SeatLine[] {
  const active = rosterEmployees().length;
  return [
    {
      product: 'CORE',
      licensed: CORE_SEATS.afterTrueUp,
      active,
      monthlyPrice: SEAT_PRICES.CORE,
    },
    {
      product: 'PAYROLL',
      licensed: CORE_SEATS.afterTrueUp,
      active,
      monthlyPrice: SEAT_PRICES.PAYROLL,
    },
    {
      product: 'RECRUITMENT',
      licensed: RECRUITMENT_SEATS.termStart,
      active: RECRUITMENT_ACTIVE,
      monthlyPrice: SEAT_PRICES.RECRUITMENT,
    },
    {
      product: 'LEARNING',
      licensed: LEARNING_SEATS.licensed,
      active: LEARNING_SEATS.active,
      monthlyPrice: SEAT_PRICES.LEARNING,
    },
  ];
}

const trueUpDate = (now: Date) =>
  addDays(startOfMonth(subMonths(now, TRUE_UP_MONTHS_AGO)), TRUE_UP_DAY - 1);

/** Core HR seats active per month, ending with this month's head count. */
export function createUsage(plan: BillingPlan, now = new Date()): UsageMonth[] {
  const random = createRandom(USAGE_SEED);
  const termStart = parseISO(plan.termStart);
  const trueUp = trueUpDate(now);
  let active = rosterEmployees().length;
  const usage: UsageMonth[] = [];
  for (let back = 0; back < USAGE_MONTHS; back += 1) {
    const month = subMonths(startOfMonth(now), back);
    const monthEnd = endOfMonth(month);
    const licensed = isBefore(monthEnd, termStart)
      ? CORE_SEATS.previousTerm
      : isBefore(monthEnd, trueUp)
        ? CORE_SEATS.termStart
        : CORE_SEATS.afterTrueUp;
    active = Math.min(active, licensed);
    usage.unshift({ month: format(month, MONTH_FORMAT), active, licensed });
    active -= between(random, 0, 2);
  }
  return usage;
}

export function annualLine(product: SeatProduct, seats: number): InvoiceLine {
  const unitPrice = SEAT_PRICES[product] * MONTHS_PER_YEAR;
  return {
    description: `${SEAT_PRODUCT_META[product].label} subscription · ${seats} seats × ${MONTHS_PER_YEAR} months`,
    quantity: seats,
    unitPrice,
    amount: unitPrice * seats,
  };
}

export function proRataLine(
  product: SeatProduct,
  seats: number,
  from: string,
  term: Pick<BillingPlan, 'termStart' | 'renewalDate'>,
): InvoiceLine {
  const quote = proRatedSeatCost({
    quantity: seats,
    monthlyPrice: SEAT_PRICES[product],
    from,
    termStart: term.termStart,
    renewalDate: term.renewalDate,
  });
  return {
    description: `${SEAT_PRODUCT_META[product].label} · ${seats} additional seats, pro rata ${quote.remainingDays} of ${quote.termDays} days`,
    quantity: seats,
    unitPrice: quote.unitPrice,
    amount: quote.subtotal,
  };
}

interface InvoiceDraft {
  sequence: number;
  issuedOn: Date;
  periodStart: string;
  periodEnd: string;
  lines: InvoiceLine[];
  /** Days after issue it was paid; unpaid when omitted. */
  paidAfterDays?: number;
}

export function buildInvoice({
  sequence,
  issuedOn,
  periodStart,
  periodEnd,
  lines,
  paidAfterDays,
}: InvoiceDraft): Invoice {
  const number = `INV/${financialYear(issuedOn).code}/${String(sequence).padStart(SEQUENCE_PAD, '0')}`;
  return {
    id: `invoice-${sequence}`,
    number,
    periodStart,
    periodEnd,
    issuedOn: toISODate(issuedOn),
    dueOn: toISODate(addDays(issuedOn, INVOICE_NET_DAYS)),
    paidOn: paidAfterDays === undefined ? undefined : toISODate(addDays(issuedOn, paidAfterDays)),
    status: paidAfterDays === undefined ? 'DUE' : 'PAID',
    lines,
    ...invoiceTotals(lines),
  };
}

const SERVICES_FEE = 45000;
const LEARNING_INVOICE_DAYS_AGO = 40;
const SERVICES_INVOICE_DAYS_AGO = 6;
const PREVIOUS_TRUE_UP_MONTHS = 5;

/** Sequence number for the next invoice raised in the demo. */
export const NEXT_INVOICE_SEQUENCE = 668;

/** Two years of invoices, newest first: renewals, true-ups, an add-on and services. */
export function createInvoices(plan: BillingPlan, now = new Date()): Invoice[] {
  const termStart = parseISO(plan.termStart);
  const previousStart = subYears(termStart, 1);
  const previousTerm = { termStart: toISODate(previousStart), renewalDate: plan.termStart };
  const termEnd = toISODate(subDays(parseISO(plan.renewalDate), 1));
  const previousTrueUp = addMonths(previousStart, PREVIOUS_TRUE_UP_MONTHS);
  const trueUp = trueUpDate(now);
  const learningOn = subDays(now, LEARNING_INVOICE_DAYS_AGO);
  const servicesOn = subDays(now, SERVICES_INVOICE_DAYS_AGO);

  return [
    buildInvoice({
      sequence: 667,
      issuedOn: servicesOn,
      periodStart: toISODate(servicesOn),
      periodEnd: toISODate(servicesOn),
      lines: [
        {
          description: 'Implementation services · biometric device integration (eSSL, 3 sites)',
          quantity: 1,
          unitPrice: SERVICES_FEE,
          amount: SERVICES_FEE,
        },
      ],
    }),
    buildInvoice({
      sequence: 641,
      issuedOn: learningOn,
      periodStart: toISODate(learningOn),
      periodEnd: termEnd,
      lines: [proRataLine('LEARNING', LEARNING_SEATS.licensed, toISODate(learningOn), plan)],
    }),
    buildInvoice({
      sequence: 588,
      issuedOn: trueUp,
      periodStart: toISODate(trueUp),
      periodEnd: termEnd,
      paidAfterDays: 11,
      lines: [
        proRataLine('CORE', CORE_SEATS.afterTrueUp - CORE_SEATS.termStart, toISODate(trueUp), plan),
        proRataLine(
          'PAYROLL',
          CORE_SEATS.afterTrueUp - CORE_SEATS.termStart,
          toISODate(trueUp),
          plan,
        ),
      ],
    }),
    buildInvoice({
      sequence: 517,
      issuedOn: termStart,
      periodStart: plan.termStart,
      periodEnd: termEnd,
      paidAfterDays: 4,
      lines: [
        annualLine('CORE', CORE_SEATS.termStart),
        annualLine('PAYROLL', CORE_SEATS.termStart),
        annualLine('RECRUITMENT', RECRUITMENT_SEATS.termStart),
      ],
    }),
    buildInvoice({
      sequence: 452,
      issuedOn: previousTrueUp,
      periodStart: toISODate(previousTrueUp),
      periodEnd: toISODate(subDays(termStart, 1)),
      paidAfterDays: 9,
      lines: [
        proRataLine(
          'RECRUITMENT',
          RECRUITMENT_SEATS.termStart - RECRUITMENT_SEATS.previousTerm,
          toISODate(previousTrueUp),
          previousTerm,
        ),
      ],
    }),
    buildInvoice({
      sequence: 401,
      issuedOn: previousStart,
      periodStart: toISODate(previousStart),
      periodEnd: toISODate(subDays(termStart, 1)),
      paidAfterDays: 6,
      lines: [
        annualLine('CORE', CORE_SEATS.previousTerm),
        annualLine('PAYROLL', CORE_SEATS.previousTerm),
        annualLine('RECRUITMENT', RECRUITMENT_SEATS.previousTerm),
      ],
    }),
  ];
}
