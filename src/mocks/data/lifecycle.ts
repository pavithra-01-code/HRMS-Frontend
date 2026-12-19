import { addDays, addMonths, differenceInCalendarDays, subHours } from 'date-fns';

import type {
  MovementStatus,
  MovementType,
} from '@/modules/employee/constants/lifecycle.constants';
import { PROBATION_MONTHS } from '@/modules/employee/constants/lifecycle.constants';
import type { Employee } from '@/modules/employee/types/employee.types';
import type {
  ImportRecord,
  Movement,
  PositionSnapshot,
  Probationer,
} from '@/modules/employee/types/lifecycle.types';
import { toISODate } from '@/utils/date/parseDate';

import { MOCK_DEPARTMENTS, toEmployeeRef } from './employees';
import { between, createRandom } from './random';

const HR_ADMIN = 'Priya Sharma';
const MANAGER = 'Rohan Iyer';
/** Reviews are due halfway through probation; earlier joiners are still awaiting one. */
const REVIEW_AFTER_DAYS = 45;

export function createImportHistory(today = new Date()): ImportRecord[] {
  return [
    { fileName: 'october-campus-hires.csv', imported: 14, skipped: 1, hoursAgo: 30 },
    { fileName: 'sales-expansion-q3.csv', imported: 9, skipped: 0, hoursAgo: 24 * 12 },
    { fileName: 'contractors-aug.csv', imported: 6, skipped: 2, hoursAgo: 24 * 41 },
  ].map(({ hoursAgo, ...record }, index) => ({
    ...record,
    id: `imp-${index + 1}`,
    importedBy: HR_ADMIN,
    createdAt: subHours(today, hoursAgo).toISOString(),
  }));
}

const idNumber = (id: string) => Number(id.replace(/\D/g, '')) || 1;

function managerOf(employee: Employee, employees: readonly Employee[]): string {
  const manager = employees.find(
    (candidate) =>
      candidate.id !== employee.id &&
      candidate.departmentId === employee.departmentId &&
      /manager|lead/i.test(candidate.designation),
  );
  return manager?.fullName ?? MANAGER;
}

/** Probation details derived from the employee, so confirmations and imports stay consistent. */
export function toProbationer(
  employee: Employee,
  employees: readonly Employee[],
  extendedMonths = 0,
  extensionComment?: string,
  today = new Date(),
): Probationer {
  const random = createRandom(idNumber(employee.id));
  const joined = new Date(employee.dateOfJoining);
  const reviewed = differenceInCalendarDays(today, joined) >= REVIEW_AFTER_DAYS;
  const atRisk = reviewed && random() < 0.25;

  return {
    employee: {
      ...toEmployeeRef(employee),
      designation: employee.designation,
      departmentId: employee.departmentId,
      departmentName: employee.departmentName,
    },
    manager: managerOf(employee, employees),
    dateOfJoining: employee.dateOfJoining,
    probationEndsOn: toISODate(addMonths(joined, PROBATION_MONTHS + extendedMonths)),
    review: !reviewed ? 'AWAITING_REVIEW' : atRisk ? 'AT_RISK' : 'RECOMMENDED',
    rating: reviewed ? between(random, atRisk ? 20 : 36, atRisk ? 29 : 48) / 10 : undefined,
    extendedMonths: extendedMonths || undefined,
    extensionComment,
  };
}

interface MovementTemplate {
  departmentId: string;
  /** Which person in the department, in directory order. */
  nth: number;
  type: MovementType;
  status: MovementStatus;
  /** Days from today; negative is in the past. */
  effectiveIn: number;
  other: Partial<PositionSnapshot> & { departmentId?: string };
  salaryChange?: number;
  initiatedBy: string;
}

