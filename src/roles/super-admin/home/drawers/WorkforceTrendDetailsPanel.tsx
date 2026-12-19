import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Download,
  TrendingUp,
  UserMinus,
  UserPlus,
  Users,
  UsersRound,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  Dot,
  LabelList,
  AreaChart as RechartsAreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { APP_CONFIG } from '@/config/app.config';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  dashboardApi,
  dashboardKeys,
  type WorkforceTrendMonth,
  type WorkforceTrendQuery,
} from '@/services/hrms/dashboard';
import { employeesApi, employeeKeys } from '@/services/hrms/employees';
import { exportCsv } from '@/utils/export/exportCsv';
import { cn } from '@/utils/cn';

import { AttendanceInsightsPanel } from './AttendanceInsightsPanel';
import { DrawerEmpty, DrawerScroll } from './DrawerList';
import { DrawerShell } from './DrawerShell';

type PrimaryTab = 'workforce' | 'attendance';

function defaultAttendanceRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 29);
  const toIso = (value: Date) => value.toISOString().slice(0, 10);
  return { start: toIso(start), end: toIso(end) };
}

type PeriodPreset = '6' | '12' | 'custom';

const ALL = '__all__';

function formatSigned(value: number) {
  if (value > 0) return `+${value}`;
  if (value < 0) return `−${Math.abs(value)}`;
  return '0';
}

function formatPercent(value: number) {
  const text = `${Math.abs(value).toFixed(value % 1 === 0 ? 0 : 1)}%`;
  if (value > 0) return `+${text}`;
  if (value < 0) return `−${text}`;
  return '0%';
}

function formatDateLabel(iso: string | undefined) {
  if (!iso) return '—';
  const date = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function monthFocusKey(label: string) {
  return label.trim().toLowerCase();
}

function formatMonthYear(iso: string | undefined) {
  if (!iso) return '';
  const date = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 7);
  return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

function periodTriggerLabel(period: PeriodPreset, start?: string, end?: string) {
  const range =
    start && end ? ` (${formatMonthYear(start)} – ${formatMonthYear(end)})` : '';
  if (period === '12') return `Last 12 Months${range}`;
  if (period === 'custom') return `Custom Date Range${range}`;
  return `Last 6 Months${range}`;
}

function TrendSkeleton() {
  return (
    <div className="space-y-5" aria-busy aria-label="Loading workforce trend">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-[88px] rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(16rem,0.9fr)]">
        <Skeleton className="h-[340px] rounded-xl" />
        <Skeleton className="h-[340px] rounded-xl" />
      </div>
      <Skeleton className="h-[280px] rounded-xl" />
    </div>
  );
}

type KpiTone = 'blue' | 'green' | 'red' | 'violet' | 'emerald';

/** Chart series switched by clicking Joined / Exited / Closing / Net KPI cards. */
type ChartMetric = 'closing' | 'joined' | 'exited' | 'net';

const CHART_METRICS: Record<
  ChartMetric,
  {
    title: string;
    subtitle: string;
    dataKey: keyof WorkforceTrendMonth;
    stroke: string;
    fillId: string;
    tooltip: string;
    activeLabel: string;
    selectedBorder: string;
    selectedRing: string;
    tableColumn: 'joined' | 'exited' | 'closing' | 'net';
  }
