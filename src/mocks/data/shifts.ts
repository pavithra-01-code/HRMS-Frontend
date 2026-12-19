import { addDays, getISOWeek, startOfWeek } from 'date-fns';

import type { Employee } from '@/modules/employee/types/employee.types';
import { DAYS_PER_WEEK, WEEKLY_OFF_CODE } from '@/modules/shifts/constants/shifts.constants';
import type { ShiftDefinition } from '@/modules/shifts/types/shifts.types';
import { toISODate } from '@/utils/date/parseDate';

import { HR_SIGNER_NAME } from './documents';
import { mockEmployees } from './employees';

export const MOCK_SHIFTS: ShiftDefinition[] = [
  {
    code: 'GEN',
    name: 'General',
    start: '09:30',
    end: '18:30',
    tone: 'primary',
    minStaff: 30,
    coverage: 'WEEKDAYS',
  },
  {
    code: 'MOR',
    name: 'Morning',
    start: '07:00',
    end: '16:00',
    tone: 'info',
    minStaff: 5,
    coverage: 'EVERY_DAY',
  },
  {
    code: 'EVE',
    name: 'Evening',
    start: '14:00',
    end: '23:00',
    tone: 'violet',
    minStaff: 5,
    coverage: 'EVERY_DAY',
  },
];

const SATURDAY = 5;
const SUNDAY = 6;

/** Sales and every fourth engineer run the customer-support rota, seven days a week. */
function onSupportRota(employee: Employee, index: number) {
  return (
    employee.departmentId === 'dep-sal' || (employee.departmentId === 'dep-eng' && index % 4 === 0)
  );
}

/** People on the roster: everyone still employed. */
export function rosterEmployees(): Employee[] {
  return mockEmployees().filter((employee) => employee.status !== 'INACTIVE');
}

/** Monday-based day index, 0 = Monday. */
const dayIndex = (date: Date) => (date.getDay() + 6) % DAYS_PER_WEEK;

function plannedShift(employee: Employee, index: number, date: Date): string {
  const day = dayIndex(date);
  if (!onSupportRota(employee, index)) {
    if (day === SATURDAY || day === SUNDAY) return WEEKLY_OFF_CODE;
    return employee.departmentId === 'dep-eng' && index % 5 === 1 ? 'MOR' : 'GEN';
  }
  const firstOff = index % DAYS_PER_WEEK;
  if (day === firstOff || day === (firstOff + 1) % DAYS_PER_WEEK) return WEEKLY_OFF_CODE;
  return (getISOWeek(date) + index) % 2 === 0 ? 'MOR' : 'EVE';
}

const overrides = new Map<string, string>();
const overrideKey = (employeeId: string, date: string) => `${employeeId}|${date}`;

/** The shift an employee works on a date, after any planner changes. */
export function shiftCodeFor(employee: Employee, date: Date): string {
  const override = overrides.get(overrideKey(employee.id, toISODate(date)));
  if (override) return override;
  const index = mockEmployees().indexOf(employee);
  return plannedShift(employee, index, date);
}

export function setShiftOverride(employeeId: string, date: string, code: string) {
  overrides.set(overrideKey(employeeId, date), code);
}

export const weekStartOf = (date: Date) => startOfWeek(date, { weekStartsOn: 1 });

export const weekDays = (weekStart: Date) =>
  Array.from({ length: DAYS_PER_WEEK }, (_, offset) => toISODate(addDays(weekStart, offset)));

/** Weeks up to this one were published by HR; later weeks start as drafts. */
const published = new Map<string, { at: string; by: string }>();

export function publicationOf(weekStart: Date) {
  const key = toISODate(weekStart);
  const recorded = published.get(key);
  if (recorded) return recorded;
  const current = weekStartOf(new Date());
  if (weekStart <= current) {
    return { at: addDays(weekStart, -4).toISOString(), by: HR_SIGNER_NAME };
  }
  return undefined;
}

export function publishWeek(weekStart: Date, by: string) {
  const record = { at: new Date().toISOString(), by };
  published.set(toISODate(weekStart), record);
  return record;
}
