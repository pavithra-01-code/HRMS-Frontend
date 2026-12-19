import { isAfter, isWeekend, startOfDay } from 'date-fns';

import type { AttendanceRequest as ApiRequest, DailyDay } from '@/services/hrms/attendance';

import { dayKey, type DayKind, type DayRecord, type Punch } from './attendanceData';
import type { AttendanceRequest, RequestKind, RequestStatus } from './attendanceRequests';

export function timeToMinutes(value?: string | null): number | null {
  if (!value) return null;
  const clock = value.includes('T') ? value.slice(11, 16) : value.slice(0, 5);
  const [hours, minutes] = clock.split(':').map(Number);
  if (hours === undefined || minutes === undefined || Number.isNaN(hours) || Number.isNaN(minutes)) {
    return null;
  }
  return hours * 60 + minutes;
}

function punchesOf(day: DailyDay): Punch[] {
  const fromLogs = (day.punches ?? [])
    .map((punch): Punch | null => {
      const inn = timeToMinutes(punch.checkIn);
      if (inn == null) return null;
      const out = timeToMinutes(punch.checkOut);
      return { in: inn, out: out ?? undefined };
    })
    .filter((punch): punch is Punch => punch !== null);
  if (fromLogs.length === 0) {
    const inn = timeToMinutes(day.checkIn);
    if (inn == null) return [];
    return [{ in: inn, out: timeToMinutes(day.checkOut) ?? undefined }];
  }
  const last = fromLogs.at(-1);
  if (last && last.out === undefined) {
    const closed = timeToMinutes(day.checkOut);
    // Old Daily: a later open IN means the day is still running — do not
    // stamp an earlier header last-out onto that session.
    if (closed != null && closed > last.in) last.out = closed;
  }
  return fromLogs;
}

export function kindOfDay(day: DailyDay, now: Date): DayKind {
  if (day.isToday) return 'today';
  const status = (day.status || '').toLowerCase();
  if (status.includes('weekend')) return 'weekend';
  if (status.includes('holiday')) return 'holiday';
  if (status.includes('leave')) return 'leave';
  if (status.includes('duty')) return 'onduty';
  if (status.includes('absent')) return 'absent';
  if (status.includes('present') || day.checkIn) return 'present';
  const date = startOfDay(new Date(`${day.date.slice(0, 10)}T00:00:00`));
  if (isAfter(date, startOfDay(now))) return 'upcoming';
  if (!day.isToday && !day.checkIn && !isWeekend(date)) return 'absent';
  if (status.includes('unmarked') || status.includes('not marked')) return 'unmarked';
  return 'unmarked';
}

export function recordFromDay(date: Date, days: DailyDay[], now: Date): DayRecord {
  const key = dayKey(date);
  const day = days.find((row) => row.date.slice(0, 10) === key);
  const base: DayRecord = { date: startOfDay(date), kind: 'upcoming', punches: [] };
  if (!day) {
    if (isWeekend(date)) return { ...base, kind: 'weekend' };
    if (isAfter(startOfDay(date), startOfDay(now))) return { ...base, kind: 'upcoming' };
    return { ...base, kind: 'absent' };
  }
  return {
    date: startOfDay(date),
    kind: kindOfDay(day, now),
    punches: punchesOf(day),
    title: day.leaveTypeName || day.holidayName || undefined,
    note: day.status,
    workedMinutes: day.workedMinutes || undefined,
    shiftName: day.shiftName || undefined,
    shiftStart: timeToMinutes(day.shiftStart) ?? undefined,
    shiftEnd: timeToMinutes(day.shiftEnd) ?? undefined,
    lateMinutes: day.lateMinutes,
    earlyMinutes: day.earlyMinutes,
  };
}

export function requestKindOf(type: string): RequestKind {
  const value = type.replace(/\s+/g, '').toLowerCase();
  if (value.includes('hourly')) return 'hourly';
  if (value.includes('duty')) return 'onduty';
  if (value.includes('wfh') || value.includes('workfromhome')) return 'wfh';
  return 'regularization';
}

export function requestStatusOf(status: string): RequestStatus {
  if (/approv/i.test(status)) return 'Approved';
  if (/reject|refus|declin/i.test(status)) return 'Rejected';
  return 'Pending';
}

export function mapApiRequest(row: ApiRequest): AttendanceRequest {
  const window = row.windows[0];
  return {
    id: row.id,
    kind: requestKindOf(row.regularizationType),
    date: row.attendanceDate.slice(0, 10),
    endDate: row.endDate ? row.endDate.slice(0, 10) : undefined,
    from: (window?.checkIn ?? '00:00').slice(0, 5),
    to: (window?.checkOut ?? '00:00').slice(0, 5),
    reason: row.reason,
    status: requestStatusOf(row.status),
    submitted: (row.endDate ?? row.attendanceDate).slice(0, 10),
  };
}

export function apiTypeOf(kind: RequestKind): string {
  if (kind === 'hourly') return 'HourlyPermission';
  if (kind === 'onduty') return 'OnDuty';
  if (kind === 'wfh') return 'WorkFromHome';
  return 'AttendanceCorrection';
}