const MOVEMENT_TEMPLATES: MovementTemplate[] = [
  {
    departmentId: 'dep-eng',
    nth: 1,
    type: 'PROMOTION',
    status: 'PENDING',
    effectiveIn: 24,
    other: { designation: 'Engineering Manager' },
    salaryChange: 18,
    initiatedBy: MANAGER,
  },
  {
    departmentId: 'dep-sal',
    nth: 0,
    type: 'TRANSFER',
    status: 'PENDING',
    effectiveIn: 17,
    other: { departmentId: 'dep-mkt', designation: 'Growth Manager' },
    initiatedBy: HR_ADMIN,
  },
  {
    departmentId: 'dep-prd',
    nth: 0,
    type: 'ROLE_CHANGE',
    status: 'APPROVED',
    effectiveIn: 9,
    other: { designation: 'UX Researcher' },
    initiatedBy: HR_ADMIN,
  },
  {
    departmentId: 'dep-fin',
    nth: 1,
    type: 'PROMOTION',
    status: 'APPROVED',
    effectiveIn: 24,
    other: { designation: 'Finance Manager' },
    salaryChange: 15,
    initiatedBy: HR_ADMIN,
  },
  {
    departmentId: 'dep-eng',
    nth: 3,
    type: 'PROMOTION',
    status: 'EFFECTIVE',
    effectiveIn: -38,
    other: { designation: 'Software Engineer' },
    salaryChange: 12,
    initiatedBy: MANAGER,
  },
  {
    departmentId: 'dep-mkt',
    nth: 0,
    type: 'TRANSFER',
    status: 'EFFECTIVE',
    effectiveIn: -64,
    other: { departmentId: 'dep-sal', designation: 'Sales Development Rep' },
    initiatedBy: HR_ADMIN,
  },
  {
    departmentId: 'dep-ppl',
    nth: 0,
    type: 'PROMOTION',
    status: 'EFFECTIVE',
    effectiveIn: -97,
    other: { designation: 'HR Generalist' },
    salaryChange: 10,
    initiatedBy: HR_ADMIN,
  },
  {
    departmentId: 'dep-eng',
    nth: 5,
    type: 'ROLE_CHANGE',
    status: 'EFFECTIVE',
    effectiveIn: -130,
    other: { designation: 'QA Engineer' },
    initiatedBy: MANAGER,
  },
  {
    departmentId: 'dep-sal',
    nth: 2,
    type: 'PROMOTION',
    status: 'EFFECTIVE',
    effectiveIn: -150,
    other: { designation: 'Account Executive' },
    salaryChange: 14,
    initiatedBy: HR_ADMIN,
  },
  {
    departmentId: 'dep-prd',
    nth: 2,
    type: 'TRANSFER',
    status: 'REJECTED',
    effectiveIn: -20,
    other: { departmentId: 'dep-eng', designation: 'Software Engineer' },
    initiatedBy: MANAGER,
  },
  {
    departmentId: 'dep-fin',
    nth: 0,
    type: 'PROMOTION',
    status: 'EFFECTIVE',
    effectiveIn: -210,
    other: { designation: 'Accountant' },
    salaryChange: 11,
    initiatedBy: HR_ADMIN,
  },
];

const departmentName = (id: string) =>
  MOCK_DEPARTMENTS.find((department) => department.id === id)?.name ?? '';

/**
 * Upcoming movements go from the current position to a new one; effective ones end at the
 * current position, so history and the directory agree.
 */
export function createMovements(employees: readonly Employee[], today = new Date()): Movement[] {
  return MOVEMENT_TEMPLATES.flatMap((template, index) => {
    const employee = employees.filter((e) => e.departmentId === template.departmentId)[
      template.nth
    ];
    if (!employee) return [];

    const current: PositionSnapshot = {
      departmentName: employee.departmentName,
      designation: employee.designation,
    };
    const designation = template.other.designation ?? employee.designation;
    const other: PositionSnapshot = {
      departmentName: departmentName(template.other.departmentId ?? employee.departmentId),
      designation:
        designation === employee.designation
          ? `${template.type === 'PROMOTION' ? 'Senior' : 'Lead'} ${designation}`
          : designation,
    };
    const effective = template.status === 'EFFECTIVE';

    return {
      id: `mov-${index + 1}`,
      employee: toEmployeeRef(employee),
      type: template.type,
      from: effective ? other : current,
      to: effective ? current : other,
      effectiveDate: toISODate(addDays(today, template.effectiveIn)),
      status: template.status,
      salaryChange: template.salaryChange,
      initiatedBy: template.initiatedBy,
    };
  });
}
