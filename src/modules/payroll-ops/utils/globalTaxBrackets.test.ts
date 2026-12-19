import { describe, expect, it } from 'vitest';

import { validateTaxBrackets } from './globalTaxBrackets';

describe('validateTaxBrackets', () => {
  it('requires at least one bracket', () => {
    expect(validateTaxBrackets([])).toContain('At least one bracket is required.');
  });

  it('rejects overlapping bands', () => {
    const errors = validateTaxBrackets([
      { sortOrder: 1, fromInclusive: 0, toInclusive: 100, ratePercent: 10 },
      { sortOrder: 2, fromInclusive: 50, toInclusive: 200, ratePercent: 20 },
    ]);
    expect(errors.some((row) => row.includes('overlaps'))).toBe(true);
  });

  it('allows contiguous bands', () => {
    expect(
      validateTaxBrackets([
        { sortOrder: 1, fromInclusive: 0, toInclusive: 250000, ratePercent: 0 },
        { sortOrder: 2, fromInclusive: 250000, toInclusive: 500000, ratePercent: 5 },
        { sortOrder: 3, fromInclusive: 500000, toInclusive: null, ratePercent: 10 },
      ]),
    ).toEqual([]);
  });

  it('rejects invalid rates', () => {
    const errors = validateTaxBrackets([
      { sortOrder: 1, fromInclusive: 0, toInclusive: 100, ratePercent: 120 },
    ]);
    expect(errors.some((row) => row.includes('rate'))).toBe(true);
  });
});
