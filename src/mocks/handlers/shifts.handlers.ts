import { addDays, isMonday, subWeeks } from 'date-fns';

import { SHIFT_ENDPOINTS, WEEKLY_OFF_CODE } from '@/modules/shifts/constants/shifts.constants';
import type {
  AssignShiftPayload,
  Roster,
  RosterRow,
  WeekPayload,
} from '@/modules/shifts/types/shifts.types';
import type { Employee } from '@/modules/employee/types/employee.types';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import { toEmployeeRef } from '../data/employees';
import {
  MOCK_SHIFTS,
  publicationOf,
  publishWeek,
  rosterEmployees,
  setShiftOverride,
  shiftCodeFor,
  weekDays,
  weekStartOf,
} from '../data/shifts';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const requirePlanner = (request: MockRequest) =>
  requirePermission(request, PERMISSIONS.SHIFT.MANAGE);

function mondayOf(value: string | undefined): Date {
  const date = value ? new Date(`${value}T00:00:00`) : weekStartOf(new Date());
  if (Number.isNaN(date.getTime()) || !isMonday(date)) {
    throw new MockHttpError(400, { code: 'BAD_REQUEST', message: 'A week starts on a Monday' });
  }
  return date;
}

function rowFor(employee: Employee, days: string[]): RosterRow {
  return {
    employee: toEmployeeRef(employee),
    designation: employee.designation,
    departmentId: employee.departmentId,
    departmentName: employee.departmentName,
    days: Object.fromEntries(
      days.map((day) => [day, shiftCodeFor(employee, new Date(`${day}T00:00:00`))]),
    ),
  };
}

function rosterFor(weekStart: Date): Roster {
  const days = weekDays(weekStart);
  const publication = publicationOf(weekStart);
  return {
    weekStart: toISODate(weekStart),
    days,
    shifts: MOCK_SHIFTS,
    rows: rosterEmployees().map((employee) => rowFor(employee, days)),
    published: Boolean(publication),
    publishedAt: publication?.at,
    publishedBy: publication?.by,
  };
}

export const shiftsHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: SHIFT_ENDPOINTS.roster,
    handler: (request) => {
      requirePlanner(request);
      return { data: rosterFor(mondayOf(request.query.week)) };
    },
  },
  {
    method: 'PUT',
    path: SHIFT_ENDPOINTS.assignment(':employeeId', ':date'),
    handler: (request) => {
      requirePlanner(request);
      const { employeeId = '', date = '' } = request.params;
      const employee = rosterEmployees().find((item) => item.id === employeeId);
      if (!employee) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Employee not on the roster' });
      }
      if (date < toISODate(new Date())) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Past days are locked; correct attendance instead',
        });
      }
      const { shiftCode } = request.body as AssignShiftPayload;
      if (shiftCode !== WEEKLY_OFF_CODE && !MOCK_SHIFTS.some((shift) => shift.code === shiftCode)) {
        throw new MockHttpError(422, { code: 'VALIDATION', message: 'Unknown shift' });
      }
      setShiftOverride(employeeId, date, shiftCode);
      return { data: rowFor(employee, weekDays(weekStartOf(new Date(`${date}T00:00:00`)))) };
    },
  },
  {
    method: 'POST',
    path: SHIFT_ENDPOINTS.publish,
    handler: (request) => {
      const user = requirePlanner(request);
      const weekStart = mondayOf((request.body as WeekPayload).weekStart);
      if (publicationOf(weekStart)) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'This week is already published',
        });
      }
      publishWeek(weekStart, user.fullName);
      return { data: rosterFor(weekStart) };
    },
  },
  {
    method: 'POST',
    path: SHIFT_ENDPOINTS.copyPrevious,
    handler: (request) => {
      requirePlanner(request);
      const weekStart = mondayOf((request.body as WeekPayload).weekStart);
      if (publicationOf(weekStart)) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Published weeks cannot be overwritten',
        });
      }
      const previous = subWeeks(weekStart, 1);
      for (const employee of rosterEmployees()) {
        for (let offset = 0; offset < 7; offset += 1) {
          const code = shiftCodeFor(employee, addDays(previous, offset));
          setShiftOverride(employee.id, toISODate(addDays(weekStart, offset)), code);
        }
      }
      return { data: rosterFor(weekStart) };
    },
  },
];
