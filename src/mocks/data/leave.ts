import { addDays, differenceInCalendarMonths, format, startOfMonth, startOfYear } from 'date-fns';

import type { Employee } from '@/modules/employee/types/employee.types';
import type {
  AccrualRun,
  BalanceAdjustment,
  EmployeeBalances,
  LeaveBalance,
  LeavePolicy,
} from '@/modules/leave/types/leave.types';

import { HR_SIGNER_NAME } from './documents';
import { toEmployeeRef } from './employees';
import { createRandom } from './random';
import { rosterEmployees } from './shifts';

const EARNED_LEAVE = 'EL';

export const MOCK_LEAVE_POLICIES: LeavePolicy[] = [
  {
    code: EARNED_LEAVE,
    name: 'Earned leave',
    tone: 'primary',
    annualQuota: 18,
    accrual: 'MONTHLY',
    carryForwardMax: 30,
    encashable: true,
  },
  {
    code: 'CL',
    name: 'Casual leave',
    tone: 'success',
    annualQuota: 12,
    accrual: 'MONTHLY',
    carryForwardMax: 0,
    encashable: false,
  },
  {
    code: 'SL',
    name: 'Sick leave',
    tone: 'info',
    annualQuota: 12,
    accrual: 'ANNUAL',
    carryForwardMax: 6,
    encashable: false,
  },
  {
    code: 'OH',
    name: 'Optional holidays',
    tone: 'violet',
    annualQuota: 2,
    accrual: 'ANNUAL',
    carryForwardMax: 0,
    encashable: false,
  },
];

const PERIOD_FORMAT = 'yyyy-MM';
const MONTHS_PER_YEAR = 12;
const ADJUSTMENT_SHARE = 0.25;

/** Rounds down to a half day, the smallest unit leave is taken in. */
const halfDays = (value: number) => Math.floor(value * 2) / 2;

const periodOf = (date: Date) => format(date, PERIOD_FORMAT);

function monthsCredited(employee: Employee, months: number, yearStart: Date) {
  const joined = new Date(employee.dateOfJoining);
  if (joined <= yearStart) return months;
  return Math.max(0, months - differenceInCalendarMonths(joined, yearStart));
}

function seedBalance(
  policy: LeavePolicy,
  employee: Employee,
  months: number,
  yearStart: Date,
  random: () => number,
): LeaveBalance {
  const joined = new Date(employee.dateOfJoining);
  const joinedThisYear = joined > yearStart;
  const opening = joinedThisYear ? 0 : halfDays(random() * policy.carryForwardMax);
  const monthsLeftAtJoining = MONTHS_PER_YEAR - joined.getMonth();
  const accrued =
    policy.accrual === 'MONTHLY'
      ? (policy.annualQuota / MONTHS_PER_YEAR) * monthsCredited(employee, months, yearStart)
      : joinedThisYear
        ? halfDays((policy.annualQuota * monthsLeftAtJoining) / MONTHS_PER_YEAR)
        : policy.annualQuota;
  const used = halfDays(random() * (opening + accrued) * 0.7);
  const pending = random() < 0.15 ? Math.min(2, halfDays(opening + accrued - used)) : 0;
  return {
    code: policy.code,
    opening,
    accrued,
    adjusted: 0,
    used,
    pending,
    available: opening + accrued - used - pending,
  };
}

export function withAdjustment(balance: LeaveBalance, days: number): LeaveBalance {
  return { ...balance, adjusted: balance.adjusted + days, available: balance.available + days };
}

interface LeaveState {
  employees: EmployeeBalances[];
  runs: AccrualRun[];
}

/**
 * Accruals ran on the first of every month up to last month; this month's run is left for HR,
 * so the demo always has an accrual to post.
 */
export function createLeaveState(today = new Date()): LeaveState {
  const random = createRandom(1508);
  const yearStart = startOfYear(today);
  const monthsRun = differenceInCalendarMonths(startOfMonth(today), yearStart);
  const people = rosterEmployees();

  const employees = people.map((employee, index) => {
    let balances = MOCK_LEAVE_POLICIES.map((policy) =>
      seedBalance(policy, employee, monthsRun, yearStart, random),
    );
    const adjustments: BalanceAdjustment[] = [];
    const earned = balances.find((balance) => balance.code === EARNED_LEAVE);
    const joinedBeforeYear = new Date(employee.dateOfJoining) <= yearStart;
    if (random() < ADJUSTMENT_SHARE && earned && joinedBeforeYear) {
      const days = index % 3 === 0 && earned.available >= 1 ? -1 : 1;
      const adjustment: BalanceAdjustment = {
        id: `adj-${employee.id}`,
        code: EARNED_LEAVE,
        days,
        reason: days > 0 ? 'Comp-off for weekend work' : 'Leave without pay recovery',
        by: HR_SIGNER_NAME,
        at: addDays(yearStart, 40 + index * 3).toISOString(),
      };
      adjustments.push(adjustment);
      balances = balances.map((balance) =>
        balance.code === adjustment.code ? withAdjustment(balance, days) : balance,
      );
    }
    return {
      employee: toEmployeeRef(employee),
      designation: employee.designation,
      departmentId: employee.departmentId,
      departmentName: employee.departmentName,
      balances,
      adjustments,
    };
  });

  const monthly = MOCK_LEAVE_POLICIES.filter((policy) => policy.accrual === 'MONTHLY');
  const perPerson = monthly.reduce((sum, policy) => sum + policy.annualQuota / MONTHS_PER_YEAR, 0);
  const runs: AccrualRun[] = Array.from({ length: monthsRun }, (_, offset) => {
    const month = new Date(yearStart.getFullYear(), offset, 1);
    const eligible = people.filter((employee) => new Date(employee.dateOfJoining) < month).length;
    return {
      period: periodOf(month),
      runAt: addDays(month, offset % 2).toISOString(),
      runBy: HR_SIGNER_NAME,
      employees: eligible,
      daysCredited: eligible * perPerson,
    };
  }).reverse();

  return { employees, runs };
}

export const nextAccrualPeriod = (runs: readonly AccrualRun[], today = new Date()) => {
  const last = runs[0]?.period;
  if (!last) return periodOf(startOfYear(today));
  const [year = 0, month = 1] = last.split('-').map(Number);
  return periodOf(new Date(year, month, 1));
};
