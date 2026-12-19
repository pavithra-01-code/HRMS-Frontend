import { CartesianGrid, Line, LineChart as RechartsLineChart, XAxis, YAxis } from 'recharts';

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

import { buildChartConfig, type ChartSeries } from './chartConfig';

interface LineChartProps<TRow extends Record<string, unknown>> {
  data: TRow[];
  xKey: keyof TRow & string;
  series: ChartSeries[];
  height?: number;
}

export function LineChart<TRow extends Record<string, unknown>>({
  data,
  xKey,
  series,
  height = 260,
}: LineChartProps<TRow>) {
  // Recharts cannot resolve its typed data keys against a generic row type.
  const categoryKey: string = xKey;

  return (
    <ChartContainer config={buildChartConfig(series)} className="w-full" style={{ height }}>
      <RechartsLineChart data={data} accessibilityLayer>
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
        <YAxis tickLine={false} axisLine={false} width={32} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        {series.map((item) => (
          <Line
            key={item.key}
            dataKey={item.key}
            type="monotone"
            stroke={`var(--color-${item.key})`}
            strokeWidth={2}
            dot={false}
          />
        ))}
      </RechartsLineChart>
    </ChartContainer>
  );
}
