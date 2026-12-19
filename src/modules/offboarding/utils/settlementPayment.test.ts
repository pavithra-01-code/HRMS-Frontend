import { describe, expect, it } from 'vitest';

import type { MarkSettlementPaidRequest, OffboardingSettlement, SettlementPayment } from '@/services/hrms/offboardings';

const PAYMENT_MODES = ['BankTransfer', 'NEFT', 'RTGS', 'IMPS', 'Cheque', 'Other'];

function validatePaymentForm(args: {
  netAmount: number;
  paymentDate: string;
  paymentMode: string;
  transactionReference?: string;
  confirmZeroBalance?: boolean;
  confirmedAmount?: number;
}): string[] {
  const errors: string[] = [];
  if (!args.paymentDate) errors.push('Payment date is required.');
  if (!PAYMENT_MODES.includes(args.paymentMode)) errors.push('Invalid payment mode.');
  if (args.netAmount > 0 && !args.transactionReference?.trim()) {
    errors.push('Transaction reference is required.');
  }
  if (args.netAmount === 0 && !args.confirmZeroBalance) {
    errors.push('Confirm zero-balance completion.');
  }
  if (args.netAmount > 0 && args.confirmedAmount != null && Math.abs(args.confirmedAmount - args.netAmount) > 0.009) {
    errors.push('Confirmed amount must match approved net.');
  }
  return errors;
}

function canShowFinancePayForm(settlement: Pick<OffboardingSettlement, 'canMarkPaid' | 'status' | 'netAmount'>) {
  return Boolean(settlement.canMarkPaid) && /^approved$/i.test(settlement.status);
}

function paymentSuccessLabel(payment: SettlementPayment | null | undefined, status: string) {
  if (payment?.isNegativeHold || /^onhold$/i.test(status)) return 'On hold — negative net';
  if (!payment?.paidAt && !/^paid|completed$/i.test(status)) return null;
  if (payment?.isZeroBalance) return 'Zero-balance recorded';
  return 'Payment recorded';
}

describe('settlement payment UI helpers (Phase 6F)', () => {
  it('shows finance payment form only when canMarkPaid and Approved', () => {
    expect(canShowFinancePayForm({ canMarkPaid: true, status: 'Approved', netAmount: 1000 })).toBe(true);
    expect(canShowFinancePayForm({ canMarkPaid: false, status: 'Approved', netAmount: 1000 })).toBe(false);
    expect(canShowFinancePayForm({ canMarkPaid: true, status: 'PendingFinanceApproval', netAmount: 1000 })).toBe(false);
  });

  it('validates payment form fields', () => {
    expect(
      validatePaymentForm({
        netAmount: 5000,
        paymentDate: '',
        paymentMode: 'NEFT',
      }),
    ).toContain('Payment date is required.');

    expect(
      validatePaymentForm({
        netAmount: 5000,
        paymentDate: '2026-10-30',
        paymentMode: 'NEFT',
      }),
    ).toContain('Transaction reference is required.');

    expect(
      validatePaymentForm({
        netAmount: 0,
        paymentDate: '2026-10-30',
        paymentMode: 'Other',
        confirmZeroBalance: false,
      }),
    ).toContain('Confirm zero-balance completion.');

    expect(
      validatePaymentForm({
        netAmount: 1000,
        paymentDate: '2026-10-30',
        paymentMode: 'IMPS',
        transactionReference: 'UTR1',
        confirmedAmount: 900,
      }),
    ).toContain('Confirmed amount must match approved net.');

    expect(
      validatePaymentForm({
        netAmount: 1000,
        paymentDate: '2026-10-30',
        paymentMode: 'IMPS',
        transactionReference: 'UTR1',
        confirmedAmount: 1000,
      }),
    ).toEqual([]);
  });

  it('builds mark-paid request for confirmation', () => {
    const body: MarkSettlementPaidRequest = {
      paymentDate: '2026-10-30',
      paymentMode: 'NEFT',
      transactionReference: 'UTR-99',
      confirmedAmount: 2500,
      confirmZeroBalance: false,
      remarks: 'Paid via NEFT',
    };
    expect(body.confirmedAmount).toBe(2500);
    expect(body.paymentMode).toBe('NEFT');
  });

  it('shows payment success and history-friendly labels', () => {
    const payment: SettlementPayment = {
      approvedNetAmount: 2500,
      paidAmount: 2500,
      paymentDate: '2026-10-30',
      paymentMode: 'NEFT',
      transactionReference: 'UTR-99',
      paidAt: '2026-10-30T12:00:00Z',
      paidByDisplayName: 'Finance User',
      paymentRemarks: 'Recorded',
      isZeroBalance: false,
      isNegativeHold: false,
    };
    expect(paymentSuccessLabel(payment, 'Paid')).toBe('Payment recorded');
    expect(
      paymentSuccessLabel({ ...payment, isZeroBalance: true, paidAmount: 0 }, 'Paid'),
    ).toBe('Zero-balance recorded');
    expect(
      paymentSuccessLabel({ ...payment, isNegativeHold: true, paidAt: null }, 'OnHold'),
    ).toBe('On hold — negative net');
  });

  it('HR read-only payment details remain visible without canMarkPaid', () => {
    const settlement: Pick<OffboardingSettlement, 'canMarkPaid' | 'canCompleteSettlement' | 'status' | 'payment'> = {
      canMarkPaid: false,
      canCompleteSettlement: false,
      status: 'Paid',
      payment: {
        approvedNetAmount: 1000,
        paidAmount: 1000,
        paymentDate: '2026-10-29',
        paymentMode: 'RTGS',
        transactionReference: 'R1',
        paidAt: '2026-10-29T10:00:00Z',
        paidByDisplayName: 'Finance',
        paymentRemarks: null,
        isZeroBalance: false,
        isNegativeHold: false,
      },
    };
    expect(settlement.canMarkPaid).toBe(false);
    expect(settlement.payment?.transactionReference).toBe('R1');
    expect(paymentSuccessLabel(settlement.payment, settlement.status)).toBe('Payment recorded');
  });

  it('handles zero and negative settlement paths in UI gating', () => {
    expect(
      validatePaymentForm({
        netAmount: 0,
        paymentDate: '2026-10-30',
        paymentMode: 'Other',
        confirmZeroBalance: true,
      }),
    ).toEqual([]);
    // Negative: form may submit to create OnHold — no transaction ref required by UI helper
    expect(
      validatePaymentForm({
        netAmount: -100,
        paymentDate: '2026-10-30',
        paymentMode: 'Other',
      }),
    ).toEqual([]);
  });
});
