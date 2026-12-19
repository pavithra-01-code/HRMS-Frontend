import { Cell, Label, Pie, PieChart as RechartsPieChart } from 'recharts';

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

import { cn } from '@/utils/cn';

import { buildChartConfig, chartColor, chartKey } from './chartConfig';

export interface PieSlice {
  key: string;
  label: string;
  value: number;
  color?: string;
}

interface PieChartProps {
  data: PieSlice[];
  height?: number;
  /** Renders a donut when set. */
  innerRadius?: number;
  outerRadius?: number;
  /** Figure written in the donut hole, e.g. the total. */
  centerLabel?: { value: string; caption: string; valueClassName?: string };
  legend?: boolean;
  /** Fired when a pie/donut slice is clicked. */
  onSliceClick?: (slice: PieSlice) => void;
}

export function PieChart({
  data,
  height = 260,
  innerRadius = 60,
  outerRadius,
  centerLabel,
  legend = true,
  onSliceClick,
}: PieChartProps) {
  const source = data.filter((slice) => slice.value > 0);
  // Normalize keys/colors so fills work when labels contain spaces (e.g. "Basic Salary").
  const slices = source.map((slice, index) => ({
    ...slice,
    key: chartKey(slice.key, index),
    color: slice.color ?? chartColor(index),
  }));
  const bySafeKey = new Map(slices.map((slice, index) => [slice.key, source[index]!]));
  const config = buildChartConfig(slices);
  const interactive = Boolean(onSliceClick);

  if (!slices.length) {
    return (
      <div
        className="flex w-full items-center justify-center text-sm text-muted-foreground"
        style={{ height }}
      >
        No chart data yet
      </div>
    );
  }

  return (
    <ChartContainer config={config} className="aspect-auto w-full min-w-0" style={{ height }}>
      <RechartsPieChart accessibilityLayer>
        <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
        <Pie
          data={slices}
          dataKey="value"
          nameKey="key"
          cx="50%"
          cy="50%"
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          stroke="var(--card)"
          strokeWidth={1}
          paddingAngle={0}
          className={interactive ? 'cursor-pointer' : undefined}
          onClick={(_, index) => {
            if (!onSliceClick) return;
            const original = source[index];
            if (original) onSliceClick(original);
          }}
        >
          {slices.map((slice, index) => (
            <Cell
              key={slice.key}
              fill={slice.color}
              className={interactive ? 'cursor-pointer outline-none' : undefined}
              onClick={() => {
                const original = bySafeKey.get(slice.key) ?? source[index];
                if (original) onSliceClick?.(original);
              }}
            />
          ))}
          {centerLabel && (
            <Label
              content={({ viewBox }) => {
                if (!viewBox || !('cx' in viewBox) || viewBox.cx == null || viewBox.cy == null) return null;
                const { cx, cy } = viewBox;
                return (
                  <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan
                      x={cx}
                      y={cy}
                      dy="-0.55em"
                      className={cn(
                        'fill-foreground text-3xl font-semibold',
                        centerLabel.valueClassName,
                      )}
                    >
                      {centerLabel.value}
                    </tspan>
                    <tspan x={cx} y={cy} dy="1.15em" className="fill-muted-foreground text-xs">
                      {centerLabel.caption}
                    </tspan>
                  </text>
                );
              }}
            />
          )}
        </Pie>
        {legend && <ChartLegend content={<ChartLegendContent nameKey="key" />} />}
      </RechartsPieChart>
    </ChartContainer>
  );
}
