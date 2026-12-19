import { describe, expect, it } from 'vitest';

import {
  averageSessionMinutes,
  formatCountdown,
  formatDuration,
  remainingSeconds,
  sessionMinutes,
  sessionStatus,
  startedThisMonth,
} from './impersonation';

const NOW = new Date('2026-10-08T10:00:00.000Z');

const session = (startedAt: string, durationMinutes: number, endedAt: string | null = null) => ({
  startedAt,
  durationMinutes,
  endedAt,
});

describe('sessionStatus', () => {
  it('is active until the chosen duration runs out', () => {
    expect(sessionStatus(session('2026-10-08T09:50:00.000Z', 15), NOW)).toBe('ACTIVE');
    expect(sessionStatus(session('2026-10-08T09:45:00.000Z', 15), NOW)).toBe('EXPIRED');
    expect(sessionStatus(session('2026-10-08T09:30:00.000Z', 15), NOW)).toBe('EXPIRED');
  });

  it('is ended once the admin ends it, even before it would expire', () => {
    expect(
      sessionStatus(session('2026-10-08T09:50:00.000Z', 30, '2026-10-08T09:55:00.000Z'), NOW),
    ).toBe('ENDED');
  });
});

describe('timing', () => {
  it('counts down the seconds left', () => {
    expect(remainingSeconds(session('2026-10-08T09:50:00.000Z', 15), NOW)).toBe(300);
    expect(remainingSeconds(session('2026-10-08T09:00:00.000Z', 15), NOW)).toBe(0);
  });

  it('measures how long a session ran', () => {
    expect(sessionMinutes(session('2026-10-08T09:50:00.000Z', 30), NOW)).toBe(10);
    expect(sessionMinutes(session('2026-10-08T08:00:00.000Z', 15), NOW)).toBe(15);
    expect(
      sessionMinutes(session('2026-10-08T09:00:00.000Z', 60, '2026-10-08T09:22:00.000Z'), NOW),
    ).toBe(22);
  });

  it('averages finished sessions only', () => {
    expect(
      averageSessionMinutes(
        [
          session('2026-10-08T08:00:00.000Z', 15),
          session('2026-10-08T09:00:00.000Z', 60, '2026-10-08T09:25:00.000Z'),
          session('2026-10-08T09:55:00.000Z', 60),
        ],
        NOW,
      ),
    ).toBe(20);
    expect(averageSessionMinutes([], NOW)).toBe(0);
  });

  it('knows which sessions started this month', () => {
    expect(startedThisMonth(session('2026-10-02T09:00:00.000Z', 15), NOW)).toBe(true);
    expect(startedThisMonth(session('2026-09-20T09:00:00.000Z', 15), NOW)).toBe(false);
  });
});

describe('formatting', () => {
  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0m');
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(65)).toBe('1h 05m');
  });

  it('formats a countdown', () => {
    expect(formatCountdown(3600)).toBe('60:00');
    expect(formatCountdown(65)).toBe('1:05');
    expect(formatCountdown(-4)).toBe('0:00');
  });
});
