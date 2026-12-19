import { isAfter, startOfDay } from 'date-fns';

import { ATTENDANCE_ENDPOINTS } from '@/modules/attendance/constants/attendance.constants';
import type { MarkAttendancePayload } from '@/modules/attendance/types/attendance.types';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import {
  attendanceFor,
  attendanceTrend,
  parseAttendanceRecordId,
  recordCorrection,
} from '../data/attendance';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

function dayOf(value: string | undefined): Date {
  const date = value ? new Date(`${value}T00:00:00`) : new Date();
  if (Number.isNaN(date.getTime())) {
    throw new MockHttpError(400, { code: 'BAD_REQUEST', message: 'Invalid date' });
  }
  return date;
}

export const attendanceHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: ATTENDANCE_ENDPOINTS.console,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.ATTENDANCE.VIEW_ALL);
      const date = dayOf(request.query.date);
      if (isAfter(date, startOfDay(new Date()))) {
        throw new MockHttpError(400, {
          code: 'BAD_REQUEST',
          message: 'Attendance is not available for future dates',
        });
      }
      return {
        data: {
          date: toISODate(date),
          records: attendanceFor(date),
          trend: attendanceTrend(date),
        },
      };
    },
  },
  {
    method: 'POST',
    path: ATTENDANCE_ENDPOINTS.mark(':recordId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.ATTENDANCE.MANAGE);
      const id = request.params.recordId ?? '';
      const { date, employeeId } = parseAttendanceRecordId(id);
      const day = dayOf(date);
      const current = attendanceFor(day).find((record) => record.employee.id === employeeId);
      if (!current) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Attendance record not found' });
      }
      if (current.status === 'ON_LEAVE' || current.status === 'WEEKLY_OFF') {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Days on approved leave or a weekly off cannot be corrected here',
        });
      }
      const { status, reason } = request.body as MarkAttendancePayload;
      recordCorrection(id, { status, reason, by: user.fullName });
      const updated = attendanceFor(day).find((record) => record.employee.id === employeeId);
      return { data: updated };
    },
  },
];
