import { Bar, BarChart as RechartsBarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

import { buildChartConfig, type ChartSeries } from './chartConfig';

interface BarChartProps<TRow extends Record<string, unknown>> {
  data: TRow[];
  xKey: keyof TRow & string;
  series: ChartSeries[];
  layout?: 'horizontal' | 'vertical';
  height?: number;
  /** Stack series in a single column per category. */
  stacked?: boolean;
  /** Fired when a bar (or stack segment) is clicked. */
  onBarClick?: (row: TRow, seriesKey: string) => void;
}

export function BarChart<TRow extends Record<string, unknown>>({
  data,
  xKey,
  series,
  layout = 'horizontal',
  height = 260,
  stacked = false,
  onBarClick,
}: BarChartProps<TRow>) {
  const vertical = layout === 'vertical';
  // Recharts cannot resolve its typed data keys against a generic row type.
  const categoryKey: string = xKey;
  const interactive = Boolean(onBarClick);

  return (
    <ChartContainer config={buildChartConfig(series)} className="w-full" style={{ height }}>
      <RechartsBarChart
        data={data}
        layout={vertical ? 'vertical' : 'horizontal'}
        accessibilityLayer
      >
        <CartesianGrid vertical={vertical} horizontal={!vertical} />
        {vertical ? (
          <>
            <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <YAxis
              dataKey={categoryKey}
              type="category"
              tickLine={false}
              axisLine={false}
              width={110}
            />
          </>
        ) : (
          <>
            <XAxis
              dataKey={categoryKey}
              tickLine={false}
              axisLine={false}
              minTickGap={12}
              interval="preserveStartEnd"
              tick={{ fontSize: 11 }}
              tickFormatter={(value) => {
                const text = String(value);
                return text.length > 14 ? `${text.slice(0, 13)}…` : text;
              }}
            />
            <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
          </>
        )}
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        {series.map((item, index) => (
          <Bar
            key={item.key}
            dataKey={item.key}
            fill={`var(--color-${item.key})`}
            stackId={stacked ? 'stack' : undefined}
            cursor={interactive ? 'pointer' : undefined}
            radius={
              stacked
                ? index === series.length - 1
                  ? [4, 4, 0, 0]
                  : index === 0
                    ? [0, 0, 4, 4]
                    : 0
                : 4
            }
            onClick={(entry) => {
              if (!onBarClick) return;
              const row = (entry?.payload ?? null) as TRow | null;
              if (row) onBarClick(row, item.key);
            }}
          />
        ))}
      </RechartsBarChart>
    </ChartContainer>
  );
}
