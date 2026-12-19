import { describe, expect, it } from 'vitest';

import type { Invoice, SeatLine } from '../types/billing.types';

import {
  annualSubtotal,
  financialYear,
  invoiceCsvRows,
  invoiceTotals,
  maxPurchasable,
  outstanding,
  proRatedSeatCost,
  resolveInvoiceStatus,
  seatUsagePercent,
  spendInFinancialYear,
} from './billingMath';

const seats: SeatLine[] = [
  { product: 'CORE', licensed: 75, active: 60, monthlyPrice: 199 },
  { product: 'PAYROLL', licensed: 70, active: 60, monthlyPrice: 79 },
  { product: 'LEARNING', licensed: 75, active: 40, monthlyPrice: 49 },
];

const invoice = (overrides: Partial<Invoice>): Invoice => ({
  id: 'i',
  number: 'INV/26-27/00001',
  periodStart: '2026-02-01',
  periodEnd: '2027-01-31',
  issuedOn: '2026-02-01',
  dueOn: '2026-02-16',
  status: 'PAID',
  lines: [{ description: 'Core HR', quantity: 10, unitPrice: 2388, amount: 23880 }],
  subtotal: 23880,
  gst: 4298,
  total: 28178,
  ...overrides,
});

describe('proRatedSeatCost', () => {
  const term = { termStart: '2026-02-01', renewalDate: '2027-02-01', monthlyPrice: 199 };

  it('charges a full year at the start of the term', () => {
    const quote = proRatedSeatCost({ ...term, quantity: 5, from: '2026-02-01' });
    expect(quote.termDays).toBe(365);
    expect(quote.remainingDays).toBe(365);
    expect(quote.unitPrice).toBe(2388);
    expect(quote.subtotal).toBe(11940);
    expect(quote.gst).toBe(2149);
    expect(quote.total).toBe(14089);
    expect(quote.annualIncrease).toBe(11940);
  });

  it('charges only the days left until renewal', () => {
    const quote = proRatedSeatCost({ ...term, quantity: 10, from: '2026-10-08' });
    expect(quote.remainingDays).toBe(116);
    expect(quote.unitPrice).toBe(759);
    expect(quote.subtotal).toBe(7590);
    expect(quote.gst).toBe(1366);
    expect(quote.total).toBe(8956);
  });

  it('never charges for days outside the term or for a negative quantity', () => {
    expect(proRatedSeatCost({ ...term, quantity: 5, from: '2027-03-01' }).total).toBe(0);
    expect(proRatedSeatCost({ ...term, quantity: 5, from: '2025-12-01' }).remainingDays).toBe(365);
    expect(proRatedSeatCost({ ...term, quantity: -3, from: '2026-10-08' }).total).toBe(0);
  });
});

describe('seats', () => {
  it('measures usage and the annual list price', () => {
    expect(seatUsagePercent({ active: 60, licensed: 75 })).toBe(80);
    expect(seatUsagePercent({ active: 0, licensed: 0 })).toBe(0);
    expect(annualSubtotal(seats)).toBe(75 * 199 * 12 + 70 * 79 * 12 + 75 * 49 * 12);
  });

  it('caps add-ons at the Core HR seats', () => {
    expect(maxPurchasable('CORE', seats)).toBe(500);
    expect(maxPurchasable('PAYROLL', seats)).toBe(5);
    expect(maxPurchasable('LEARNING', seats)).toBe(0);
    expect(maxPurchasable('RECRUITMENT', seats)).toBe(75);
  });
});

describe('invoices', () => {
  it('adds GST to the line items', () => {
    expect(
      invoiceTotals([
        { description: 'A', quantity: 1, unitPrice: 1000, amount: 1000 },
        { description: 'B', quantity: 2, unitPrice: 250, amount: 500 },
      ]),
    ).toEqual({ subtotal: 1500, gst: 270, total: 1770 });
  });

  it('turns unpaid invoices overdue after the due date', () => {
    expect(resolveInvoiceStatus({ status: 'DUE', dueOn: '2026-10-08' }, '2026-10-08')).toBe('DUE');
    expect(resolveInvoiceStatus({ status: 'DUE', dueOn: '2026-10-07' }, '2026-10-08')).toBe(
      'OVERDUE',
    );
    expect(resolveInvoiceStatus({ status: 'PAID', dueOn: '2026-01-01' }, '2026-10-08')).toBe(
      'PAID',
    );
  });

  it('sums what is outstanding', () => {
    expect(
      outstanding([
        invoice({}),
        invoice({ status: 'DUE', total: 1000 }),
        invoice({ status: 'OVERDUE', total: 500 }),
      ]),
    ).toEqual({ amount: 1500, due: 1, overdue: 1 });
  });

  it('counts spend in the Indian financial year', () => {
    expect(financialYear(new Date(2026, 9, 8))).toEqual({
      start: '2026-04-01',
      end: '2027-03-31',
      label: '2026–27',
      code: '26-27',
    });
    expect(financialYear(new Date(2026, 2, 31)).label).toBe('2025–26');
    expect(
      spendInFinancialYear(
        [
          invoice({ paidOn: '2026-03-31', total: 100 }),
          invoice({ paidOn: '2026-04-01', total: 200 }),
          invoice({ paidOn: '2026-09-15', total: 300 }),
          invoice({ status: 'DUE', total: 400 }),
        ],
        new Date(2026, 9, 8),
      ),
    ).toEqual({ amount: 500, count: 2 });
  });

  it('exports line items followed by the totals', () => {
    const rows = invoiceCsvRows(invoice({}));
    expect(rows.map((row) => row.item)).toEqual(['Core HR', 'Subtotal', 'IGST @ 18%', 'Total']);
    expect(rows.at(-1)?.amount).toBe(28178);
  });
});
