import { describe, expect, it } from 'vitest';

import type { AttendanceRequest } from '@/services/hrms/attendance';
import type { LeaveRequest } from '@/services/hrms/leave';

import {
  attendanceKindOf,
  buildEvents,
  buildTasks,
  calendarCells,
  motivationLine,
  nextOccurrence,
  taskTone,
} from './memberDashboard.utils';

describe('member dashboard helpers', () => {
  it('returns the morning tagline before noon', () => {
    expect(motivationLine(new Date(2026, 9, 22, 9))).toBe(
      'Wishing you a clear, productive morning.',
    );
  });

  it('rolls a birthday into next year when it has already passed', () => {
    expect(nextOccurrence('1994-01-10', new Date(2026, 9, 22))).toBe('2027-01-10');
    expect(nextOccurrence('1994-12-25', new Date(2026, 9, 22))).toBe('2026-12-25');
  });

  it('classifies half-day and WFH attendance', () => {
    expect(attendanceKindOf({ status: 'Half Day', date: '2026-10-22' } as never)).toBe('halfday');
    expect(attendanceKindOf({ status: 'Present', isWfhWebDay: true, date: '2026-10-22' } as never)).toBe(
      'wfh',
    );
  });

  it('sorts pending leave and rejected regularizations first', () => {
    const leave: LeaveRequest[] = [
      {
        id: '1',
        leaveTypeId: 'cl',
        leaveTypeName: 'Casual leave',
        startDate: '2026-10-09',
        endDate: '2026-10-09',
        totalDays: 1,
        status: 'Approved',
        submitted: '2026-10-01',
        reason: '',
        isHalfDay: false,
      },
      {
        id: '2',
        leaveTypeId: 'sl',
        leaveTypeName: 'Sick leave',
        startDate: '2026-10-24',
        endDate: '2026-10-24',
        totalDays: 1,
        status: 'Pending',
        submitted: '2026-10-20',
        reason: '',
        isHalfDay: false,
      },
    ];
    const regs: AttendanceRequest[] = [
      {
        id: '9',
        attendanceDate: '2026-10-03',
        regularizationType: 'AttendanceCorrection',
        status: 'Rejected',
        reason: '',
        windows: [],
      },
    ];
    const tasks = buildTasks(leave, regs);
    expect(tasks.map((task) => task.status)).toEqual(['Rejected', 'Pending', 'Approved']);
    expect(taskTone('Pending')).toBe('warning');
  });

  it('builds holiday, leave, birthday and anniversary events', () => {
    const events = buildEvents({
      upcoming: [
        {
          kind: 'holiday',
          title: 'Diwali',
          startDate: '2026-11-10',
          endDate: '2026-11-10',
          isOptional: false,
        },
        {
          kind: 'leave',
          title: 'Casual leave',
          startDate: '2026-10-24',
          endDate: '2026-10-24',
          isOptional: false,
          status: 'Approved',
        },
      ],
      dateOfBirth: '1994-12-01',
      joinDate: '2024-09-24',
      today: new Date(2026, 9, 22),
    });
    expect(events.map((event) => event.badge)).toEqual(
      expect.arrayContaining(['Holiday', 'Upcoming Leave', 'Birthday', 'Work Anniversary']),
    );
  });

  it('pads a Sunday-first calendar month', () => {
    const cells = calendarCells(2026, 9);
    expect(cells[0]).toBeNull();
    expect(cells.find((cell) => cell?.day === 1)?.iso).toBe('2026-10-01');
    expect(cells.filter((cell) => cell?.day === 22)[0]?.iso).toBe('2026-10-22');
  });
});
