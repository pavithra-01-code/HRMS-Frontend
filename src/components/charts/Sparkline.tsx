import { useId } from 'react';
import { Area, ComposedChart, Line, XAxis, YAxis } from 'recharts';

import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

interface SparklineProps {
  values: readonly number[];
  /** The same points for the previous period, drawn as a dashed line behind `values`. */
  previous?: readonly number[];
  /** Tooltip labels for the two series. */
  labels?: { current: string; previous: string };
  /** Tooltip heading for a point, from its 1-based position. */
  pointLabel?: (position: number) => string;
  /** CSS colour; defaults to the primary token. */
  color?: string;
  height?: number;
  className?: string;
}

const DEFAULT_LABELS = { current: 'This period', previous: 'Previous period' };

/** Padded bounds so two close series still read as separate lines. */
function comparisonDomain(series: readonly number[]): [number, number] {
  const low = Math.min(...series);
  const high = Math.max(...series);
  const pad = Math.max((high - low) * 0.35, 1);
  return [Math.max(0, Math.floor(low - pad)), Math.ceil(high + pad * 0.5)];
}

/** A tiny trend line with a soft fill, for KPI cards; optionally against the previous period. */
export function Sparkline({
  values,
  previous,
  labels = DEFAULT_LABELS,
  pointLabel = (position) => String(position),
  color = 'var(--primary)',
  height = 44,
  className,
}: SparklineProps) {
  const gradientId = `spark-${useId().replace(/:/g, '')}`;
  const length = Math.max(values.length, previous?.length ?? 0);
  const data = Array.from({ length }, (_, index) => ({
    position: index + 1,
    current: values[index] ?? null,
    previous: previous?.[index] ?? null,
  }));
  const compare = previous !== undefined && previous.length > 0;

  return (
    <ChartContainer
      config={{
        current: { label: labels.current, color },
        previous: { label: labels.previous, color },
      }}
      className={`aspect-auto w-full ${className ?? ''}`}
      style={{ height }}
      aria-hidden
    >
      <ComposedChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="position" hide />
        <YAxis hide domain={compare ? comparisonDomain([...values, ...previous]) : [0, 'auto']} />
        <Area
          type="monotone"
          dataKey="current"
          stroke={color}
          strokeWidth={1.75}
          fill={`url(#${gradientId})`}
          dot={false}
          activeDot={compare ? { r: 3 } : false}
          isAnimationActive={false}
        />
        {compare && (
          <>
            <ChartTooltip
              cursor={{ strokeDasharray: '3 3' }}
              content={
                <ChartTooltipContent
                  indicator="line"
                  labelFormatter={(_, payload) =>
                    pointLabel(Number(payload[0]?.payload?.position ?? 0))
                  }
                />
              }
            />
            <Line
              type="monotone"
              dataKey="previous"
              stroke={color}
              strokeOpacity={0.5}
              strokeWidth={1.5}
              strokeDasharray="4 3"
              dot={false}
              activeDot={{ r: 2.5 }}
              isAnimationActive={false}
            />
          </>
        )}
      </ComposedChart>
    </ChartContainer>
  );
}
