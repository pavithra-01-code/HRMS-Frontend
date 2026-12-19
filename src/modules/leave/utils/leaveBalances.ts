import type { EmployeeBalances, LeaveBalance, LeavePolicy } from '../types/leave.types';

/** "1 day", "2.5 days" */
export function formatDays(days: number): string {
  const value = Number.isInteger(days) ? String(days) : days.toFixed(1);
  return `${value} ${Math.abs(days) === 1 ? 'day' : 'days'}`;
}

/** What the employee could take this year: everything credited, before usage. */
export const entitledDays = (balance: LeaveBalance) =>
  balance.opening + balance.accrued + balance.adjusted;

export const balanceFor = (employee: EmployeeBalances, code: string) =>
  employee.balances.find((balance) => balance.code === code);

export interface BalanceTotals {
  available: number;
  used: number;
  pending: number;
}

export function totalsOf(employees: readonly EmployeeBalances[]): BalanceTotals {
  const totals: BalanceTotals = { available: 0, used: 0, pending: 0 };
  for (const employee of employees) {
    for (const balance of employee.balances) {
      totals.available += balance.available;
      totals.used += balance.used;
      totals.pending += balance.pending;
    }
  }
  return totals;
}

/** Days still to be paid out if every encashable balance were cashed today. */
export function encashableDays(
  employees: readonly EmployeeBalances[],
  policies: readonly LeavePolicy[],
): number {
  const encashable = new Set(
    policies.filter((policy) => policy.encashable).map((policy) => policy.code),
  );
  return employees.reduce(
    (sum, employee) =>
      sum +
      employee.balances
        .filter((balance) => encashable.has(balance.code))
        .reduce((inner, balance) => inner + Math.max(0, balance.available), 0),
    0,
  );
}

/** Monthly credit for a monthly policy, e.g. 18 a year → 1.5. */
export const monthlyCredit = (policy: LeavePolicy) => policy.annualQuota / 12;
