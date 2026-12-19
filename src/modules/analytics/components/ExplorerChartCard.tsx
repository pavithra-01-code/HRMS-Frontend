import { AreaChart } from '@/components/charts/AreaChart';
import { BarChart } from '@/components/charts/BarChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { chartColor } from '@/components/charts/chartConfig';
import { LineChart } from '@/components/charts/LineChart';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  DIMENSION_LABELS,
  MAX_CHART_SLICES,
  METRIC_META,
  type ChartType,
} from '../constants/analytics.constants';
import type { ExploreResult } from '../types/analytics.types';
import { topSlices } from '../utils/analyticsStats';

const LAKH = 100_000;
const CHART_HEIGHT = 300;
/** Axis labels include the year once the period spans more than a year. */
const SHORT_PERIOD = 12;

interface ExplorerChartCardProps {
  result: ExploreResult;
  chartType: ChartType;
  refreshing: boolean;
}

export function ExplorerChartCard({ result, chartType, refreshing }: ExplorerChartCardProps) {
  const format = useFormatters();
  const meta = METRIC_META[result.metric];
  const inLakh = meta.unit === 'CURRENCY';
  const scale = (value: number) => (inLakh ? Math.round((value / LAKH) * 10) / 10 : value);
  const unitNote = inLakh ? ' (₹ lakh)' : meta.unit === 'PERCENT' ? ' (%)' : '';
  const dimension = DIMENSION_LABELS[result.dimension].toLowerCase();
  const plotted = topSlices(result.slices, MAX_CHART_SLICES);

  const barData = result.slices.map((slice) => ({
    label: slice.label,
    previous: scale(slice.previous),
    current: scale(slice.value),
  }));
  const trendData = result.points.map((point) => ({
    label: format.pattern(`${point.month}-01`, result.months > SHORT_PERIOD ? 'MMM yy' : 'MMM'),
    ...Object.fromEntries(plotted.map((slice) => [slice.key, scale(point.slices[slice.key] ?? 0)])),
  }));
  const trendSeries = plotted.map((slice) => ({ key: slice.key, label: slice.label }));

  return (
    <ChartCard
      title={`${meta.label} by ${dimension}${unitNote}`}
      description={
        chartType === 'BAR'
          ? `Now against ${result.months} months ago`
          : `Month-end values over the last ${result.months} months${
              result.slices.length > MAX_CHART_SLICES ? ` · ${MAX_CHART_SLICES} largest slices` : ''
            }`
      }
      className={cn('transition-opacity', refreshing && 'opacity-60')}
    >
      {chartType === 'BAR' ? (
        <BarChart
          data={barData}
          xKey="label"
          series={[
            {
              key: 'previous',
              label: `${result.months} months ago`,
              color: 'var(--muted-foreground)',
            },
            { key: 'current', label: 'Now', color: 'var(--primary)' },
          ]}
          height={CHART_HEIGHT}
        />
      ) : chartType === 'LINE' ? (
        <LineChart data={trendData} xKey="label" series={trendSeries} height={CHART_HEIGHT} />
      ) : (
        <AreaChart data={trendData} xKey="label" series={trendSeries} height={CHART_HEIGHT} />
      )}
      {chartType !== 'BAR' && (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          {trendSeries.map((series, index) => (
            <li key={series.key} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5 rounded-full"
                style={{ backgroundColor: chartColor(index) }}
              />
              {series.label}
            </li>
          ))}
        </ul>
      )}
    </ChartCard>
  );
}
