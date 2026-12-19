import { describe, expect, it } from 'vitest';

import { enpsScore, enpsTone, percentOf, responsesOf, signed } from './enps';

describe('eNPS', () => {
  it('is the share of promoters minus the share of detractors', () => {
    const breakdown = { promoters: 24, passives: 15, detractors: 8 };
    expect(responsesOf(breakdown)).toBe(47);
    expect(enpsScore(breakdown)).toBe(34);
    expect(enpsScore({ promoters: 1, passives: 0, detractors: 3 })).toBe(-50);
    expect(enpsScore({ promoters: 0, passives: 0, detractors: 0 })).toBe(0);
  });

  it('bands scores and formats changes', () => {
    expect(enpsTone(34)).toBe('success');
    expect(enpsTone(5)).toBe('warning');
    expect(enpsTone(-2)).toBe('danger');
    expect(percentOf(31, 60)).toBe(52);
    expect(percentOf(1, 0)).toBe(0);
    expect(signed(3)).toBe('+3');
    expect(signed(-2)).toBe('-2');
    expect(signed(0)).toBe('0');
  });
});
