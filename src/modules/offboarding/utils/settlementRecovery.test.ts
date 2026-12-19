import { describe, expect, it } from 'vitest';

import type { SettlementLine, SettlementRecoveryItem } from '@/services/hrms/offboardings';

function settlementNet(lines: SettlementLine[]) {
  const earnings = lines.filter((l) => l.kind === 'EARNING').reduce((s, l) => s + Number(l.amount || 0), 0);
  const deductions = lines.filter((l) => l.kind === 'DEDUCTION').reduce((s, l) => s + Number(l.amount || 0), 0);
  return { earnings, deductions, net: earnings - deductions };
}

function applyRecoveries(
  lines: SettlementLine[],
  recoveries: SettlementRecoveryItem[],
  manualKeys: string[] = [],
): SettlementLine[] {
  const next = lines.map((line) => ({ ...line }));
  const byKey = new Map<string, number>();
  for (const item of recoveries) {
    if (item.eligibility === 'Excluded' || item.eligibility === 'AlreadyPaid') continue;
    if (item.eligibility === 'RequiresHrReview' && item.appliedAmount === 0) continue;
    byKey.set(item.lineKey, (byKey.get(item.lineKey) ?? 0) + item.appliedAmount);
  }
  for (const [key, amount] of byKey) {
    if (manualKeys.includes(key)) continue;
    const idx = next.findIndex((line) => line.key === key);
    const line = next[idx];
    if (idx >= 0 && line) next[idx] = { ...line, amount };
  }
  return next;
}

describe('settlement recovery UI helpers (Phase 6D)', () => {
  const baseLines: SettlementLine[] = [
    { key: 'pending_salary', label: 'Pending salary', kind: 'EARNING', amount: 5000 },
    { key: 'bonus', label: 'Bonus', kind: 'EARNING', amount: 0 },
    { key: 'loan_recovery', label: 'Loan recovery', kind: 'DEDUCTION', amount: 0 },
    { key: 'asset_recovery', label: 'Asset recovery', kind: 'DEDUCTION', amount: 0 },
    { key: 'notice_recovery', label: 'Notice recovery', kind: 'DEDUCTION', amount: 0 },
  ];

  it('treats bonus as earning in net calculation', () => {
    const recoveries: SettlementRecoveryItem[] = [
      {
        category: 'Bonus',
        lineKey: 'bonus',
        kind: 'EARNING',
        sourceId: 'b1',
        sourceType: 'Bonus',
        reference: 'Performance',
        suggestedAmount: 1500,
        appliedAmount: 1500,
        eligibility: 'Eligible',
        explanation: 'Approved unpaid bonus',
        manuallyAdjusted: false,
      },
    ];
    const lines = applyRecoveries(baseLines, recoveries);
    expect(settlementNet(lines)).toEqual({ earnings: 6500, deductions: 0, net: 6500 });
  });

  it('preserves manual loan_recovery on recalculation apply', () => {
    const withManual = baseLines.map((line) =>
      line.key === 'loan_recovery' ? { ...line, amount: 500 } : line,
    );
    const recoveries: SettlementRecoveryItem[] = [
      {
        category: 'Loan',
        lineKey: 'loan_recovery',
        kind: 'DEDUCTION',
        sourceId: 'l1',
        sourceType: 'Loan',
        reference: 'Active',
        suggestedAmount: 12000,
        appliedAmount: 12000,
        eligibility: 'SuggestedRequiresReview',
        explanation: 'Outstanding',
        manuallyAdjusted: true,
      },
    ];
    const lines = applyRecoveries(withManual, recoveries, ['loan_recovery']);
    expect(lines.find((l) => l.key === 'loan_recovery')?.amount).toBe(500);
  });

  it('shows warnings for requires-review recoveries without inventing amounts', () => {
    const recoveries: SettlementRecoveryItem[] = [
      {
        category: 'Notice',
        lineKey: 'notice_recovery',
        kind: 'DEDUCTION',
        sourceId: 'n1',
        sourceType: 'OffboardingNotice',
        reference: 'shortfall 10',
        suggestedAmount: 0,
        appliedAmount: 0,
        eligibility: 'RequiresHrReview',
        explanation: 'No configured daily rate policy',
        manuallyAdjusted: false,
      },
    ];
    const warnings = recoveries
      .filter((item) => item.eligibility === 'RequiresHrReview' || item.eligibility === 'SuggestedRequiresReview')
      .map((item) => `${item.category}: ${item.explanation}`);
    expect(warnings[0]).toMatch(/daily rate/i);
    const lines = applyRecoveries(baseLines, recoveries);
    expect(lines.find((l) => l.key === 'notice_recovery')?.amount).toBe(0);
  });

  it('excludes already-paid sources from applied totals', () => {
    const recoveries: SettlementRecoveryItem[] = [
      {
        category: 'Bonus',
        lineKey: 'bonus',
        kind: 'EARNING',
        sourceId: 'b2',
        sourceType: 'Bonus',
        reference: 'Festive',
        suggestedAmount: 1000,
        appliedAmount: 0,
        eligibility: 'AlreadyPaid',
        explanation: 'Linked to Released run',
        manuallyAdjusted: false,
      },
    ];
    const lines = applyRecoveries(baseLines, recoveries);
    expect(lines.find((l) => l.key === 'bonus')?.amount).toBe(0);
  });
});
