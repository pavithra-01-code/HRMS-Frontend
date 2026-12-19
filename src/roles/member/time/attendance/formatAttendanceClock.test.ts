import { describe, expect, it } from 'vitest';

import {
  formatAttendanceClock,
  formatDurationMinutes,
  minutesBetweenClocks,
} from './formatAttendanceClock';

describe('formatAttendanceClock', () => {
  it('formats 24h clock to locale short time', () => {
    expect(formatAttendanceClock('09:44')).toMatch(/9:44/i);
  });

  it('returns em dash for empty', () => {
    expect(formatAttendanceClock(null)).toBe('—');
  });
});

describe('formatDurationMinutes', () => {
  it('formats total minutes as HH:MM Hrs', () => {
    expect(formatDurationMinutes(516)).toBe('08:36 Hrs');
  });
});

describe('minutesBetweenClocks', () => {
  it('returns session length in minutes', () => {
    expect(minutesBetweenClocks('09:29', '11:15')).toBe(106);
  });
});
