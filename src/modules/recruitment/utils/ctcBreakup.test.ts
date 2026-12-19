import { describe, expect, it } from 'vitest';

import { CTC_RULES } from '../constants/recruitment.constants';
import { computeCtcBreakup } from './ctcBreakup';

const annual = (breakup: ReturnType<typeof computeCtcBreakup>, key: string) =>
  [...breakup.earnings, ...breakup.benefits].find((line) => line.key === key)?.annual;

describe('computeCtcBreakup', () => {
  it('adds up to the CTC exactly', () => {
    for (const ctc of [450_000, 1_234_567, 2_400_000]) {
      for (const variablePct of [0, 10, 15]) {
        expect(computeCtcBreakup(ctc, variablePct).total).toBe(ctc);
      }
    }
  });

  it('takes the variable pay off the top before splitting the fixed part', () => {
    const breakup = computeCtcBreakup(2_000_000, 10);
    expect(breakup.variable?.annual).toBe(200_000);
    expect(annual(breakup, 'BASIC')).toBe(720_000);
    expect(annual(breakup, 'HRA')).toBe(360_000);
  });

  it('caps employer PF at the statutory wage ceiling', () => {
    const ceiling = CTC_RULES.pfWageCeilingMonthly * 12;
    const high = computeCtcBreakup(3_000_000, 0);
    expect(annual(high, 'EMPLOYER_PF')).toBe((ceiling * CTC_RULES.employerPfPct) / 100);

    const low = computeCtcBreakup(300_000, 0);
    expect(annual(low, 'EMPLOYER_PF')).toBe(Math.round(120_000 * 0.12));
  });

  it('omits variable pay when there is none', () => {
    expect(computeCtcBreakup(900_000, 0).variable).toBeUndefined();
  });

  it('reports the monthly gross of the paid components', () => {
    const breakup = computeCtcBreakup(1_200_000, 0);
    const paid = breakup.earnings.reduce((sum, line) => sum + line.annual, 0);
    expect(breakup.grossMonthly).toBe(Math.round(paid / 12));
  });
});
