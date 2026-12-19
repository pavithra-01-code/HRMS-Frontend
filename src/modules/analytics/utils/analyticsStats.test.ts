import { describe, expect, it } from 'vitest';

import { AGE_BANDS, TENURE_BANDS } from '../constants/analytics.constants';
import type { ExploreSlice } from '../types/analytics.types';

import { bandOf, formatChange, metricChange, topSlices, weightedAverage } from './analyticsStats';

const slice = (key: string, headcount: number, value: number): ExploreSlice => ({
  key,
  label: key,
  headcount,
  value,
  previous: value,
});

describe('metricChange', () => {
  it('reports percentages in points and judges them by direction', () => {
    expect(metricChange('ATTRITION', 14.2, 12)).toEqual({
      delta: 2.2,
      unit: 'POINTS',
      improving: false,
    });
    expect(metricChange('GENDER_DIVERSITY', 38, 35.5)).toMatchObject({
      delta: 2.5,
      improving: true,
    });
  });

  it('reports other figures as a relative change', () => {
    expect(metricChange('HEADCOUNT', 110, 100)).toEqual({
      delta: 10,
      unit: 'PERCENT',
      improving: true,
    });
    expect(metricChange('AVG_CTC', 1_100_000, 1_000_000).improving).toBe(false);
  });

  it('is flat when there is nothing to compare with', () => {
    expect(metricChange('HEADCOUNT', 12, 0)).toEqual({
      delta: 0,
      unit: 'PERCENT',
      improving: null,
    });
  });
});

describe('formatChange', () => {
  it('signs the change and names the unit', () => {
    expect(formatChange({ delta: 2.2, unit: 'POINTS', improving: false })).toBe('+2.2 pts');
    expect(formatChange({ delta: -4, unit: 'PERCENT', improving: false })).toBe('−4%');
    expect(formatChange({ delta: 0, unit: 'PERCENT', improving: null })).toBe('0%');
  });
});

describe('bandOf', () => {
  it('puts each value in the first band it is below', () => {
    expect(bandOf(TENURE_BANDS, 0.4)?.label).toBe('Under 1 yr');
    expect(bandOf(TENURE_BANDS, 1)?.label).toBe('1–2 yrs');
    expect(bandOf(TENURE_BANDS, 7)?.label).toBe('5+ yrs');
    expect(bandOf(AGE_BANDS, 30)?.label).toBe('25–30');
    expect(bandOf(AGE_BANDS, 31)?.label).toBe('31–35');
  });
});

describe('slices', () => {
  it('keeps the largest slices for charting', () => {
    const slices = [slice('a', 4, 1), slice('b', 10, 1), slice('c', 7, 1)];
    expect(topSlices(slices, 2).map((item) => item.key)).toEqual(['b', 'c']);
  });

  it('weights averages by headcount', () => {
    expect(weightedAverage([slice('a', 30, 10), slice('b', 10, 30)])).toBe(15);
    expect(weightedAverage([])).toBe(0);
  });
});
