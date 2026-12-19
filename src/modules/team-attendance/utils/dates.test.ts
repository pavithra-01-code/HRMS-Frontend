import { describe, expect, it } from 'vitest';

import { addDaysIso, formatTeamDayLabel, localTodayIso, parseLocalIso } from './dates';

describe('localTodayIso', () => {
  it('formats a local calendar date', () => {
    expect(localTodayIso(new Date(2026, 9, 27, 1, 0, 0))).toBe('2026-10-27');
  });
});

describe('addDaysIso', () => {
  it('moves by calendar days', () => {
    expect(addDaysIso('2026-10-27', -1)).toBe('2026-10-26');
    expect(addDaysIso('2026-10-27', 1)).toBe('2026-10-28');
  });
});

describe('parseLocalIso / formatTeamDayLabel', () => {
  it('parses without UTC shift', () => {
    const date = parseLocalIso('2026-10-27');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(9);
    expect(date.getDate()).toBe(27);
    expect(formatTeamDayLabel('2026-10-27')).toMatch(/27/);
  });
});
