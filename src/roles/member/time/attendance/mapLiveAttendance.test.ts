import { describe, expect, it } from 'vitest';

import type { DailyDay } from '@/services/hrms/attendance';

import { isRunning, lastOut, workedMinutes } from './attendanceData';
import { recordFromDay } from './mapLiveAttendance';

function day(overrides: Partial<DailyDay>): DailyDay {
  return {
    date: '2026-10-23',
    dayName: 'Fri',
    dateLabel: '23 Oct',
    tableDate: '23/10/2026',
    isToday: true,
    status: 'Late',
    workedMinutes: 313,
    paidBreakMinutes: 45,
    breakTakenMinutes: 43,
    unpaidBreakMinutes: 0,
    permissionMinutes: 0,
    lateMinutes: 54,
    earlyMinutes: 0,
    shiftName: 'General',
    shiftStart: '10:00',
    shiftEnd: '19:40',
    expectedLogOff: '19:40',
    punches: [],
    ...overrides,
  };
}

describe('recordFromDay open Friday', () => {
  it('keeps a later IN running instead of closing it with an earlier last-out', () => {
    const now = new Date('2026-10-23T18:05:00+05:30');
    const record = recordFromDay(
      now,
      [
        day({
          checkIn: '10:54',
          checkOut: '16:30',
          punches: [
            { checkIn: '10:54', checkOut: '14:20', source: 'Biometric' },
            { checkIn: '14:43', checkOut: '16:30', source: 'Biometric' },
            { checkIn: '16:50', checkOut: null, source: 'Biometric' },
          ],
        }),
      ],
      now,
    );

    expect(record.punches.at(-1)?.out).toBeUndefined();
    expect(isRunning(record)).toBe(true);
    expect(lastOut(record)).toBeUndefined();
    expect(workedMinutes(record, now)).toBeGreaterThan(313);
  });

  it('does not count two open sessions up to now', () => {
    const now = new Date('2026-10-23T20:07:00+05:30');
    const record = recordFromDay(
      now,
      [
        day({
          checkIn: '10:54',
          checkOut: null,
          punches: [
            { checkIn: '10:54', checkOut: '14:20', source: 'Biometric' },
            { checkIn: '14:43', checkOut: '16:30', source: 'Biometric' },
            { checkIn: '16:50', checkOut: null, source: 'Biometric' },
            { checkIn: '19:27', checkOut: null, source: 'Biometric' },
          ],
        }),
      ],
      now,
    );

    // 10:54–14:20 + 14:43–16:30 + 16:50–19:27 + 19:27–20:07
    expect(workedMinutes(record, now)).toBe(206 + 107 + 157 + 40);
  });

  it('marks a past weekday without punches as absent', () => {
    const now = new Date('2026-10-23T20:07:00+05:30');
    const monday = new Date('2026-10-19T12:00:00+05:30');
    const record = recordFromDay(
      monday,
      [day({ date: '2026-10-19', isToday: false, status: 'Not Marked', checkIn: null, punches: [] })],
      now,
    );
    expect(record.kind).toBe('absent');
  });
});
