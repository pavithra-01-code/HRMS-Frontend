import type { ChartConfig } from '@/components/ui/chart';

export interface ChartSeries {
  /** Data key in each row. */
  key: string;
  label: string;
  /** Defaults to the theme's chart tokens (--chart-1 … --chart-5) in order. */
  color?: string;
}

const CHART_TOKEN_COUNT = 5;

export function chartColor(index: number): string {
  return `var(--chart-${(index % CHART_TOKEN_COUNT) + 1})`;
}

/** CSS custom-property safe id (spaces / punctuation break --color-* fills). */
export function chartKey(raw: string | null | undefined, index: number): string {
  const slug = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || `series-${index}`;
}

export function buildChartConfig(series: readonly ChartSeries[]): ChartConfig {
  return Object.fromEntries(
    series.map((item, index) => [
      item.key,
      { label: item.label, color: item.color ?? chartColor(index) },
    ]),
  );
}
