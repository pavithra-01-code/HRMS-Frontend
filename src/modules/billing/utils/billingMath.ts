import { differenceInCalendarDays, parseISO } from 'date-fns';

import {
  BASE_PRODUCT,
  GST_RATE,
  MONTHS_PER_YEAR,
  SEAT_PURCHASE_LIMITS,
  type InvoiceStatus,
  type SeatProduct,
} from '../constants/billing.constants';
import type { Invoice, InvoiceLine, SeatLine } from '../types/billing.types';

/** Indian financial years start on 1 April. */
const FY_START_MONTH = 3;

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export const seatUsagePercent = (line: Pick<SeatLine, 'active' | 'licensed'>) =>
  percent(line.active, line.licensed);

export const gstOn = (subtotal: number) => Math.round(subtotal * GST_RATE);

export function invoiceTotals(lines: readonly InvoiceLine[]) {
  const subtotal = lines.reduce((total, line) => total + line.amount, 0);
  const gst = gstOn(subtotal);
  return { subtotal, gst, total: subtotal + gst };
}

/** Yearly list price of the licensed seats, excluding GST. */
export const annualSubtotal = (seats: readonly SeatLine[]) =>
  seats.reduce((total, line) => total + line.licensed * line.monthlyPrice * MONTHS_PER_YEAR, 0);

export interface SeatQuote {
  remainingDays: number;
  termDays: number;
  /** Pro-rated price per seat for the rest of the term. */
  unitPrice: number;
  subtotal: number;
  gst: number;
  total: number;
  /** What the seats add to the renewal invoice, excluding GST. */
  annualIncrease: number;
}

interface SeatQuoteInput {
  quantity: number;
  monthlyPrice: number;
  /** Date the seats start (yyyy-MM-dd). */
  from: string;
  termStart: string;
  renewalDate: string;
}

/** Seats bought mid-term are charged for the days left until renewal, in whole rupees. */
export function proRatedSeatCost({
  quantity,
  monthlyPrice,
  from,
  termStart,
  renewalDate,
}: SeatQuoteInput): SeatQuote {
  const renewal = parseISO(renewalDate);
  const termDays = Math.max(1, differenceInCalendarDays(renewal, parseISO(termStart)));
  const remainingDays = Math.min(
    termDays,
    Math.max(0, differenceInCalendarDays(renewal, parseISO(from))),
  );
  const annualPerSeat = monthlyPrice * MONTHS_PER_YEAR;
  const seats = Math.max(0, Math.floor(quantity));
  const unitPrice = Math.round((annualPerSeat * remainingDays) / termDays);
  const subtotal = unitPrice * seats;
  const gst = gstOn(subtotal);
  return {
    remainingDays,
    termDays,
    unitPrice,
    subtotal,
    gst,
    total: subtotal + gst,
    annualIncrease: annualPerSeat * seats,
  };
}

/** Add-ons cannot be licensed for more people than Core HR covers. */
export function maxPurchasable(product: SeatProduct, seats: readonly SeatLine[]): number {
  if (product === BASE_PRODUCT) return SEAT_PURCHASE_LIMITS.max;
  const base = seats.find((line) => line.product === BASE_PRODUCT)?.licensed ?? 0;
  const current = seats.find((line) => line.product === product)?.licensed ?? 0;
  return Math.max(0, Math.min(SEAT_PURCHASE_LIMITS.max, base - current));
}

/** A due invoice becomes overdue the day after its due date. */
export function resolveInvoiceStatus(
  invoice: Pick<Invoice, 'status' | 'dueOn'>,
  today: string,
): InvoiceStatus {
  if (invoice.status === 'PAID') return 'PAID';
  return invoice.dueOn < today ? 'OVERDUE' : 'DUE';
}

export function outstanding(invoices: readonly Invoice[]) {
  const unpaid = invoices.filter((invoice) => invoice.status !== 'PAID');
  return {
    amount: unpaid.reduce((total, invoice) => total + invoice.total, 0),
    due: unpaid.filter((invoice) => invoice.status === 'DUE').length,
    overdue: unpaid.filter((invoice) => invoice.status === 'OVERDUE').length,
  };
}

/** The financial year containing `date`, e.g. 1 April 2026 – 31 March 2027 is "2026–27". */
export function financialYear(date: Date) {
  const startYear = date.getMonth() >= FY_START_MONTH ? date.getFullYear() : date.getFullYear() - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return {
    start: `${startYear}-04-01`,
    end: `${startYear + 1}-03-31`,
    label: `${startYear}–${endShort}`,
    code: `${String(startYear % 100).padStart(2, '0')}-${endShort}`,
  };
}

/** Paid invoices settled within the financial year containing `today`. */
export function spendInFinancialYear(invoices: readonly Invoice[], today: Date) {
  const { start, end } = financialYear(today);
  const paid = invoices.filter(
    (invoice) => invoice.paidOn !== undefined && invoice.paidOn >= start && invoice.paidOn <= end,
  );
  return { amount: paid.reduce((total, invoice) => total + invoice.total, 0), count: paid.length };
}

export interface InvoiceCsvRow {
  item: string;
  quantity: number | '';
  unitPrice: number | '';
  amount: number;
}

/** Line items followed by the subtotal, GST and total rows, as on the printed invoice. */
export function invoiceCsvRows(invoice: Invoice): InvoiceCsvRow[] {
  return [
    ...invoice.lines.map((line) => ({
      item: line.description,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      amount: line.amount,
    })),
    { item: 'Subtotal', quantity: '', unitPrice: '', amount: invoice.subtotal },
    {
      item: `IGST @ ${Math.round(GST_RATE * 100)}%`,
      quantity: '',
      unitPrice: '',
      amount: invoice.gst,
    },
    { item: 'Total', quantity: '', unitPrice: '', amount: invoice.total },
  ];
}
