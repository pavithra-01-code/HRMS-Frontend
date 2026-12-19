import { Area, AreaChart as RechartsAreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import type { ActiveDotProps, DotProps } from 'recharts';

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { cn } from '@/utils/cn';

import { buildChartConfig, type ChartSeries } from './chartConfig';

interface AreaChartProps<TRow extends Record<string, unknown>> {
  data: TRow[];
  xKey: keyof TRow & string;
  series: ChartSeries[];
  stacked?: boolean;
  height?: number;
  /** Explicit Y domain. Prefer tight bounds so series fill the plot area. */
  yDomain?: [number, number] | ['auto', 'auto'];
  /** Optional unit suffix for axis ticks (e.g. "%"). */
  yTickSuffix?: string;
  /** Fired when a chart point / area segment is clicked. */
  onPointClick?: (row: TRow, seriesKey: string) => void;
  className?: string;
}

export function AreaChart<TRow extends Record<string, unknown>>({
  data,
  xKey,
  series,
  stacked = false,
  height = 260,
  yDomain,
  yTickSuffix,
  onPointClick,
  className,
}: AreaChartProps<TRow>) {
  // Recharts cannot resolve its typed data keys against a generic row type.
  const categoryKey: string = xKey;
  const interactive = Boolean(onPointClick);

  return (
    <ChartContainer
      config={buildChartConfig(series)}
      className={cn('!aspect-auto h-full w-full min-h-0 min-w-0', className)}
      style={{ height }}
    >
      <RechartsAreaChart data={data} accessibilityLayer margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} />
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
        <YAxis
          tickLine={false}
          axisLine={false}
          width={yTickSuffix ? 44 : 40}
          allowDecimals={false}
          domain={yDomain}
          tickFormatter={(value) =>
            yTickSuffix ? `${value}${yTickSuffix}` : String(value)
          }
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        {series.map((item) => (
          <Area
            key={item.key}
            dataKey={item.key}
            type="monotone"
            stackId={stacked ? 'stack' : undefined}
            stroke={`var(--color-${item.key})`}
            fill={`var(--color-${item.key})`}
            fillOpacity={0.28}
            strokeWidth={2}
            style={interactive ? { cursor: 'pointer' } : undefined}
            dot={
              interactive
                ? ({
                    r: 3,
                    cursor: 'pointer',
                    onClick: (_event: unknown, payload: { payload?: TRow }) => {
                      const row = payload?.payload;
                      if (row) onPointClick?.(row, item.key);
                    },
                  } as unknown as Partial<DotProps>)
                : false
            }
            activeDot={
              interactive
                ? ({
                    r: 5,
                    cursor: 'pointer',
                    onClick: (_event: unknown, payload: { payload?: TRow }) => {
                      const row = payload?.payload;
                      if (row) onPointClick?.(row, item.key);
                    },
                  } as unknown as Partial<ActiveDotProps>)
                : undefined
            }
            onClick={(entry) => {
              if (!onPointClick) return;
              const row = (entry as { payload?: TRow } | null)?.payload;
              if (row) onPointClick(row, item.key);
            }}
          />
        ))}
      </RechartsAreaChart>
    </ChartContainer>
  );
}
