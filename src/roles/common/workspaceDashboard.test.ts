import { describe, expect, it } from 'vitest';

import { attendanceMix, leaveStatusMix } from './workspaceDashboard';

describe('workspace dashboard charts', () => {
  it('builds today status slices from KPIs', () => {
    expect(
      attendanceMix({
        totalEmployees: 10,
        activeEmployees: 10,
        onLeaveToday: 2,
        openPositions: 0,
        monthlyPayroll: 0,
        pendingLeaveRequests: 1,
        attendanceToday: 7,
        absentToday: 1,
        trainingInProgress: 0,
      }),
    ).toEqual([
      { key: 'present', label: 'Present', value: 7, color: 'var(--success)' },
      { key: 'leave', label: 'On leave', value: 2, color: 'var(--warning)' },
      { key: 'absent', label: 'Absent', value: 1, color: 'var(--destructive)' },
    ]);
  });

  it('keeps not-marked people out of Absent', () => {
    expect(
      attendanceMix({
        totalEmployees: 182,
        activeEmployees: 182,
        onLeaveToday: 20,
        openPositions: 0,
        monthlyPayroll: 0,
        pendingLeaveRequests: 0,
        attendanceToday: 48,
        absentToday: 0,
        trainingInProgress: 0,
      }),
    ).toEqual([
      { key: 'present', label: 'Present', value: 48, color: 'var(--success)' },
      { key: 'leave', label: 'On leave', value: 20, color: 'var(--warning)' },
      { key: 'absent', label: 'Absent', value: 0, color: 'var(--destructive)' },
      { key: 'unmarked', label: 'Not marked', value: 114, color: 'var(--muted-foreground)' },
    ]);
  });

  it('labels everyone not marked when nobody has punched', () => {
    expect(
      attendanceMix({
        totalEmployees: 10,
        activeEmployees: 10,
        onLeaveToday: 0,
        openPositions: 0,
        monthlyPayroll: 0,
        pendingLeaveRequests: 0,
        attendanceToday: 0,
        absentToday: 0,
        trainingInProgress: 0,
      }),
    ).toEqual([
      { key: 'present', label: 'Present', value: 0, color: 'var(--success)' },
      { key: 'leave', label: 'On leave', value: 0, color: 'var(--warning)' },
      { key: 'absent', label: 'Absent', value: 0, color: 'var(--destructive)' },
      { key: 'unmarked', label: 'Not marked', value: 10, color: 'var(--muted-foreground)' },
    ]);
  });

  it('builds a leave mix from the latest trend point', () => {
    expect(
      leaveStatusMix([
        { label: 'Sep', approved: 4, pending: 1, rejected: 0 },
        { label: 'Oct', approved: 6, pending: 3, rejected: 1 },
      ]),
    ).toEqual([
      { key: 'approved', label: 'Approved', value: 6, color: 'var(--success)' },
      { key: 'pending', label: 'Pending', value: 3, color: 'var(--warning)' },
      { key: 'rejected', label: 'Rejected', value: 1, color: 'var(--destructive)' },
    ]);
  });

  it('falls back to the newest month that has leave activity', () => {
    expect(
      leaveStatusMix([
        { label: 'Sep', approved: 4, pending: 1, rejected: 0 },
        { label: 'Oct', approved: 6, pending: 3, rejected: 1 },
        { label: 'Nov', approved: 0, pending: 0, rejected: 0 },
      ]),
    ).toEqual([
      { key: 'approved', label: 'Approved', value: 6, color: 'var(--success)' },
      { key: 'pending', label: 'Pending', value: 3, color: 'var(--warning)' },
      { key: 'rejected', label: 'Rejected', value: 1, color: 'var(--destructive)' },
    ]);
  });
});
