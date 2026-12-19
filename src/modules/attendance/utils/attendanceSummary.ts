import type { AttendanceStatus } from '../constants/attendance.constants';
import type { AttendanceRecord } from '../types/attendance.types';

export type StatusCounts = Record<AttendanceStatus, number>;

export function countByStatus(records: readonly AttendanceRecord[]): StatusCounts {
  const counts: StatusCounts = {
    PRESENT: 0,
    LATE: 0,
    HALF_DAY: 0,
    ABSENT: 0,
    ON_LEAVE: 0,
    WEEKLY_OFF: 0,
  };
  for (const record of records) counts[record.status] += 1;
  return counts;
}

/** People who turned up in some form: on time, late or for half the day. */
export const attendedCount = (counts: StatusCounts) =>
  counts.PRESENT + counts.LATE + counts.HALF_DAY;

/** People expected at work: everyone except those on leave or a weekly off. */
export const expectedCount = (counts: StatusCounts) => attendedCount(counts) + counts.ABSENT;

export interface DepartmentAttendance {
  departmentId: string;
  departmentName: string;
  attended: number;
  expected: number;
  rate: number;
}

export function attendanceByDepartment(
  records: readonly AttendanceRecord[],
): DepartmentAttendance[] {
  const groups = new Map<string, AttendanceRecord[]>();
  for (const record of records) {
    groups.set(record.departmentId, [...(groups.get(record.departmentId) ?? []), record]);
  }
  return [...groups.values()]
    .map((group) => {
      const counts = countByStatus(group);
      const expected = expectedCount(counts);
      const attended = attendedCount(counts);
      return {
        departmentId: group[0]?.departmentId ?? '',
        departmentName: group[0]?.departmentName ?? '',
        attended,
        expected,
        rate: expected ? Math.round((attended / expected) * 100) : 100,
      };
    })
    .sort((a, b) => b.rate - a.rate);
}

/** "7h 45m" */
export function durationLabel(minutes: number): string {
  if (minutes <= 0) return '—';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}h${rest ? ` ${rest}m` : ''}` : `${rest}m`;
}
