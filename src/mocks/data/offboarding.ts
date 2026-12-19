import { addDays, differenceInCalendarDays, format, subDays } from 'date-fns';

import type { Employee } from '@/modules/employee/types/employee.types';
import {
  CLEARANCE_DEPARTMENTS,
  CLEARANCE_META,
  DEFAULT_NOTICE_DAYS,
  type ExitType,
  type SettlementStatus,
} from '@/modules/offboarding/constants/offboarding.constants';
import type {
  Clearance,
  ExitCase,
  ExitEmployee,
  SettlementLine,
} from '@/modules/offboarding/types/offboarding.types';
import { toISODate } from '@/utils/date/parseDate';

import { HR_SIGNER_NAME } from './documents';
import { mockEmployees, toEmployeeRef } from './employees';

const DAYS_PER_MONTH = 30;
const DEFAULT_ANNUAL_SALARY = 900_000;
const BASIC_SHARE = 0.4;
const EMPLOYEE_PF_PCT = 0.12;
const TDS_PCT = 0.1;
const GRATUITY_MIN_YEARS = 5;
const GRATUITY_DAYS_PER_YEAR = 15;
const GRATUITY_DIVISOR = 26;
/** Exits are drawn from long-tenured people so they do not overlap new joiners. */
const MIN_TENURE_DAYS = 200;

const CLEARANCE_NOTES: Partial<Record<(typeof CLEARANCE_DEPARTMENTS)[number], string>> = {
  IT: 'Laptop and charger returned; accounts disabled',
  ADMIN: 'ID and access card returned',
  FINANCE: 'No outstanding advances',
  MANAGER: 'Handover document signed off',
  HR: 'Exit interview completed',
};

interface ExitTemplate {
  type: ExitType;
  reason: string;
  /** Days from today; negative is in the past. */
  lastDay: number;
  /** Days of notice given before the last day. */
  notice: number;
  cleared: number;
  settlement: SettlementStatus;
  leaveDays: number;
  assetRecovery?: number;
  bonus?: number;
  rehire?: boolean;
}

const EXITS: ExitTemplate[] = [
  {
    type: 'RESIGNATION',
    reason: 'Better opportunity',
    lastDay: 25,
    notice: 60,
    cleared: 0,
    settlement: 'DRAFT',
    leaveDays: 9,
  },
  {
    type: 'RESIGNATION',
    reason: 'Higher studies',
    lastDay: 5,
    notice: 60,
    cleared: 2,
    settlement: 'DRAFT',
    leaveDays: 12,
    bonus: 25_000,
  },
  {
    type: 'RESIGNATION',
    reason: 'Relocation',
    lastDay: 12,
    notice: 30,
    cleared: 1,
    settlement: 'DRAFT',
    leaveDays: 6,
  },
  {
    type: 'RETIREMENT',
    reason: 'Superannuation',
    lastDay: 40,
    notice: 90,
    cleared: 0,
    settlement: 'DRAFT',
    leaveDays: 18,
  },
  {
    type: 'RESIGNATION',
    reason: 'Career change',
    lastDay: -2,
    notice: 60,
    cleared: 3,
    settlement: 'DRAFT',
    leaveDays: 7,
    assetRecovery: 4_500,
  },
  {
    type: 'TERMINATION',
    reason: 'Policy violation',
    lastDay: -6,
    notice: 0,
    cleared: 1,
    settlement: 'DRAFT',
    leaveDays: 4,
    rehire: false,
  },
  {
    type: 'RESIGNATION',
    reason: 'Personal reasons',
    lastDay: -10,
    notice: 60,
    cleared: 5,
    settlement: 'DRAFT',
    leaveDays: 10,
  },
  {
    type: 'RESIGNATION',
    reason: 'Better opportunity',
    lastDay: -14,
    notice: 45,
    cleared: 5,
    settlement: 'APPROVED',
    leaveDays: 8,
    bonus: 40_000,
  },
  {
    type: 'RESIGNATION',
    reason: 'Relocation',
    lastDay: -30,
    notice: 60,
    cleared: 5,
    settlement: 'PAID',
    leaveDays: 14,
  },
  {
    type: 'END_OF_CONTRACT',
    reason: 'Contract completed',
    lastDay: -45,
    notice: 30,
    cleared: 5,
    settlement: 'PAID',
    leaveDays: 3,
  },
];

const rupees = (value: number) => Math.round(value);

export function toExitEmployee(employee: Employee): ExitEmployee {
  return {
    ...toEmployeeRef(employee),
    designation: employee.designation,
    departmentName: employee.departmentName,
    dateOfJoining: employee.dateOfJoining,
  };
}

