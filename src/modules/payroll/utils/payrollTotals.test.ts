import { describe, expect, it } from 'vitest';

import type { PayrollEntry } from '../types/payroll.types';

import { isUnusualVariance, payrollTotals, percentLabel, variance } from './payrollTotals';

function entry(net: number, extra: Partial<PayrollEntry> = {}): PayrollEntry {
  return {
    employee: { id: String(net), code: 'EMP', fullName: 'Test' },
    designation: 'Engineer',
    departmentId: 'dep-eng',
    departmentName: 'Engineering',
    payDays: 31,
    lopDays: 0,
    earnings: [],
    deductions: [],
    gross: net + 1000,
    totalDeductions: 1000,
    net,
    employerContributions: 500,
    bankAccount: 'XXXX1234',
    held: false,
    flags: [],
    ...extra,
  };
}

describe('payroll totals', () => {
  it('keeps held salaries out of the payable amount', () => {
    const totals = payrollTotals([entry(50_000), entry(30_000, { held: true })]);
    expect(totals).toMatchObject({
      gross: 82_000,
      deductions: 2_000,
      net: 80_000,
      employerCost: 83_000,
      payable: 50_000,
      paid: 1,
      held: 1,
    });
  });

  it('measures the change against last month', () => {
    expect(variance(entry(55_000, { previousNet: 50_000 }))).toBeCloseTo(0.1);
    expect(variance(entry(55_000))).toBeUndefined();
    expect(isUnusualVariance(0.12)).toBe(true);
    expect(isUnusualVariance(-0.05)).toBe(false);
    expect(percentLabel(0.123)).toBe('+12.3%');
    expect(percentLabel(-0.05)).toBe('-5%');
  });
});
