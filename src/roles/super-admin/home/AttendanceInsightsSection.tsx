import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Briefcase,
  Coffee,
  Home,
  Maximize2,
  Umbrella,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { AreaChart } from '@/components/charts/AreaChart';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { APP_CONFIG } from '@/config/app.config';
import { localTodayIso } from '@/modules/team-attendance/utils/dates';
import { SectionRefreshButton } from '@/roles/common/DashboardRefresh';
import { dashTile } from '@/roles/common/dashboardSurfaces';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  dashboardApi,
  dashboardKeys,
  type AttendanceInsightsQuery,
} from '@/services/hrms/dashboard';
import { cn } from '@/utils/cn';

export type AttendanceInsightsFocus =
  | 'leave'
  | 'wfh'
  | 'leave-wfh'
  | 'permissions'
  | 'exceptions'
  | 'without-permission'
  | 'not-punched-no-leave-wfh'
  | 'waiting-approval'
  | 'not-approved'
  | 'breaks'
  | 'employee'
  | 'checkins';

type PeriodPreset = 'today' | '7' | '30' | 'custom';

function addDaysIso(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function resolvePeriod(preset: PeriodPreset, customStart: string, customEnd: string) {
  const today = localTodayIso();
  if (preset === 'today') return { startDate: today, endDate: today };
  if (preset === '7') return { startDate: addDaysIso(today, -6), endDate: today };
  if (preset === '30') return { startDate: addDaysIso(today, -29), endDate: today };
  const start = customStart || addDaysIso(today, -29);
  const end = customEnd || today;
  return start <= end ? { startDate: start, endDate: end } : { startDate: end, endDate: start };
}

function pct(count: number, tracked: number) {
  if (tracked <= 0) return '0%';
  return `${((count * 100) / tracked).toFixed(1)}%`;
}

function InsightKpi({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  onClick,
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: LucideIcon;
  tone: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex min-h-[5.5rem] cursor-pointer flex-col gap-2 rounded-xl border border-border/70 bg-card/80 p-3 text-left transition-colors',
        'hover:border-violet-400/50 hover:bg-violet-500/5 outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <span className={cn('rounded-lg p-1.5', tone)}>
          <Icon className="size-3.5" aria-hidden />
        </span>
      </div>
      <p className="text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </button>
  );
}

/** Home dashboard Attendance Insights block (KPIs + trend + Leave/WFH mix). */
export function AttendanceInsightsSection({
  organizationId,
  onOpenDetails,
  className,
}: {
  organizationId?: string;
  onOpenDetails: (focus?: AttendanceInsightsFocus, period?: { startDate: string; endDate: string }) => void;
  className?: string;
}) {
  const [preset, setPreset] = useState<PeriodPreset>('30');
  const [customStart, setCustomStart] = useState(() => addDaysIso(localTodayIso(), -29));
  const [customEnd, setCustomEnd] = useState(() => localTodayIso());
  const period = useMemo(
    () => resolvePeriod(preset, customStart, customEnd),
    [preset, customStart, customEnd],
  );

  function applyPreset(next: PeriodPreset) {
    setPreset(next);
    if (next === 'custom') return;
    const nextPeriod = resolvePeriod(next, customStart, customEnd);
    setCustomStart(nextPeriod.startDate);
    setCustomEnd(nextPeriod.endDate);
  }

  function applyCustomStart(value: string) {
    setCustomStart(value);
    setPreset('custom');
  }

  function applyCustomEnd(value: string) {
    setCustomEnd(value);
    setPreset('custom');
  }

  const filters: AttendanceInsightsQuery = useMemo(
    () => ({
      organizationId,
      startDate: period.startDate,
      endDate: period.endDate,
    }),
    [organizationId, period.endDate, period.startDate],
  );

  const summaryQuery = useQuery({
    queryKey: dashboardKeys.attendanceInsightsSummary(filters),
    queryFn: () => dashboardApi.attendanceInsightsSummary(filters),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });

  const summary = summaryQuery.data?.summary;
  const tracked = summary?.employeesTracked ?? 0;
  const breakEstimated = summaryQuery.data?.breakSource === 'SessionGapEstimate';
  const trendRows = (summaryQuery.data?.dailyAttendanceTrend ?? []).map((point) => ({
    day: point.label,
    date: point.date,
    presentPercent: Number(point.presentPercent) || 0,
    wfhPercent: Number(point.wfhPercent) || 0,
    breakExceededPercent: Number(point.breakExceededPercent) || 0,
  }));
  const trendYMax = useMemo(() => {
    let max = 0;
    for (const row of trendRows) {
      max = Math.max(max, row.presentPercent, row.wfhPercent, row.breakExceededPercent);
    }
    // Tight ceiling so series use vertical space instead of sitting in the bottom third.
    return Math.max(10, Math.min(100, Math.ceil((max * 1.2) / 5) * 5));
  }, [trendRows]);

  function openTrendPoint(
    row: (typeof trendRows)[number],
    seriesKey: string,
  ) {
    const focus: AttendanceInsightsFocus =
      seriesKey === 'breakExceededPercent'
        ? 'breaks'
        : seriesKey === 'wfhPercent'
          ? 'wfh'
          : 'checkins';
    const day = row.date || period.startDate;
    onOpenDetails(focus, { startDate: day, endDate: day });
  }
  const dist = summaryQuery.data?.leaveWfhDistribution;
  const leaveWfhSlices = [
    {
      key: 'leave',
      label: 'Leave',
      value: dist?.leaveEmployees ?? 0,
      color: 'var(--chart-4)',
    },
    {
      key: 'wfh',
      label: 'WFH',
      value: dist?.wfhEmployees ?? 0,
      color: 'var(--chart-5)',
    },
  ];
  const leaveWfhTotal = leaveWfhSlices.reduce((sum, slice) => sum + slice.value, 0);
  const periodLabel = `${period.startDate} → ${period.endDate}`;

  return (
    <section
      className={cn(
        dashTile,
        'overflow-hidden border-violet-500/35 bg-gradient-to-br from-violet-500/[0.07] via-card to-card shadow-sm',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-violet-500/20 px-4 py-3 sm:px-5">
        <div className="min-w-0 space-y-1">
          <h2 className="text-base font-semibold tracking-normal text-violet-800 dark:text-violet-200">
            Attendance Insights
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Attendance operations and employee activity · {periodLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="grid gap-1">
            <span className="text-[11px] font-medium text-muted-foreground">Period</span>
            <Select
              value={preset}
              onValueChange={(value) => applyPreset(value as PeriodPreset)}
            >
              <SelectTrigger className="h-9 w-[9.5rem]" aria-label="Attendance period">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="custom">Custom range</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1">
            <span className="text-[11px] font-medium text-muted-foreground">From</span>
            <Input
              type="date"
              value={period.startDate}
              onChange={(event) => applyCustomStart(event.target.value)}
              className="h-9 w-[9.5rem]"
              aria-label="Attendance from date"
            />
          </div>
          <div className="grid gap-1">
            <span className="text-[11px] font-medium text-muted-foreground">To</span>
            <Input
              type="date"
              value={period.endDate}
              onChange={(event) => applyCustomEnd(event.target.value)}
              className="h-9 w-[9.5rem]"
              aria-label="Attendance to date"
            />
          </div>
          <div className="flex h-9 items-center gap-2">
            <SectionRefreshButton
              onClick={() => void summaryQuery.refetch()}
              busy={summaryQuery.isFetching}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 border-primary/40 text-foreground hover:bg-primary/10"
              onClick={() => onOpenDetails(undefined, period)}
            >
              <Maximize2 className="size-3.5" aria-hidden />
              View Details
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {summaryQuery.isLoading ? (
          <LoadingState rows={6} />
        ) : summaryQuery.isError ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-10 text-center">
            <p className="text-sm font-medium">Could not load attendance insights</p>
            <p className="text-sm text-muted-foreground">{getErrorMessage(summaryQuery.error)}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void summaryQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
              <InsightKpi
                label="On Leave"
                value={summary?.onLeaveEmployees ?? 0}
                hint={`${pct(summary?.onLeaveEmployees ?? 0, tracked)} of tracked`}
                icon={Umbrella}
                tone="bg-violet-500/15 text-violet-700 dark:text-violet-300"
                onClick={() => onOpenDetails('leave', period)}
              />
              <InsightKpi
                label="WFH"
                value={summary?.workFromHomeEmployees ?? 0}
                hint={`${pct(summary?.workFromHomeEmployees ?? 0, tracked)} of tracked`}
                icon={Home}
                tone="bg-sky-500/15 text-sky-700 dark:text-sky-300"
                onClick={() => onOpenDetails('wfh', period)}
              />
              <InsightKpi
                label="Permission Taken"
                value={summary?.permissionTakenEmployees ?? 0}
                hint="Employees with approved permissions"
                icon={Briefcase}
                tone="bg-blue-500/15 text-blue-700 dark:text-blue-300"
                onClick={() => onOpenDetails('permissions', period)}
              />
              <InsightKpi
                label="Attendance Exceptions"
                value={summary?.withoutPermissionEmployees ?? 0}
                hint="Not punched · no approved Leave/WFH"
                icon={AlertTriangle}
                tone="bg-rose-500/15 text-rose-700 dark:text-rose-300"
                onClick={() => onOpenDetails('not-punched-no-leave-wfh', period)}
              />
              <InsightKpi
                label="Break Exceeded"
                value={summary?.breakExceededEmployees ?? 0}
                hint={
                  breakEstimated
                    ? 'Estimated from session gaps'
                    : `${summary?.breakExcessMinutes ?? 0} excess mins`
                }
                icon={Coffee}
                tone="bg-amber-500/15 text-amber-700 dark:text-amber-300"
                onClick={() => onOpenDetails('breaks', period)}
              />
              <InsightKpi
                label="Employees Tracked"
                value={tracked}
                hint="In selected attendance period"
                icon={Users}
                tone="bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                onClick={() => onOpenDetails('employee', period)}
              />
            </div>

            <div className="grid min-w-0 items-stretch gap-4 xl:grid-cols-2">
              <div className="rounded-xl border border-border/60 bg-card/60 p-3 sm:p-4">
                <div className="mb-2">
                  <h3 className="text-sm font-semibold">Attendance Activity Trend</h3>
                  <p className="text-xs text-muted-foreground">
                    Daily Present %, WFH %, and Break Exceeded % of employees tracked
                    {breakEstimated ? ' · break line uses session-gap estimates' : ''}
                  </p>
                </div>
                {trendRows.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    No attendance activity in this period.
                  </p>
                ) : (
                  <AreaChart
                    data={trendRows}
                    xKey="day"
                    height={300}
                    yDomain={[0, trendYMax]}
                    yTickSuffix="%"
                    onPointClick={(row, seriesKey) => openTrendPoint(row, seriesKey)}
                    series={[
                      {
                        key: 'presentPercent',
                        label: 'Present %',
                        color: 'var(--chart-4)',
                      },
                      {
                        key: 'wfhPercent',
                        label: 'WFH %',
                        color: 'var(--chart-5)',
                      },
                      {
                        key: 'breakExceededPercent',
                        label: breakEstimated ? 'Break exceeded % (est.)' : 'Break exceeded %',
                        color: 'var(--warning)',
                      },
                    ]}
                  />
                )}
              </div>

              <div className="rounded-xl border border-border/60 bg-card/60 p-3 sm:p-4">
                <div className="mb-2">
                  <h3 className="text-sm font-semibold">Leave &amp; WFH Distribution</h3>
                  <p className="text-xs text-muted-foreground">
                    Distinct employees with approved leave or WFH in period
                  </p>
                </div>
                <PieBreakdown
                  data={leaveWfhSlices}
                  showZeros
                  layout="stack"
                  emptyTitle="No approved leave or WFH in this period"
                  centerLabel={{
                    value: String(leaveWfhTotal),
                    caption: 'Employees',
                  }}
                  onSliceClick={(slice) =>
                    onOpenDetails(slice.key === 'wfh' ? 'wfh' : 'leave', period)
                  }
                />
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