/** Full and final settlement: final salary, encashment and dues, less recoveries and tax. */
export function settlementLines(
  employee: Employee,
  exit: Pick<ExitCase, 'lastWorkingDay' | 'resignedOn' | 'noticeDays' | 'exitType'>,
  extras: { leaveDays: number; assetRecovery?: number; bonus?: number },
): SettlementLine[] {
  const monthly = (employee.salary ?? DEFAULT_ANNUAL_SALARY) / 12;
  const daily = monthly / DAYS_PER_MONTH;
  const lastDay = new Date(exit.lastWorkingDay);
  const daysWorked = lastDay.getDate();
  const years = Math.floor(
    differenceInCalendarDays(lastDay, new Date(employee.dateOfJoining)) / 365,
  );
  const salary = rupees(daily * daysWorked);

  const earnings: SettlementLine[] = [
    {
      key: 'SALARY',
      label: `Salary for ${daysWorked} days of ${format(lastDay, 'MMMM yyyy')}`,
      kind: 'EARNING',
      amount: salary,
    },
    {
      key: 'LEAVE_ENCASHMENT',
      label: `Leave encashment (${extras.leaveDays} days)`,
      kind: 'EARNING',
      amount: rupees(daily * extras.leaveDays),
    },
  ];
  if (extras.bonus) {
    earnings.push({
      key: 'BONUS',
      label: 'Pro-rata performance bonus',
      kind: 'EARNING',
      amount: extras.bonus,
    });
  }
  if (years >= GRATUITY_MIN_YEARS) {
    earnings.push({
      key: 'GRATUITY',
      label: `Gratuity (${years} years)`,
      kind: 'EARNING',
      amount: rupees(((monthly * BASIC_SHARE) / GRATUITY_DIVISOR) * GRATUITY_DAYS_PER_YEAR * years),
    });
  }

  const planned = differenceInCalendarDays(lastDay, new Date(exit.resignedOn));
  const shortfall = exit.exitType === 'RESIGNATION' ? Math.max(0, exit.noticeDays - planned) : 0;
  const deductions: SettlementLine[] = [
    {
      key: 'EMPLOYEE_PF',
      label: 'Employee PF on final salary',
      kind: 'DEDUCTION',
      amount: rupees(salary * BASIC_SHARE * EMPLOYEE_PF_PCT),
    },
  ];
  if (shortfall > 0) {
    deductions.push({
      key: 'NOTICE_SHORTFALL',
      label: `Notice pay recovery (${shortfall} days short)`,
      kind: 'DEDUCTION',
      amount: rupees(daily * shortfall),
    });
  }
  if (extras.assetRecovery) {
    deductions.push({
      key: 'ASSET_RECOVERY',
      label: 'Unreturned accessories',
      kind: 'DEDUCTION',
      amount: extras.assetRecovery,
    });
  }
  const gross = earnings.reduce((sum, line) => sum + line.amount, 0);
  deductions.push({
    key: 'TDS',
    label: 'Income tax (TDS)',
    kind: 'DEDUCTION',
    amount: rupees(gross * TDS_PCT),
  });
  return [...earnings, ...deductions];
}

export function pendingClearances(): Clearance[] {
  return CLEARANCE_DEPARTMENTS.map((department) => ({ department, status: 'PENDING' }));
}

export function createExits(today = new Date()): ExitCase[] {
  const leavers = mockEmployees()
    .slice(24)
    .filter(
      (employee) =>
        employee.status === 'ACTIVE' &&
        differenceInCalendarDays(today, new Date(employee.dateOfJoining)) > MIN_TENURE_DAYS,
    );

  return EXITS.map((template, index) => {
    const employee = leavers[index % leavers.length] as Employee;
    const lastDay = addDays(today, template.lastDay);
    const resignedOn = subDays(lastDay, template.notice);
    const exit = {
      lastWorkingDay: toISODate(lastDay),
      resignedOn: toISODate(resignedOn),
      noticeDays: template.type === 'RESIGNATION' ? DEFAULT_NOTICE_DAYS : template.notice,
      exitType: template.type,
    };
    const clearances = CLEARANCE_DEPARTMENTS.map((department, step): Clearance => {
      if (step >= template.cleared) return { department, status: 'PENDING' };
      return {
        department,
        status: 'CLEARED',
        clearedBy:
          department === 'HR' ? HR_SIGNER_NAME : `${CLEARANCE_META[department].label} team`,
        clearedAt: subDays(lastDay, Math.max(0, 2 - step)).toISOString(),
        note: CLEARANCE_NOTES[department],
      };
    });

    return {
      id: `exit-${index + 1}`,
      employee: toExitEmployee(employee),
      reason: template.reason,
      ...exit,
      clearances,
      settlement: {
        status: template.settlement,
        lines: settlementLines(employee, exit, template),
        approvedBy: template.settlement === 'DRAFT' ? undefined : HR_SIGNER_NAME,
        paidOn: template.settlement === 'PAID' ? toISODate(addDays(lastDay, 15)) : undefined,
      },
      rehireEligible: template.rehire ?? true,
    };
  });
}
