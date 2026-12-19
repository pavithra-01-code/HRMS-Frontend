import { describe, expect, it } from 'vitest';

import { cutoffDateFor, payDateFor } from './paySchedule';

const ymd = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

describe('payDateFor', () => {
  it('pays on the last weekday of the month', () => {
    // October 2026 ends on a Saturday.
    expect(ymd(payDateFor('LAST_WORKING_DAY', 0, 2026, 9))).toBe('2026-10-30');
    expect(ymd(payDateFor('LAST_WORKING_DAY', 0, 2026, 8))).toBe('2026-09-30');
  });

  it('rolls a fixed day on a weekend back to Friday and clamps to the month', () => {
    // 7 Nov 2026 is a Saturday.
    expect(ymd(payDateFor('FIXED_DAY', 7, 2026, 10))).toBe('2026-11-06');
    expect(ymd(payDateFor('FIXED_DAY', 31, 2026, 1))).toBe('2026-02-27');
  });

  it('pays on the first weekday of the next month', () => {
    expect(ymd(payDateFor('FIRST_WORKING_DAY', 0, 2026, 9))).toBe('2026-11-02');
    expect(ymd(payDateFor('FIRST_WORKING_DAY', 0, 2026, 11))).toBe('2027-01-01');
  });
});

describe('cutoffDateFor', () => {
  it('clamps the cut-off day to the month', () => {
    expect(ymd(cutoffDateFor(25, 2026, 9))).toBe('2026-10-25');
    expect(ymd(cutoffDateFor(31, 2026, 1))).toBe('2026-02-28');
  });
});
