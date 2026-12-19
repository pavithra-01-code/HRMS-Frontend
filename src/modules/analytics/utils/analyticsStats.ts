import { METRIC_META, type Band, type Metric } from '../constants/analytics.constants';
import type { ExploreSlice } from '../types/analytics.types';

export interface MetricChange {
  delta: number;
  /** Percentages change in points; other figures change relative to their start. */
  unit: 'POINTS' | 'PERCENT';
  /** Moving in the metric's good direction; null when flat. */
  improving: boolean | null;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

export function metricChange(metric: Metric, value: number, previous: number): MetricChange {
  const meta = METRIC_META[metric];
  const points = meta.unit === 'PERCENT';
  const delta = points
    ? round1(value - previous)
    : previous
      ? round1(((value - previous) / previous) * 100)
      : 0;
  return {
    delta,
    unit: points ? 'POINTS' : 'PERCENT',
    improving: delta === 0 ? null : delta > 0 === meta.higherIsBetter,
  };
}

export function formatChange({ delta, unit }: MetricChange): string {
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
  return `${sign}${Math.abs(delta)}${unit === 'POINTS' ? ' pts' : '%'}`;
}

export function bandOf(bands: readonly Band[], years: number): Band | undefined {
  return bands.find((band) => years < band.below);
}

/** The largest slices by headcount, for charts that draw one series per slice. */
export function topSlices(slices: readonly ExploreSlice[], count: number): ExploreSlice[] {
  return [...slices].sort((a, b) => b.headcount - a.headcount).slice(0, count);
}

/** Headcount-weighted mean of the slices, for figures that do not simply add up. */
export function weightedAverage(slices: readonly Pick<ExploreSlice, 'headcount' | 'value'>[]) {
  const people = slices.reduce((total, slice) => total + slice.headcount, 0);
  if (!people) return 0;
  return round1(slices.reduce((total, slice) => total + slice.value * slice.headcount, 0) / people);
}
