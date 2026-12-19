import { Info } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, XAxis } from 'recharts';

import { ChartCard } from '@/components/charts/ChartCard';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/utils/cn';
import { formatDuration, splitMinutes } from '@/utils/format/formatDuration';

import {
  WORK_HOURS_PERIOD_LABELS,
  WORK_HOURS_PERIODS,
  type WorkHoursPeriod,
} from '../../constants/dashboard.constants';
import { useOrganisationOverview } from '../../hooks/useDashboardData';
import type { WorkHoursPoint } from '../../types/dashboard.types';

const CHART_CONFIG = {
  work: { label: 'Work time', color: 'var(--chart-1)' },
  overtime: { label: 'Overtime', color: 'var(--destructive)' },
} satisfies ChartConfig;

const OVERTIME_OPACITY = 0.45;
const WEEKEND_OPACITY = 0.25;
const BAR_RADIUS = 6;
/** Card-coloured outline that separates the stacked segments. */
const BAR_GAP_STROKE = 3;

const LEGEND = [
  { key: 'work', label: 'Work time', dotClass: 'bg-chart-1' },
  { key: 'overtime', label: 'Overtime', dotClass: 'bg-destructive/45' },
  { key: 'weekend', label: 'Weekend', dotClass: 'bg-muted-foreground/25' },
] as const;

const isPeriod = (value: string): value is WorkHoursPeriod =>
  WORK_HOURS_PERIODS.some((period) => period === value);

interface TickProps {
  x?: number;
  y?: number;
  payload?: { value: string; index: number };
  points: WorkHoursPoint[];
}

function DayTick({ x = 0, y = 0, payload, points }: TickProps) {
  if (!payload) return null;
  const current = points[payload.index]?.current;
  return (
    <text
      x={x}
      y={y + 14}
      textAnchor="middle"
      fontSize={11}
      className={current ? 'fill-foreground font-semibold' : 'fill-muted-foreground'}
    >
      {payload.value}
    </text>
  );
}

export default function WorkHoursWidget() {
  const [period, setPeriod] = useState<WorkHoursPeriod>('week');
  const overview = useOrganisationOverview();

  return (
    <ChartCard
      title={
        <span className="flex items-center gap-1.5">
          Member Work Hours
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" className="text-muted-foreground" aria-label="About work hours">
                <Info className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Hours logged across the organisation</TooltipContent>
          </Tooltip>
        </span>
      }
      action={
        <Select value={period} onValueChange={(value) => isPeriod(value) && setPeriod(value)}>
          <SelectTrigger className="h-9 min-w-[140px] shadow-xs" aria-label="Period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {WORK_HOURS_PERIODS.map((value) => (
              <SelectItem key={value} value={value}>
                {WORK_HOURS_PERIOD_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      <QueryState query={overview} loading={<LoadingState rows={5} />}>
        {({ workHours }) => {
          const summary = workHours[period];
          const { hours, minutes } = splitMinutes(summary.totalMinutes);
          const rising = summary.changeMinutes >= 0;
          return (
            <div className="flex flex-1 flex-col gap-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex items-end gap-4">
                  <p className="text-[28px] leading-8 font-semibold tabular-nums">
                    {hours}
                    <span className="mx-1 text-sm font-normal text-muted-foreground">h</span>
                    {minutes}
                    <span className="ml-1 text-sm font-normal text-muted-foreground">m</span>
                  </p>
                  <div className="space-y-1 pb-0.5">
                    <p className="text-[11px] text-muted-foreground">vs. last {period}</p>
                    <span
                      className={cn(
                        'inline-flex h-6 items-center rounded-full px-2 text-[11px] font-semibold tabular-nums',
                        rising
                          ? 'bg-success/12 text-success'
                          : 'bg-destructive/12 text-destructive',
                      )}
                    >
                      {rising ? '+' : ''}
                      {formatDuration(summary.changeMinutes)}
                    </span>
                  </div>
                </div>
                <ul className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  {LEGEND.filter((item) => period === 'week' || item.key !== 'weekend').map(
                    (item) => (
                      <li key={item.key} className="flex items-center gap-1.5">
                        <span className={cn('size-2 rounded-full', item.dotClass)} aria-hidden />
                        {item.label}
                      </li>
                    ),
                  )}
                </ul>
              </div>
              <ChartContainer config={CHART_CONFIG} className="aspect-auto min-h-52 w-full flex-1">
                <BarChart
                  data={summary.points}
                  margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
                  barCategoryGap="28%"
                  accessibilityLayer
                >
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    tick={<DayTick points={summary.points} />}
                  />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="work"
                    stackId="hours"
                    fill="var(--color-work)"
                    radius={BAR_RADIUS}
                    stroke="var(--card)"
                    strokeWidth={BAR_GAP_STROKE}
                  >
                    {summary.points.map((point) => (
                      <Cell
                        key={point.label}
                        fill={point.weekend ? 'var(--muted-foreground)' : 'var(--color-work)'}
                        fillOpacity={point.weekend ? WEEKEND_OPACITY : 1}
                      />
                    ))}
                  </Bar>
                  <Bar
                    dataKey="overtime"
                    stackId="hours"
                    fill="var(--color-overtime)"
                    fillOpacity={OVERTIME_OPACITY}
                    radius={BAR_RADIUS}
                    stroke="var(--card)"
                    strokeWidth={BAR_GAP_STROKE}
                  />
                </BarChart>
              </ChartContainer>
            </div>
          );
        }}
      </QueryState>
    </ChartCard>
  );
}
