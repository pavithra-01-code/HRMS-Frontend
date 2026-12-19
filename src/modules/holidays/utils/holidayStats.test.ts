import { describe, expect, it } from 'vitest';

import type { Holiday } from '../types/holidays.types';

import { holidayStats, inDaysLabel } from './holidayStats';

const HOLIDAYS: Holiday[] = [
  { id: '1', date: '2026-12-25', name: 'Christmas', type: 'PUBLIC' },
  { id: '2', date: '2026-01-26', name: 'Republic Day', type: 'PUBLIC' },
  { id: '3', date: '2026-08-15', name: 'Independence Day', type: 'PUBLIC' },
  { id: '4', date: '2026-10-20', name: 'Dussehra', type: 'RESTRICTED' },
];

describe('holiday stats', () => {
  const stats = holidayStats(HOLIDAYS, new Date('2026-10-08T00:00:00'));

  it('counts holidays by type', () => {
    expect(stats.byType).toEqual({ PUBLIC: 3, RESTRICTED: 1, COMPANY: 0 });
  });

  it('only counts fixed holidays on weekdays as days off', () => {
    // 15 August 2026 is a Saturday.
    expect(stats.weekdaysOff).toBe(2);
  });

  it('finds the next holiday in date order', () => {
    expect(stats.upcoming.map((holiday) => holiday.name)).toEqual(['Dussehra', 'Christmas']);
    expect(stats.next).toMatchObject({ inDays: 12, holiday: { name: 'Dussehra' } });
  });

  it('labels how soon a holiday is', () => {
    expect(inDaysLabel(0)).toBe('Today');
    expect(inDaysLabel(1)).toBe('Tomorrow');
    expect(inDaysLabel(12)).toBe('In 12 days');
  });
});
