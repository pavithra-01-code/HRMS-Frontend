import { addMinutes, differenceInMinutes, isWeekend, startOfDay, subDays } from 'date-fns';

import {
  TREND_DAYS,
  type AttendanceFlag,
  type AttendanceStatus,
  type MarkableStatus,
  type PunchSource,
} from '@/modules/attendance/constants/attendance.constants';
import type {
  AttendanceRecord,
  AttendanceTrendDay,
  ShiftWindow,
} from '@/modules/attendance/types/attendance.types';
import type { Employee } from '@/modules/employee/types/employee.types';
import { toISODate } from '@/utils/date/parseDate';

import { toEmployeeRef } from './employees';
import { createRandom } from './random';
import { MOCK_SHIFTS, rosterEmployees, shiftCodeFor } from './shifts';

export const OFFICE_BY_DEPARTMENT: Record<string, string> = {
  'dep-eng': 'Bengaluru HQ',
  'dep-prd': 'Bengaluru HQ',
  'dep-ppl': 'Bengaluru HQ',
  'dep-sal': 'Mumbai',
  'dep-mkt': 'Mumbai',
  'dep-fin': 'Hyderabad',
};

const HALF_DAY_MINUTES = 4 * 60;
const SHORT_DAY_MINUTES = 7 * 60;

interface Correction {
  status: MarkableStatus;
  reason: string;
  by: string;
}

const corrections = new Map<string, Correction>();

export const attendanceRecordId = (date: string, employeeId: string) => `${date}.${employeeId}`;

export function parseAttendanceRecordId(id: string) {
  const [date = '', employeeId = ''] = id.split('.');
  return { date, employeeId };
}

export function recordCorrection(id: string, correction: Correction) {
  corrections.set(id, correction);
}

function at(date: Date, time: string): Date {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return addMinutes(startOfDay(date), hours * 60 + minutes);
}

function rolledStatus(employee: Employee, roll: number): AttendanceStatus {
  if (employee.status === 'ON_LEAVE' || roll < 0.05) return 'ON_LEAVE';
  if (roll < 0.1) return 'ABSENT';
  if (roll < 0.13) return 'HALF_DAY';
  if (roll < 0.26) return 'LATE';
  return 'PRESENT';
}

function sourceFor(employee: Employee, roll: number): { source: PunchSource; location: string } {
  if (employee.workMode === 'REMOTE') return { source: 'WEB', location: 'Remote' };
  const office = OFFICE_BY_DEPARTMENT[employee.departmentId] ?? 'Bengaluru HQ';
  return { source: roll < 0.6 ? 'BIOMETRIC' : 'MOBILE', location: office };
}

function buildRecord(employee: Employee, date: Date, random: () => number, now: Date) {
  // Fixed draws per person keep everyone's day stable when the logic below changes.
  const [statusRoll = 0, arrivalRoll = 0, departureRoll = 0, sourceRoll = 0, flagRoll = 0] =
    Array.from({ length: 5 }, () => random());
  const iso = toISODate(date);
  const definition = MOCK_SHIFTS.find((shift) => shift.code === shiftCodeFor(employee, date));
  const base = {
    id: attendanceRecordId(iso, employee.id),
    employee: toEmployeeRef(employee),
    designation: employee.designation,
    departmentId: employee.departmentId,
    departmentName: employee.departmentName,
    workedMinutes: 0,
    lateByMinutes: 0,
    flags: [] as AttendanceFlag[],
  };
  if (!definition) return { ...base, status: 'WEEKLY_OFF' } satisfies AttendanceRecord;

  const shift: ShiftWindow = {
    name: definition.name,
    start: definition.start,
    end: definition.end,
  };
  const start = at(date, shift.start);
  const end = at(date, shift.end);
  const correction = corrections.get(base.id);
  const rolled = rolledStatus(employee, statusRoll);
  const status = correction?.status ?? rolled;

  if (status === 'ON_LEAVE' || status === 'ABSENT') {
    return {
      ...base,
      shift,
      status,
      correction: correction && { by: correction.by, reason: correction.reason },
    } satisfies AttendanceRecord;
  }

  const flags: AttendanceFlag[] = [];
  const lateBy = status === 'LATE' ? 15 + Math.round(arrivalRoll * 70) : 0;
  const checkIn =
    status === 'LATE'
      ? addMinutes(start, lateBy)
      : addMinutes(start, Math.round(-25 + arrivalRoll * 33));
  if (checkIn > now) {
    return { ...base, shift, status: 'ABSENT' } satisfies AttendanceRecord;
  }

  let checkOut: Date | undefined =
    status === 'HALF_DAY'
      ? addMinutes(checkIn, HALF_DAY_MINUTES + Math.round(departureRoll * 30))
      : addMinutes(end, Math.round(-10 + departureRoll * 70));
  if (!correction && status === 'PRESENT' && flagRoll < 0.06) {
    checkOut = addMinutes(checkIn, SHORT_DAY_MINUTES + Math.round(departureRoll * 30));
    flags.push('SHORT_HOURS');
  }
  if (!correction && flagRoll >= 0.06 && flagRoll < 0.09 && checkOut < now) {
    checkOut = undefined;
    flags.push('MISSED_PUNCH');
  }
  if (checkOut && checkOut > now) checkOut = undefined;

  const { source, location } = sourceFor(employee, sourceRoll);
  if (!correction && source === 'MOBILE' && flagRoll > 0.95) flags.push('OUTSIDE_GEOFENCE');

  const worked = checkOut
    ? differenceInMinutes(checkOut, checkIn)
    : flags.includes('MISSED_PUNCH')
      ? 0
      : differenceInMinutes(now, checkIn);

  return {
    ...base,
    shift,
    status,
    checkIn: checkIn.toISOString(),
    checkOut: checkOut?.toISOString(),
    workedMinutes: Math.max(0, worked),
    lateByMinutes: correction ? 0 : lateBy,
    source,
    location,
    flags: correction ? [] : flags,
    correction: correction && { by: correction.by, reason: correction.reason },
  } satisfies AttendanceRecord;
}

/** Everyone on the roster for a day; the same date always produces the same day. */
export function attendanceFor(date: Date, now = new Date()): AttendanceRecord[] {
  const random = createRandom(Number(toISODate(date).replaceAll('-', '')));
  return rosterEmployees().map((employee) => buildRecord(employee, date, random, now));
}

/** The last `TREND_DAYS` weekdays up to and including `date`. */
export function attendanceTrend(date: Date, now = new Date()): AttendanceTrendDay[] {
  const days: Date[] = [];
  for (let cursor = date; days.length < TREND_DAYS; cursor = subDays(cursor, 1)) {
    if (!isWeekend(cursor)) days.unshift(cursor);
  }
  return days.map((day) => {
    const records = attendanceFor(day, now);
    const count = (...statuses: AttendanceStatus[]) =>
      records.filter((record) => statuses.includes(record.status)).length;
    return {
      date: toISODate(day),
      present: count('PRESENT', 'HALF_DAY'),
      late: count('LATE'),
      absent: count('ABSENT'),
      onLeave: count('ON_LEAVE'),
    };
  });
}