> = {
  closing: {
    title: 'Headcount Trend (Closing)',
    subtitle: 'Closing headcount by month for the selected filters',
    dataKey: 'closingHeadcount',
    stroke: '#7c3aed',
    fillId: 'workforceClosingFill',
    tooltip: 'Closing headcount',
    activeLabel: 'fill-violet-700',
    selectedBorder: 'border-violet-500',
    selectedRing: 'ring-violet-500/25',
    tableColumn: 'closing',
  },
  joined: {
    title: 'Joining Trend (Monthly)',
    subtitle: 'Employees who joined each month for the selected filters',
    dataKey: 'joined',
    stroke: '#059669',
    fillId: 'workforceJoinedFill',
    tooltip: 'Joined',
    activeLabel: 'fill-emerald-700',
    selectedBorder: 'border-emerald-500',
    selectedRing: 'ring-emerald-500/25',
    tableColumn: 'joined',
  },
  exited: {
    title: 'Exit Trend (Monthly)',
    subtitle: 'Employees who exited each month for the selected filters',
    dataKey: 'exited',
    stroke: '#e11d48',
    fillId: 'workforceExitedFill',
    tooltip: 'Exited',
    activeLabel: 'fill-rose-700',
    selectedBorder: 'border-rose-500',
    selectedRing: 'ring-rose-500/25',
    tableColumn: 'exited',
  },
  net: {
    title: 'Net Change Trend (Monthly)',
    subtitle: 'Joined minus exited by month for the selected filters',
    dataKey: 'netChange',
    stroke: '#0d9488',
    fillId: 'workforceNetFill',
    tooltip: 'Net change',
    activeLabel: 'fill-teal-700',
    selectedBorder: 'border-teal-500',
    selectedRing: 'ring-teal-500/25',
    tableColumn: 'net',
  },
};

function KpiCard({
  label,
  value,
  footnote,
  icon: Icon,
  tone,
  valueClassName,
  selected,
  onSelect,
  selectable = false,
  metric,
}: {
  label: string;
  value: string;
  footnote?: string;
  icon: typeof Users;
  tone: KpiTone;
  valueClassName?: string;
  selected?: boolean;
  onSelect?: () => void;
  selectable?: boolean;
  metric?: ChartMetric;
}) {
  const tones: Record<KpiTone, string> = {
    blue: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
    green: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    red: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
    violet: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
    emerald: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  };
  const chartStyle = metric ? CHART_METRICS[metric] : null;
  const selectedStyles =
    selected && selectable && chartStyle
      ? cn('border-2 ring-2', chartStyle.selectedBorder, chartStyle.selectedRing)
      : 'border';

  const content = (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0 text-left">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className={cn('mt-1 text-2xl font-semibold tabular-nums tracking-tight', valueClassName)}>
          {value}
        </p>
        {footnote ? <p className="mt-1 text-[11px] text-muted-foreground">{footnote}</p> : null}
        {selectable ? (
          <p className="mt-1 text-[10px] text-muted-foreground/80">
            {selected ? 'Showing in chart' : 'Click to view in chart'}
          </p>
        ) : null}
      </div>
      <span className={cn('rounded-lg p-2', tones[tone])}>
        <Icon className="size-4" aria-hidden />
      </span>
    </div>
  );

  if (selectable && onSelect) {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          'rounded-xl bg-card/80 p-3 text-left shadow-sm transition-all hover:bg-card',
          selectedStyles,
        )}
      >
        {content}
      </button>
    );
  }

  return <div className={cn('rounded-xl border bg-card/80 p-3 shadow-sm', selectedStyles)}>{content}</div>;
}

