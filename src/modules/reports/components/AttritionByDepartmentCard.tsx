import { Cell, Label, Pie, PieChart } from 'recharts';

import { ChartCard } from '@/components/charts/ChartCard';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import { cn } from '@/utils/cn';

import type { DepartmentAttrition } from '../types/reports.types';

/** Annualised attrition above this is called out. */
const HIGH_ATTRITION = 15;

/** The theme has five chart tokens; more departments than that need extra distinct colours. */
const SLICE_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--destructive)',
  'var(--muted-foreground)',
];

interface Slice extends DepartmentAttrition {
  /** CSS-safe key; department names can contain spaces. */
  key: string;
  color: string;
  /** Share of all leavers, %. */
  share: number;
}

export function AttritionByDepartmentCard({
  departments,
}: {
  departments: readonly DepartmentAttrition[];
}) {
  const totalLeavers = departments.reduce((total, row) => total + row.leavers, 0);
  const slices: Slice[] = [...departments]
    .sort((a, b) => b.attrition - a.attrition)
    .map((row, index) => ({
      ...row,
      key: `department-${index}`,
      color: SLICE_COLORS[index % SLICE_COLORS.length] ?? 'var(--chart-1)',
      share: totalLeavers ? Math.round((row.leavers / totalLeavers) * 1000) / 10 : 0,
    }));
  const bySliceKey = new Map(slices.map((slice) => [slice.key, slice]));
  const config: ChartConfig = Object.fromEntries(
    slices.map((slice) => [slice.key, { label: slice.department, color: slice.color }]),
  );

  return (
    <ChartCard
      title="Attrition by department"
      description={`Share of leavers, last 12 months; annualised above ${HIGH_ATTRITION}% is high`}
    >
      {totalLeavers === 0 ? (
        <p className="py-10 text-center text-[13px] text-muted-foreground">
          No leavers in the last 12 months.
        </p>
      ) : (
        <div className="grid items-center gap-6 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:gap-8">
          <ChartContainer
            config={config}
            className="mx-auto aspect-auto h-60 w-full max-w-64 min-w-0"
            aria-label="Leavers by department"
          >
            <PieChart accessibilityLayer>
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    hideLabel
                    nameKey="key"
                    formatter={(_value, name) => {
                      const slice = bySliceKey.get(String(name));
                      if (!slice) return null;
                      return (
                        <div className="flex min-w-44 items-start gap-2">
                          <span
                            aria-hidden
                            className="mt-0.5 size-2.5 shrink-0 rounded-[2px]"
                            style={{ backgroundColor: slice.color }}
                          />
                          <div className="grid flex-1 gap-1">
                            <span className="font-medium text-foreground">{slice.department}</span>
                            <span className="flex justify-between gap-4 text-muted-foreground">
                              Leavers
                              <span className="font-medium text-foreground tabular-nums">
                                {slice.leavers} · {slice.share}%
                              </span>
                            </span>
                            <span className="flex justify-between gap-4 text-muted-foreground">
                              Attrition
                              <span className="font-medium text-foreground tabular-nums">
                                {slice.attrition}%
                              </span>
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                }
              />
              <Pie
                data={slices}
                dataKey="leavers"
                nameKey="key"
                innerRadius="58%"
                outerRadius="92%"
                stroke="var(--card)"
                strokeWidth={2}
                paddingAngle={2}
              >
                {slices.map((slice) => (
                  <Cell key={slice.key} fill={`var(--color-${slice.key})`} />
                ))}
                <Label
                  content={({ viewBox }) => {
                    if (!viewBox || !('cx' in viewBox)) return null;
                    const { cx, cy } = viewBox;
                    return (
                      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                        <tspan x={cx} y={cy} className="fill-foreground text-2xl font-semibold">
                          {totalLeavers}
                        </tspan>
                        <tspan x={cx} y={(cy ?? 0) + 20} className="fill-muted-foreground text-xs">
                          leavers
                        </tspan>
                      </text>
                    );
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>

          <div className="min-w-0 space-y-2">
          <p className="flex justify-between gap-3 border-b pb-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            <span>Department</span>
            <span>Attrition</span>
          </p>
          <ul className="divide-y text-[13px]" aria-label="Attrition by department">
            {slices.map((slice) => (
              <li key={slice.key} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{slice.department}</span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    {slice.leavers} of {slice.headcount} · {slice.share}% of leavers
                  </span>
                </span>
                <span
                  className={cn(
                    'shrink-0 text-right font-semibold tabular-nums',
                    slice.attrition > HIGH_ATTRITION && 'text-destructive',
                  )}
                >
                  {slice.attrition}%
                </span>
              </li>
            ))}
          </ul>
          </div>
        </div>
      )}
    </ChartCard>
  );
}
