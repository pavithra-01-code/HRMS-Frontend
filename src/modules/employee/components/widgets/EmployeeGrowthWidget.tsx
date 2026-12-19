import { ListFilter } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';

import { ChartCard } from '@/components/charts/ChartCard';
import { TrendBadge } from '@/components/common/TrendBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePermission } from '@/hooks/auth/usePermission';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';

import { useDepartmentOptions } from '../../hooks/useDepartmentOptions';
import { useEmployeeStats } from '../../hooks/useEmployeeStats';
import type { EmployeeStats } from '../../types/employee.types';

const ALL_DEPARTMENTS = 'all';
const CONTROL_CLASSES = 'h-9 shadow-xs';

const percentChange = (from: number, to: number) => (from === 0 ? 0 : ((to - from) / from) * 100);

/** The month with the biggest headcount gain so far this year. */
function peakMonth(growth: EmployeeStats['growth']) {
  let peak: { month: string; gain: number } | undefined;
  growth.forEach((point, index) => {
    const previous = growth[index - 1]?.thisYear;
    if (point.thisYear === null || previous === undefined || previous === null) return;
    const gain = point.thisYear - previous;
    if (!peak || gain > peak.gain) peak = { month: point.month, gain };
  });
  return peak;
}

export default function EmployeeGrowthWidget() {
  const [departmentId, setDepartmentId] = useState(ALL_DEPARTMENTS);
  const [compare, setCompare] = useState(true);
  const stats = useEmployeeStats(departmentId === ALL_DEPARTMENTS ? {} : { departmentId });
  const departments = useDepartmentOptions();
  const format = useFormatters();
  const { can } = usePermission();

  const year = new Date().getFullYear();
  const config = {
    thisYear: { label: `Employees ${year}`, color: 'var(--chart-1)' },
    lastYear: { label: `Employees ${year - 1}`, color: 'var(--muted-foreground)' },
  } satisfies ChartConfig;

  return (
    <ChartCard
      title="Employee Number Growth"
      description="Monthly headcount compared to previous year"
      action={
        <div className="flex shrink-0 items-center gap-2">
          {can(PERMISSIONS.EMPLOYEE.VIEW_ALL) && (
            <Select value={departmentId} onValueChange={setDepartmentId}>
              <SelectTrigger className={CONTROL_CLASSES} aria-label="Department">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value={ALL_DEPARTMENTS}>All departments</SelectItem>
                {departments.data?.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className={CONTROL_CLASSES}
                aria-label="Chart options"
              >
                <ListFilter />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-56">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="growth-compare"
                  checked={compare}
                  onCheckedChange={(checked) => setCompare(checked === true)}
                />
                <Label htmlFor="growth-compare" className="font-normal">
                  Compare with {year - 1}
                </Label>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      }
    >
      <QueryState query={stats} loading={<LoadingState rows={5} />}>
        {(data) => {
          const lastYearEnd = data.growth.at(-1)?.lastYear ?? 0;
          const peak = peakMonth(data.growth);
          const monthsSoFar = data.growth.filter((point) => point.thisYear !== null);
          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex gap-10">
                  <Figure
                    value={format.number(lastYearEnd)}
                    caption={`Employees ${year - 1}`}
                    dotClass="bg-muted-foreground"
                  />
                  <Figure
                    value={format.number(data.total)}
                    caption={`Employees ${year}`}
                    dotClass="bg-chart-1"
                    badge={<TrendBadge change={percentChange(lastYearEnd, data.total)} />}
                  />
                </div>
                {peak && (
                  <p className="text-right text-xs text-muted-foreground">
                    Peak month · {peak.month}
                    <span className="mt-1 block text-sm font-semibold text-foreground">
                      {peak.gain >= 0 ? '+' : ''}
                      {format.number(peak.gain)} net hires
                    </span>
                  </p>
                )}
              </div>
              <ChartContainer config={config} className="aspect-auto h-60 w-full">
                <ComposedChart
                  data={monthsSoFar}
                  margin={{ top: 8, right: 4, bottom: 0, left: -8 }}
                  accessibilityLayer
                >
                  <defs>
                    <linearGradient id="growth-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-thisYear)" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="var(--color-thisYear)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    fontSize={11}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={40}
                    fontSize={11}
                    allowDecimals={false}
                  />
                  <ChartTooltip
                    cursor={{ stroke: 'var(--border)', strokeDasharray: '4 4' }}
                    content={<ChartTooltipContent />}
                  />
                  {compare && (
                    <Line
                      dataKey="lastYear"
                      type="monotone"
                      stroke="var(--color-lastYear)"
                      strokeDasharray="5 5"
                      strokeWidth={1.5}
                      dot={false}
                      activeDot={{ r: 4, fill: 'var(--card)', strokeWidth: 2 }}
                    />
                  )}
                  <Area
                    dataKey="thisYear"
                    type="monotone"
                    stroke="var(--color-thisYear)"
                    strokeWidth={2}
                    fill="url(#growth-fill)"
                    activeDot={{ r: 5, fill: 'var(--card)', strokeWidth: 2.5 }}
                  />
                </ComposedChart>
              </ChartContainer>
            </div>
          );
        }}
      </QueryState>
    </ChartCard>
  );
}

interface FigureProps {
  value: string;
  caption: string;
  dotClass: string;
  badge?: ReactNode;
}

function Figure({ value, caption, dotClass, badge }: FigureProps) {
  return (
    <div className="space-y-1">
      <p className="flex items-center gap-2 text-[26px] leading-8 font-semibold tabular-nums">
        {value}
        {badge}
      </p>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className={cn('size-2 rounded-full', dotClass)} aria-hidden />
        {caption}
      </p>
    </div>
  );
}
