import { attendanceApi } from '@/services/hrms/attendance';
import { timeOperationsApi, type SaveAttendance } from '@/services/hrms/timeOperations';
import type { ID } from '@/types/common/common.types';

import type { AttendanceStatus, PunchSource } from '../constants/attendance.constants';
import type {
  AttendanceConsole,
  AttendanceRecord,
  MarkAttendancePayload,
} from '../types/attendance.types';

function mapStatus(raw: string): AttendanceStatus {
  const key = raw.trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (key.includes('LATE')) return 'LATE';
  if (key.includes('HALF')) return 'HALF_DAY';
  if (key.includes('LEAVE')) return 'ON_LEAVE';
  if (key.includes('WEEK') || key.includes('OFF')) return 'WEEKLY_OFF';
  if (key.includes('ABSENT') || key.includes('UNMARK')) return 'ABSENT';
  return 'PRESENT';
}

function mapSource(raw: string | undefined): PunchSource | undefined {
  const key = (raw ?? '').toUpperCase();
  if (key.includes('BIO')) return 'BIOMETRIC';
  if (key.includes('MOBILE') || key.includes('APP')) return 'MOBILE';
  if (key.includes('WEB')) return 'WEB';
  return undefined;
}

function toRecord(row: {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName?: string | null;
  shiftName?: string | null;
  status: string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  workHours?: number | null;
  lateMinutes: number;
  source: string;
}): AttendanceRecord {
  return {
    id: row.id,
    employee: {
      id: row.employeeId,
      code: row.employeeCode,
      fullName: row.employeeName,
    },
    designation: '',
    departmentId: row.departmentName ?? row.employeeId,
    departmentName: row.departmentName ?? '',
    shift: row.shiftName ? { name: row.shiftName, start: '', end: '' } : undefined,
    status: mapStatus(row.status),
    checkIn: row.checkInTime ?? undefined,
    checkOut: row.checkOutTime ?? undefined,
    workedMinutes: Math.round((row.workHours ?? 0) * 60),
    lateByMinutes: row.lateMinutes ?? 0,
    source: mapSource(row.source),
    flags: [],
  };
}

export const attendanceService = {
  console: async (date: string): Promise<AttendanceConsole> => {
    const [page, kpis] = await Promise.all([
      timeOperationsApi.filter({
        fromDate: date,
        toDate: date,
        pageNumber: '1',
        pageSize: '200',
      }),
      timeOperationsApi.kpis().catch(() => null),
    ]);

    const records = (page.items ?? []).map(toRecord);

    return {
      date,
      records,
      trend: [
        {
          date,
          present: kpis?.presentToday ?? records.filter((r) => r.status === 'PRESENT').length,
          late: kpis?.lateToday ?? records.filter((r) => r.status === 'LATE').length,
          absent: kpis?.absentToday ?? records.filter((r) => r.status === 'ABSENT').length,
          onLeave: kpis?.onLeaveToday ?? records.filter((r) => r.status === 'ON_LEAVE').length,
        },
      ],
    };
  },

  mark: async (id: ID, payload: MarkAttendancePayload): Promise<AttendanceRecord> => {
    const existing = await timeOperationsApi.get(String(id));
    const body: SaveAttendance = {
      employeeId: existing.employeeId,
      attendanceDate: existing.attendanceDate,
      shiftId: existing.shiftId,
      checkInTime: existing.checkInTime,
      checkOutTime: existing.checkOutTime,
      status: payload.status,
      workHours: existing.workHours,
      overtimeHours: existing.overtimeHours,
      lateMinutes: existing.lateMinutes,
      source: existing.source || 'WEB',
      remarks: payload.reason,
    };
    const updated = await timeOperationsApi.update(String(id), body);
    return {
      ...toRecord(updated),
      correction: { by: 'HR', reason: payload.reason },
    };
  },

  myDaily: (anchor = new Date().toISOString().slice(0, 10)) => attendanceApi.daily(anchor),
  checkIn: (payload: Parameters<typeof attendanceApi.checkIn>[0]) => attendanceApi.checkIn(payload),
  checkOut: (payload: Parameters<typeof attendanceApi.checkOut>[0]) =>
    attendanceApi.checkOut(payload),
};
