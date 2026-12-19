import { describe, expect, it } from 'vitest';

import type { EmployeeBalances, LeaveBalance, LeavePolicy } from '../types/leave.types';

import { encashableDays, entitledDays, formatDays, monthlyCredit, totalsOf } from './leaveBalances';

const EARNED: LeavePolicy = {
  code: 'EL',
  name: 'Earned leave',
  tone: 'primary',
  annualQuota: 18,
  accrual: 'MONTHLY',
  carryForwardMax: 30,
  encashable: true,
};
const CASUAL: LeavePolicy = { ...EARNED, code: 'CL', annualQuota: 12, encashable: false };

function balance(code: string, available: number, extra: Partial<LeaveBalance> = {}): LeaveBalance {
  return { code, opening: 0, accrued: 0, adjusted: 0, used: 0, pending: 0, available, ...extra };
}

function person(balances: LeaveBalance[]): EmployeeBalances {
  return {
    employee: { id: 'e', code: 'EMP-1', fullName: 'Test' },
    designation: 'Engineer',
    departmentId: 'dep-eng',
    departmentName: 'Engineering',
    balances,
    adjustments: [],
  };
}

describe('leave balances', () => {
  it('formats half days and singulars', () => {
    expect(formatDays(1)).toBe('1 day');
    expect(formatDays(2.5)).toBe('2.5 days');
    expect(formatDays(-1)).toBe('-1 day');
  });

  it('entitlement includes carry-forward, accruals and adjustments', () => {
    expect(entitledDays(balance('EL', 0, { opening: 4, accrued: 13.5, adjusted: -1 }))).toBe(16.5);
  });

  it('sums balances and the encashable liability', () => {
    const people = [
      person([balance('EL', 10, { used: 2 }), balance('CL', 3, { pending: 1 })]),
      person([balance('EL', -1), balance('CL', 4)]),
    ];
    expect(totalsOf(people)).toEqual({ available: 16, used: 2, pending: 1 });
    expect(encashableDays(people, [EARNED, CASUAL])).toBe(10);
  });

  it('spreads a monthly quota across the year', () => {
    expect(monthlyCredit(EARNED)).toBe(1.5);
  });
});
