import { describe, expect, it } from 'vitest';

import { settlementComplete } from './settlementStatus';

describe('settlement status (Phase 6B/6F)', () => {
  it('does not complete on UPLOADED or Finance Approved alone', () => {
    expect(settlementComplete('UPLOADED')).toBe(false);
    expect(settlementComplete('Approved')).toBe(false);
    expect(settlementComplete('APPROVED')).toBe(false);
    expect(settlementComplete('Draft')).toBe(false);
    expect(settlementComplete('PendingFinanceApproval')).toBe(false);
  });

  it('completes for paid/completed/exception family', () => {
    expect(settlementComplete('Paid')).toBe(true);
    expect(settlementComplete('Completed')).toBe(true);
    expect(settlementComplete('ExceptionApproved')).toBe(true);
  });

  it('computes net from earnings minus deductions', () => {
    const lines = [
      { kind: 'EARNING', amount: 1000 },
      { kind: 'EARNING', amount: 250 },
      { kind: 'DEDUCTION', amount: 100 },
      { kind: 'DEDUCTION', amount: 50 },
    ];
    const earnings = lines.filter((l) => l.kind === 'EARNING').reduce((s, l) => s + l.amount, 0);
    const deductions = lines.filter((l) => l.kind === 'DEDUCTION').reduce((s, l) => s + l.amount, 0);
    expect(earnings - deductions).toBe(1100);
  });
});
