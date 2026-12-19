import { describe, expect, it } from 'vitest';

import type { RosterRow, ShiftDefinition } from '../types/shifts.types';

import { assignedShiftCount, coverageGaps, coverageOf } from './coverage';

const SATURDAY = '2026-10-10';
const MONDAY = '2026-10-12';
const DAYS = [SATURDAY, MONDAY];

const GENERAL: ShiftDefinition = {
  code: 'GEN',
  name: 'General',
  start: '09:30',
  end: '18:30',
  tone: 'primary',
  minStaff: 2,
  coverage: 'WEEKDAYS',
};
const SUPPORT: ShiftDefinition = { ...GENERAL, code: 'SUP', coverage: 'EVERY_DAY', minStaff: 1 };

function row(id: string, days: Record<string, string>): RosterRow {
  return {
    employee: { id, code: id, fullName: id },
    designation: 'Engineer',
    departmentId: 'dep-eng',
    departmentName: 'Engineering',
    days,
  };
}

const ROWS = [
  row('a', { [SATURDAY]: 'OFF', [MONDAY]: 'GEN' }),
  row('b', { [SATURDAY]: 'SUP', [MONDAY]: 'SUP' }),
];

describe('roster coverage', () => {
  it('counts people per shift per day', () => {
    expect(coverageOf(ROWS, DAYS)).toEqual({
      OFF: { [SATURDAY]: 1 },
      GEN: { [MONDAY]: 1 },
      SUP: { [SATURDAY]: 1, [MONDAY]: 1 },
    });
  });

  it('only checks office shifts on weekdays', () => {
    const gaps = coverageGaps([GENERAL, SUPPORT], coverageOf(ROWS, DAYS), DAYS);
    expect(gaps.map((gap) => [gap.shift.code, gap.day, gap.staffed])).toEqual([['GEN', MONDAY, 1]]);
  });

  it('counts assigned shifts without days off', () => {
    expect(assignedShiftCount(ROWS)).toBe(3);
  });
});