function MetricTrendChart({
  rows,
  metric,
  selectedMonth,
  onSelect,
}: {
  rows: WorkforceTrendMonth[];
  metric: ChartMetric;
  selectedMonth?: string;
  onSelect: (month: WorkforceTrendMonth) => void;
}) {
  const config = CHART_METRICS[metric];
  const lastKey = rows.at(-1)?.label ?? '';
  const formatPoint = (value: number) =>
    metric === 'joined' || metric === 'net'
      ? formatSigned(value)
      : metric === 'exited'
        ? formatSigned(-value)
        : String(value);

  return (
    <div className="h-[280px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsAreaChart data={rows} margin={{ top: 24, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="workforceClosingFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.04} />
            </linearGradient>
            <linearGradient id="workforceJoinedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity={0.32} />
              <stop offset="100%" stopColor="#059669" stopOpacity={0.04} />
            </linearGradient>
            <linearGradient id="workforceExitedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e11d48" stopOpacity={0.32} />
              <stop offset="100%" stopColor="#e11d48" stopOpacity={0.04} />
            </linearGradient>
            <linearGradient id="workforceNetFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d9488" stopOpacity={0.32} />
              <stop offset="100%" stopColor="#0d9488" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-border" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            minTickGap={8}
            tick={{ fontSize: 11 }}
          />
          <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: '1px solid hsl(var(--border))',
              background: 'hsl(var(--card))',
            }}
            formatter={(value) => {
              const numeric = typeof value === 'number' ? value : Number(value ?? 0);
              return [formatPoint(Number.isFinite(numeric) ? numeric : 0), config.tooltip];
            }}
          />
          <Area
            type="monotone"
            dataKey={config.dataKey}
            stroke={config.stroke}
            strokeWidth={2.5}
            fill={`url(#${config.fillId})`}
            activeDot={{ r: 6 }}
            dot={(props) => {
              const { cx, cy, payload, index } = props as {
                cx?: number;
                cy?: number;
                payload?: WorkforceTrendMonth;
                index?: number;
              };
              const row = payload;
              if (!row || cx == null || cy == null) return null;
              const active =
                (selectedMonth && monthFocusKey(row.label) === monthFocusKey(selectedMonth)) ||
                (!selectedMonth && row.label === lastKey);
              return (
                <Dot
                  key={`dot-${metric}-${index ?? row.month}`}
                  cx={cx}
                  cy={cy}
                  r={active ? 6 : 4}
                  stroke={config.stroke}
                  strokeWidth={2}
                  fill={active ? config.stroke : '#fff'}
                  className="cursor-pointer"
                  onClick={() => onSelect(row)}
                />
              );
            }}
          >
            <LabelList
              dataKey={config.dataKey}
              position="top"
              className="fill-foreground text-[11px] font-medium"
              content={(props) => {
                const { x, y, value, index } = props;
                if (typeof x !== 'number' || typeof y !== 'number') return null;
                const row = rows[Number(index)];
                const active =
                  row &&
                  ((selectedMonth && monthFocusKey(row.label) === monthFocusKey(selectedMonth)) ||
                    (!selectedMonth && row.label === lastKey));
                const numeric = typeof value === 'number' ? value : Number(value ?? 0);
                return (
                  <text
                    x={x}
                    y={y - 8}
                    textAnchor="middle"
                    className={cn(
                      'text-[11px] font-medium',
                      active ? `${config.activeLabel} font-semibold` : 'fill-foreground',
                    )}
                  >
                    {formatPoint(Number.isFinite(numeric) ? numeric : 0)}
                  </text>
                );
              }}
            />
          </Area>
        </RechartsAreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Wide right drawer: monthly workforce details for the dashboard Workforce Trend card. */
