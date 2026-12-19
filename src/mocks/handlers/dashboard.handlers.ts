import {
  DASHBOARD_ENDPOINTS,
  LEAVE_DECISIONS,
} from '@/modules/dashboard/constants/dashboard.constants';
import type { MyAttendance, PunchPayload } from '@/modules/dashboard/types/dashboard.types';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  createAttendance,
  createBirthdays,
  createLeaveRequests,
  createOrganisationOverview,
  createSchedule,
  createUpcomingEvents,
} from '../data/dashboard';
import { createMockEmployees } from '../data/employees';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const { DASHBOARD } = PERMISSIONS;

const employees = createMockEmployees();
let leaveRequests = createLeaveRequests(employees);
let birthdays = createBirthdays(employees);
/** Attendance per user, as the backend keeps it. */
const attendanceByUser = new Map<string, MyAttendance>();

export const dashboardHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: DASHBOARD_ENDPOINTS.organisation,
    handler: (request) => {
      requirePermission(request, DASHBOARD.VIEW_ORGANISATION);
      return { data: { ...createOrganisationOverview(employees), leaveRequests, birthdays } };
    },
  },
  {
    method: 'GET',
    path: DASHBOARD_ENDPOINTS.myDay,
    handler: (request) => {
      const user = requirePermission(request, DASHBOARD.VIEW);
      return {
        data: {
          attendance: attendanceByUser.get(user.id) ?? createAttendance(),
          schedule: createSchedule(),
          upcoming: createUpcomingEvents(employees),
        },
      };
    },
  },
  {
    method: 'POST',
    path: DASHBOARD_ENDPOINTS.punch,
    handler: (request) => {
      const user = requirePermission(request, DASHBOARD.VIEW);
      const current = attendanceByUser.get(user.id) ?? createAttendance();
      const { note } = request.body as PunchPayload;
      const updated: MyAttendance = {
        ...current,
        note,
        clockedInAt: current.clockedInAt ? null : new Date().toISOString(),
      };
      attendanceByUser.set(user.id, updated);
      return { data: updated };
    },
  },
  {
    method: 'POST',
    path: DASHBOARD_ENDPOINTS.leaveDecision(':id'),
    handler: (request) => {
      requirePermission(request, DASHBOARD.VIEW_ORGANISATION);
      const { decision } = request.body as { decision?: string };
      if (!LEAVE_DECISIONS.some((value) => value === decision)) {
        throw new MockHttpError(422, { code: 'VALIDATION', message: 'Unknown decision' });
      }
      if (!leaveRequests.some((leave) => leave.id === request.params.id)) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Leave request not found' });
      }
      leaveRequests = leaveRequests.filter((leave) => leave.id !== request.params.id);
      return { status: 204 };
    },
  },
  {
    method: 'POST',
    path: DASHBOARD_ENDPOINTS.birthdayWish(':id'),
    handler: (request) => {
      requirePermission(request, DASHBOARD.VIEW_ORGANISATION);
      if (!birthdays.some((birthday) => birthday.employee.id === request.params.id)) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'No upcoming birthday' });
      }
      birthdays = birthdays.map((birthday) =>
        birthday.employee.id === request.params.id ? { ...birthday, wished: true } : birthday,
      );
      return { status: 204 };
    },
  },
];
