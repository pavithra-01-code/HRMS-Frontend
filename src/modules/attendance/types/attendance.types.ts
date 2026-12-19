import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  AttendanceFlag,
  AttendanceStatus,
  MarkableStatus,
  PunchSource,
} from '../constants/attendance.constants';

export interface ShiftWindow {
  name: string;
  /** HH:mm */
  start: string;
  /** HH:mm */
  end: string;
}

export interface AttendanceRecord {
  id: ID;
  employee: EmployeeRef;
  designation: string;
  departmentId: ID;
  departmentName: string;
  /** Absent on a weekly off. */
  shift?: ShiftWindow;
  status: AttendanceStatus;
  /** ISO timestamps */
  checkIn?: string;
  checkOut?: string;
  workedMinutes: number;
  lateByMinutes: number;
  source?: PunchSource;
  location?: string;
  flags: AttendanceFlag[];
  /** Set when HR corrected the day by hand. */
  correction?: { by: string; reason: string };
}

export interface AttendanceTrendDay {
  /** yyyy-MM-dd */
  date: string;
  present: number;
  late: number;
  absent: number;
  onLeave: number;
}

export interface AttendanceConsole {
  date: string;
  records: AttendanceRecord[];
  trend: AttendanceTrendDay[];
}

export interface MarkAttendancePayload {
  status: MarkableStatus;
  reason: string;
}