export function WorkforceTrendDetailsPanel({
  organizationId,
  focus,
  onClose,
}: {
  organizationId?: string;
  focus?: string;
  onClose: () => void;
}) {
  const [period, setPeriod] = useState<PeriodPreset>('6');
  const [departmentId, setDepartmentId] = useState(ALL);
  const [locationId, setLocationId] = useState(ALL);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(focus?.trim() ?? '');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('closing');
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('workforce');
  const attendanceDefaults = useMemo(() => defaultAttendanceRange(), []);
  const [attendanceStart, setAttendanceStart] = useState(attendanceDefaults.start);
  const [attendanceEnd, setAttendanceEnd] = useState(attendanceDefaults.end);
  const chartConfig = CHART_METRICS[chartMetric];
  const attendanceValid = Boolean(attendanceStart && attendanceEnd && attendanceStart <= attendanceEnd);

  const lookups = useQuery({
    queryKey: employeeKeys.lookups,
    queryFn: () => employeesApi.lookups(),
    staleTime: APP_CONFIG.query.staleTime.reference,
  });

  const query: WorkforceTrendQuery = useMemo(() => {
    const base: WorkforceTrendQuery = {
      organizationId,
      departmentId: departmentId === ALL ? undefined : departmentId,
      locationId: locationId === ALL ? undefined : locationId,
    };
    if (period === 'custom' && customStart && customEnd) {
      return { ...base, startDate: customStart, endDate: customEnd };
    }
    return { ...base, months: period === '12' ? 12 : 6 };
  }, [organizationId, departmentId, locationId, period, customStart, customEnd]);

  const customValid =
    period !== 'custom' ||
    (Boolean(customStart) && Boolean(customEnd) && customStart <= customEnd);

  const trendQuery = useQuery({
    queryKey: dashboardKeys.workforceTrend(query),
    queryFn: () => dashboardApi.workforceTrend(query),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
    enabled: customValid,
  });

  const details = trendQuery.data;
  const months = details?.monthlyData ?? [];
  const summary = details?.summary;
  const insights = details?.insights;
  const periodMeta = details?.period;

  const departments = lookups.data?.departments ?? [];
  const locations = lookups.data?.locations ?? [];

  const exportRows = () => {
    if (!details) return;
    const body = [
      ...months.map((row) => ({
        month: row.label,
        opening: row.openingHeadcount,
        joined: row.joined,
        exited: row.exited,
        closing: row.closingHeadcount,
        net: row.netChange,
        pct: row.percentageChange,
      })),
      {
        month: `Total (${formatDateLabel(periodMeta?.startDate)} – ${formatDateLabel(periodMeta?.endDate)})`,
        opening: '',
        joined: summary?.totalJoined ?? 0,
        exited: summary?.totalExited ?? 0,
        closing: summary?.closingHeadcount ?? 0,
        net: summary?.netChange ?? 0,
        pct: summary?.percentageChange ?? 0,
      },
    ];
    exportCsv(
      `workforce-trend-${periodMeta?.startDate ?? 'period'}-${periodMeta?.endDate ?? 'end'}.csv`,
      body,
      [
        { header: 'Month', value: (row) => row.month },
        { header: 'Opening Headcount', value: (row) => row.opening },
        { header: 'Joined', value: (row) => row.joined },
        { header: 'Exited', value: (row) => row.exited },
        { header: 'Closing Headcount', value: (row) => row.closing },
        { header: 'Net Change', value: (row) => row.net },
        { header: 'Change %', value: (row) => row.pct },
        {
          header: 'Period',
          value: () => `${periodMeta?.startDate ?? ''} to ${periodMeta?.endDate ?? ''}`,
        },
        {
          header: 'Department',
          value: () =>
            departmentId === ALL
              ? 'All Departments'
              : (departments.find((row) => row.id === departmentId)?.name ?? departmentId),
        },
        {
          header: 'Location',
          value: () =>
            locationId === ALL
              ? 'All Locations'
              : (locations.find((row) => row.id === locationId)?.name ?? locationId),
        },
      ],
    );
  };

  const netPositive = (summary?.netChange ?? 0) >= 0;

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Workforce Trend – Details"
      description="Workforce movement and last 30 days attendance insights."
    >
      <DrawerScroll className="space-y-5 bg-background/40 px-4 py-4 sm:px-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div className="space-y-1.5">
            <Label>Period</Label>
            <Select
              value={period}
              onValueChange={(value) => setPeriod(value as PeriodPreset)}
            >
              <SelectTrigger>
                <SelectValue>
                  {periodTriggerLabel(period, periodMeta?.startDate, periodMeta?.endDate)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="6">Last 6 Months</SelectItem>
                <SelectItem value="12">Last 12 Months</SelectItem>
                <SelectItem value="custom">Custom Date Range</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Department</Label>
            <Select value={departmentId} onValueChange={setDepartmentId}>
              <SelectTrigger>
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Departments</SelectItem>
                {departments.map((row) => (
                  <SelectItem key={row.id} value={row.id}>
                    {row.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Location</Label>
            <Select value={locationId} onValueChange={setLocationId}>
              <SelectTrigger>
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Locations</SelectItem>
                {locations.map((row) => (
                  <SelectItem key={row.id} value={row.id}>
                    {row.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0 space-y-1.5 sm:col-span-2 xl:col-span-2">
            <Label>Attendance Period</Label>
            <div className="flex flex-col gap-2 min-[24rem]:flex-row">
              <Input
                type="date"
                className="min-w-0 flex-1"
                value={attendanceStart}
                onChange={(event) => setAttendanceStart(event.target.value)}
                aria-label="Attendance period start"
              />
              <Input
                type="date"
                className="min-w-0 flex-1"
                value={attendanceEnd}
                onChange={(event) => setAttendanceEnd(event.target.value)}
                aria-label="Attendance period end"
              />
            </div>
            {!attendanceValid ? (
              <p className="text-xs text-destructive">Attendance from date must be on or before to date.</p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPrimaryTab('workforce')}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
              primaryTab === 'workforce'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted/70 text-muted-foreground hover:bg-muted',
            )}
          >
            Workforce Trend
          </button>
          <button
            type="button"
            onClick={() => setPrimaryTab('attendance')}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
              primaryTab === 'attendance'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted/70 text-muted-foreground hover:bg-muted',
            )}
          >
            {`Attendance Insights (${attendanceStart} → ${attendanceEnd})`}
          </button>
        </div>

        {primaryTab === 'attendance' ? (
          attendanceValid ? (
            <AttendanceInsightsPanel
              organizationId={organizationId}
              departmentId={departmentId === ALL ? undefined : departmentId}
              locationId={locationId === ALL ? undefined : locationId}
              attendanceStart={attendanceStart}
              attendanceEnd={attendanceEnd}
            />
          ) : (
            <DrawerEmpty
              title="Choose attendance dates"
              hint="Select a valid From/To attendance period above to load insights."
            />
          )
        ) : null}

        {primaryTab === 'workforce' && period === 'custom' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="wf-start">From</Label>
              <Input
                id="wf-start"
                type="date"
                value={customStart}
                onChange={(event) => setCustomStart(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wf-end">To</Label>
              <Input
                id="wf-end"
                type="date"
                value={customEnd}
                onChange={(event) => setCustomEnd(event.target.value)}
              />
            </div>
            {!customValid ? (
              <p className="text-sm text-destructive sm:col-span-2">
                Choose a valid custom date range (from ≤ to).
              </p>
            ) : null}
          </div>
        ) : null}

        {primaryTab === 'workforce' && (trendQuery.isLoading || (period === 'custom' && !customValid)) ? (
          period === 'custom' && !customValid ? (
            <DrawerEmpty
              title="Choose a date range"
              hint="Select From and To dates to load monthly workforce details."
            />
          ) : (
            <TrendSkeleton />
          )
        ) : null}
        {primaryTab === 'workforce' && trendQuery.isError ? (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
            <p>{getErrorMessage(trendQuery.error)}</p>
            <Button type="button" size="sm" className="mt-2" onClick={() => void trendQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : null}

        {primaryTab === 'workforce' && !trendQuery.isLoading && !trendQuery.isError && customValid && details && months.length === 0 ? (
          <DrawerEmpty
            title="No workforce movement"
            hint="No employees match the selected period and filters."
          />
        ) : null}

        {primaryTab === 'workforce' && !trendQuery.isLoading && !trendQuery.isError && details && months.length > 0 ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <KpiCard
                label="Starting Headcount"
                value={String(summary?.startingHeadcount ?? 0)}
                footnote={`As of ${formatDateLabel(periodMeta?.startDate)}`}
                icon={Users}
                tone="blue"
              />
              <KpiCard
                label="Total Joined"
                value={formatSigned(summary?.totalJoined ?? 0)}
                icon={UserPlus}
                tone="green"
                valueClassName="text-emerald-600 dark:text-emerald-400"
                selectable
                metric="joined"
                selected={chartMetric === 'joined'}
                onSelect={() => setChartMetric('joined')}
              />
              <KpiCard
                label="Total Exited"
                value={formatSigned(-(summary?.totalExited ?? 0))}
                icon={UserMinus}
                tone="red"
                valueClassName="text-rose-600 dark:text-rose-400"
                selectable
                metric="exited"
                selected={chartMetric === 'exited'}
                onSelect={() => setChartMetric('exited')}
              />
              <KpiCard
                label="Closing Headcount"
                value={String(summary?.closingHeadcount ?? 0)}
                footnote={`As of ${formatDateLabel(periodMeta?.endDate)}`}
                icon={UsersRound}
                tone="violet"
                selectable
                metric="closing"
                selected={chartMetric === 'closing'}
                onSelect={() => setChartMetric('closing')}
              />
              <button
                type="button"
                aria-pressed={chartMetric === 'net'}
                onClick={() => setChartMetric('net')}
                className={cn(
                  'rounded-xl bg-card/80 p-3 text-left shadow-sm transition-all hover:bg-card',
                  chartMetric === 'net'
                    ? cn(
                        'border-2 ring-2',
                        CHART_METRICS.net.selectedBorder,
                        CHART_METRICS.net.selectedRing,
                      )
                    : 'border',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Net Change</p>
                    <div className="mt-1 flex flex-wrap items-baseline gap-2">
                      <p
                        className={cn(
                          'text-2xl font-semibold tabular-nums tracking-tight',
                          netPositive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400',
                        )}
                      >
                        {formatSigned(summary?.netChange ?? 0)}
                      </p>
                      <span
                        className={cn(
                          'rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums',
                          netPositive
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                        )}
                      >
                        {formatPercent(summary?.percentageChange ?? 0)}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-muted-foreground/80">
                      {chartMetric === 'net' ? 'Showing in chart' : 'Click to view in chart'}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'rounded-lg p-2',
                      netPositive
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
                    )}
                  >
                    {netPositive ? (
                      <ArrowUpRight className="size-4" aria-hidden />
                    ) : (
                      <ArrowDownRight className="size-4" aria-hidden />
                    )}
                  </span>
                </div>
              </button>
            </div>

            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(16rem,0.9fr)]">
              <div className="rounded-xl border bg-card p-4 shadow-sm">
                <div className="mb-3">
                  <h3 className="text-sm font-semibold">{chartConfig.title}</h3>
                  <p className="text-xs text-muted-foreground">{chartConfig.subtitle}</p>
                </div>
                <MetricTrendChart
                  key={chartMetric}
                  rows={months}
                  metric={chartMetric}
                  selectedMonth={selectedMonth}
                  onSelect={(row) => setSelectedMonth(row.label)}
                />
              </div>

              <div className="rounded-xl border bg-card p-4 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold">Key Insights</h3>
                <ul className="space-y-3 text-sm">
                  <li className="flex gap-2">
                    <TrendingUp className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
                    <span>{insights?.growthSummary ?? '—'}</span>
                  </li>
                  <li className="flex gap-2">
                    <UserPlus className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
                    <span>
                      {insights?.highestJoiningCount
                        ? `Highest joinings: ${insights.highestJoiningMonth} (${insights.highestJoiningCount})`
                        : 'No joinings in this period.'}
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <UserMinus className="mt-0.5 size-4 shrink-0 text-rose-600" aria-hidden />
                    <span>
                      {insights?.highestExitCount
                        ? `Highest exits: ${insights.highestExitMonth} (${insights.highestExitCount})`
                        : 'No exits in this period.'}
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <CalendarDays className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span>
                      Average monthly growth:{' '}
                      {formatSigned(Number(insights?.averageMonthlyGrowth ?? 0))} employees
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
                <div>
                  <h3 className="text-sm font-semibold">Monthly Breakdown</h3>
                  <p className="text-xs text-muted-foreground">
                    Opening + Joined − Exited = Closing for each month
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={exportRows}>
                  <Download aria-hidden />
                  Export
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="sticky top-0 bg-muted/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2 font-medium">Month</th>
                      <th className="px-4 py-2 font-medium">Opening Headcount</th>
                      <th
                        className={cn(
                          'px-4 py-2 font-medium',
                          chartConfig.tableColumn === 'joined' && 'bg-emerald-500/15 text-emerald-800',
                        )}
                      >
                        Joined
                      </th>
                      <th
                        className={cn(
                          'px-4 py-2 font-medium',
                          chartConfig.tableColumn === 'exited' && 'bg-rose-500/15 text-rose-800',
                        )}
                      >
                        Exited
                      </th>
                      <th
                        className={cn(
                          'px-4 py-2 font-medium',
                          chartConfig.tableColumn === 'closing' && 'bg-violet-500/15 text-violet-800',
                        )}
                      >
                        Closing Headcount
                      </th>
                      <th
                        className={cn(
                          'px-4 py-2 font-medium',
                          chartConfig.tableColumn === 'net' && 'bg-teal-500/15 text-teal-800',
                        )}
                      >
                        Net Change
                      </th>
                      <th className="px-4 py-2 font-medium">Change %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {months.map((row) => {
                      const active =
                        selectedMonth &&
                        monthFocusKey(row.label) === monthFocusKey(selectedMonth);
                      return (
                        <tr
                          key={row.month}
                          className={cn(
                            'cursor-pointer border-t transition-colors hover:bg-muted/40',
                            active && 'bg-violet-500/10',
                          )}
                          onClick={() => setSelectedMonth(row.label)}
                        >
                          <td className="px-4 py-2.5 font-medium">{row.label}</td>
                          <td className="px-4 py-2.5 tabular-nums">{row.openingHeadcount}</td>
                          <td
                            className={cn(
                              'px-4 py-2.5 tabular-nums text-emerald-600 dark:text-emerald-400',
                              chartConfig.tableColumn === 'joined' && 'bg-emerald-500/10 font-semibold',
                            )}
                          >
                            {formatSigned(row.joined)}
                          </td>
                          <td
                            className={cn(
                              'px-4 py-2.5 tabular-nums text-rose-600 dark:text-rose-400',
                              chartConfig.tableColumn === 'exited' && 'bg-rose-500/10 font-semibold',
                            )}
                          >
                            {formatSigned(-row.exited)}
                          </td>
                          <td
                            className={cn(
                              'px-4 py-2.5 font-semibold tabular-nums',
                              chartConfig.tableColumn === 'closing' && 'bg-violet-500/10',
                            )}
                          >
                            {row.closingHeadcount}
                          </td>
                          <td
                            className={cn(
                              'px-4 py-2.5 tabular-nums',
                              row.netChange >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400',
                              chartConfig.tableColumn === 'net' && 'bg-teal-500/10 font-semibold',
                            )}
                          >
                            {formatSigned(row.netChange)}
                          </td>
                          <td
                            className={cn(
                              'px-4 py-2.5 tabular-nums',
                              row.percentageChange >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400',
                            )}
                          >
                            {formatPercent(row.percentageChange)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t bg-violet-500/10 font-semibold">
                      <td className="px-4 py-2.5">
                        Total ({formatDateLabel(periodMeta?.startDate)} –{' '}
                        {formatDateLabel(periodMeta?.endDate)})
                      </td>
                      <td className="px-4 py-2.5">—</td>
                      <td
                        className={cn(
                          'px-4 py-2.5 tabular-nums text-emerald-600 dark:text-emerald-400',
                          chartConfig.tableColumn === 'joined' && 'bg-emerald-500/10',
                        )}
                      >
                        {formatSigned(summary?.totalJoined ?? 0)}
                      </td>
                      <td
                        className={cn(
                          'px-4 py-2.5 tabular-nums text-rose-600 dark:text-rose-400',
                          chartConfig.tableColumn === 'exited' && 'bg-rose-500/10',
                        )}
                      >
                        {formatSigned(-(summary?.totalExited ?? 0))}
                      </td>
                      <td
                        className={cn(
                          'px-4 py-2.5 tabular-nums',
                          chartConfig.tableColumn === 'closing' && 'bg-violet-500/10',
                        )}
                      >
                        {summary?.closingHeadcount ?? 0}
                      </td>
                      <td
                        className={cn(
                          'px-4 py-2.5 tabular-nums',
                          netPositive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400',
                          chartConfig.tableColumn === 'net' && 'bg-teal-500/10',
                        )}
                      >
                        {formatSigned(summary?.netChange ?? 0)}
                      </td>
                      <td
                        className={cn(
                          'px-4 py-2.5 tabular-nums',
                          netPositive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400',
                        )}
                      >
                        {formatPercent(summary?.percentageChange ?? 0)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </>
        ) : null}
      </DrawerScroll>
    </DrawerShell>
  );
}
