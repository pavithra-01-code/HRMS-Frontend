import { describe, expect, it } from 'vitest';

import type { AttendanceStatus } from '../constants/attendance.constants';
import type { AttendanceRecord } from '../types/attendance.types';

import {
  attendanceByDepartment,
  attendedCount,
  countByStatus,
  durationLabel,
  expectedCount,
} from './attendanceSummary';

function record(status: AttendanceStatus, departmentId = 'dep-eng'): AttendanceRecord {
  return {
    id: `${departmentId}-${status}-${Math.random()}`,
    employee: { id: 'e', code: 'EMP-1', fullName: 'Test Person' },
    designation: 'Engineer',
    departmentId,
    departmentName: departmentId,
    status,
    workedMinutes: 0,
    lateByMinutes: 0,
    flags: [],
  };
}

describe('attendance summary', () => {
  it('leaves people on leave and weekly offs out of the expected headcount', () => {
    const counts = countByStatus([
      record('PRESENT'),
      record('LATE'),
      record('HALF_DAY'),
      record('ABSENT'),
      record('ON_LEAVE'),
      record('WEEKLY_OFF'),
    ]);
    expect(attendedCount(counts)).toBe(3);
    expect(expectedCount(counts)).toBe(4);
  });

  it('ranks departments by attendance rate', () => {
    const rows = attendanceByDepartment([
      record('ABSENT', 'dep-sal'),
      record('PRESENT', 'dep-sal'),
      record('PRESENT', 'dep-eng'),
      record('ON_LEAVE', 'dep-eng'),
    ]);
    expect(rows.map((row) => [row.departmentId, row.rate])).toEqual([
      ['dep-eng', 100],
      ['dep-sal', 50],
    ]);
  });

  it('formats worked time', () => {
    expect(durationLabel(0)).toBe('—');
    expect(durationLabel(45)).toBe('45m');
    expect(durationLabel(480)).toBe('8h');
    expect(durationLabel(465)).toBe('7h 45m');
  });
});
