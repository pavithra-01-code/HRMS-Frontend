import { useMutation, useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AppWindow,
  Download,
  Globe2,
  Monitor,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { AreaChart } from '@/components/charts/AreaChart';
import type { ChartSeries } from '@/components/charts/chartConfig';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { PageHeader } from '@/components/common/PageHeader';
import { SectionCard } from '@/components/common/SectionCard';
import { toneStyle, type AccentTone } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { getErrorMessage, normalizeApiError } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

import {
  downloadEmsBridgeReport,
  getEmsBridgeAnalytics,
  getEmsBridgeEmployees,
  type EmsBridgeAnalyticsActivityRow,
  type EmsBridgeAnalyticsDepartmentProductivity,
  type EmsBridgeAnalyticsEmployeeProductivity,
  type EmsBridgeAnalyticsTab,
  type EmsBridgeFleetDevice,
  type EmsBridgeUsageApplicationRow,
  type EmsBridgeUsageWebsiteRow,
} from '../api/emsBridge.api';
import { emsTodayIso, formatDurationSeconds } from '../emsDate';

const TREND_SERIES: ChartSeries[] = [
  { key: 'productivePct', label: 'Productive %' },
  { key: 'neutralPct', label: 'Neutral %' },
  { key: 'nonProductivePct', label: 'Non-productive %' },
];

const APP_TREND_SERIES: ChartSeries[] = [{ key: 'totalSeconds', label: 'Usage (sec)' }];

const TABS: { id: EmsBridgeAnalyticsTab; label: string; icon: LucideIcon; exportName?: string }[] = [
  { id: 'productivity', label: 'Productivity Report', icon: Sparkles, exportName: 'apps' },
  { id: 'apps', label: 'Application Usage', icon: AppWindow, exportName: 'apps' },
  { id: 'websites', label: 'Website Usage', icon: Globe2, exportName: 'urls' },
  { id: 'activity', label: 'Attendance / Activity', icon: Activity, exportName: 'attendance' },
  { id: 'devices', label: 'Device Report', icon: Monitor },
];

const empColumn = createColumnHelper<EmsBridgeAnalyticsEmployeeProductivity>();
const deptColumn = createColumnHelper<EmsBridgeAnalyticsDepartmentProductivity>();
const appColumn = createColumnHelper<EmsBridgeUsageApplicationRow>();
const webColumn = createColumnHelper<EmsBridgeUsageWebsiteRow>();
const activityColumn = createColumnHelper<EmsBridgeAnalyticsActivityRow>();
const deviceColumn = createColumnHelper<EmsBridgeFleetDevice>();

function KpiSkeleton() {
  return <div className="h-[6.25rem] animate-pulse rounded-xl border border-border/60 bg-muted/40" />;
}

function ReportKpi({
  label,
  value,
  note,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  note?: string;
  icon: LucideIcon;
  tone: AccentTone;
}) {
  const style = toneStyle(tone);
  return (
    <div className="rounded-xl border border-border/70 bg-card px-4 py-3 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
          {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
        </div>
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', style.soft)} aria-hidden>
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
      </div>
    </div>
  );
}

function productivityBadge(label?: string | null) {
  const value = (label ?? '').toLowerCase();
  const tone =
    value.includes('product') && !value.includes('attention')
      ? 'success'
      : value.includes('neutral')
        ? 'info'
        : value.includes('attention') || value.includes('non')
          ? 'warning'
          : 'neutral';
  return (
    <Badge
      variant="secondary"
      className={cn(
        'rounded-full px-2.5 font-medium',
        tone === 'success' && 'bg-emerald-500/15 text-emerald-700',
        tone === 'info' && 'bg-sky-500/15 text-sky-700',
        tone === 'warning' && 'bg-amber-500/15 text-amber-700',
      )}
    >
      {label ?? '—'}
    </Badge>
  );
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>) {
  const escape = (value: string | number | null | undefined) => {
    const text = value == null ? '' : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };
  const body = [headers.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))].join('\n');
  const blob = new Blob([body], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function EmsReportsPage() {
  usePageTitle('Reports & Analytics');
  const today = emsTodayIso();
  const [tab, setTab] = useState<EmsBridgeAnalyticsTab>('productivity');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [draftStart, setDraftStart] = useState(today);
  const [draftEnd, setDraftEnd] = useState(today);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [device, setDevice] = useState('');
  const [applied, setApplied] = useState({
    startDate: today,
    endDate: today,
    search: '',
    department: '',
    employeeId: '',
    device: '',
  });

  const employees = useQuery({
    queryKey: ['ems-bridge', 'employees', applied.endDate, applied.department],
    queryFn: () =>
      getEmsBridgeEmployees({
        date: applied.endDate,
        department: applied.department || undefined,
      }),
    retry: (count, error) => normalizeApiError(error).status !== 503 && count < 1,
  });

  const people = useMemo(
    () =>
      (employees.data ?? []).filter(
        (row) => row.publicId && row.publicId !== '00000000-0000-0000-0000-000000000000',
      ),
    [employees.data],
  );

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const row of people) {
      if (row.department?.trim()) set.add(row.department.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [people]);

  const analytics = useQuery({
    queryKey: ['ems-bridge', 'analytics', tab, applied],
    queryFn: () =>
      getEmsBridgeAnalytics({
        tab,
        startDate: applied.startDate,
        endDate: applied.endDate,
        department: applied.department || undefined,
        employeePublicId: applied.employeeId || undefined,
        device: applied.device || undefined,
        search: applied.search || undefined,
      }),
    retry: (count, error) => normalizeApiError(error).status !== 503 && count < 1,
  });

  const devices = useMemo(() => {
    const set = new Set<string>();
    for (const row of analytics.data?.devices ?? []) {
      if (row.machineName?.trim()) set.add(row.machineName.trim());
    }
    for (const row of analytics.data?.employeeProductivity ?? []) {
      if (row.deviceName?.trim()) set.add(row.deviceName.trim());
    }
    for (const row of analytics.data?.applications ?? []) {
      if (row.deviceName?.trim()) set.add(row.deviceName.trim());
    }
    for (const row of analytics.data?.websites ?? []) {
      if (row.deviceName?.trim()) set.add(row.deviceName.trim());
    }
    for (const row of analytics.data?.activity ?? []) {
      if (row.deviceName?.trim()) set.add(row.deviceName.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [analytics.data]);

  const generate = () => {
    setApplied({
      startDate: draftStart,
      endDate: draftEnd,
      search,
      department,
      employeeId,
      device,
    });
    setStartDate(draftStart);
    setEndDate(draftEnd);
  };

  const resetFilters = () => {
    setDraftStart(today);
    setDraftEnd(today);
    setSearch('');
    setDepartment('');
    setEmployeeId('');
    setDevice('');
    setApplied({
      startDate: today,
      endDate: today,
      search: '',
      department: '',
      employeeId: '',
      device: '',
    });
    setStartDate(today);
    setEndDate(today);
  };

  const excelExport = useMutation({
    mutationFn: async () => {
      const meta = TABS.find((item) => item.id === tab);
      if (!meta?.exportName) throw new Error('Excel export is not available for this tab.');
      const selected = people.find((row) => row.publicId === applied.employeeId);
      await downloadEmsBridgeReport(meta.exportName, {
        startDate: applied.startDate,
        endDate: applied.endDate,
        department: applied.department || undefined,
        employeeId: selected?.emsEmployeeId || undefined,
      });
    },
    onSuccess: () => toast.success('Excel export downloaded'),
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const exportCsv = () => {
    const stamp = `${applied.startDate}_to_${applied.endDate}`;
    if (tab === 'productivity') {
      downloadCsv(
        `ems-productivity-${stamp}.csv`,
        ['EmpCode', 'Employee', 'Department', 'Device', 'Productive', 'Neutral', 'NonProductive', 'Total', 'ProductivityPct'],
        (analytics.data?.employeeProductivity ?? []).map((row) => [
          row.empCode,
          row.fullName,
          row.department,
          row.deviceName,
          row.productiveSeconds,
          row.neutralSeconds,
          row.nonProductiveSeconds,
          row.totalSeconds,
          row.productivityPct,
        ]),
      );
      toast.success('CSV exported');
      return;
    }
    if (tab === 'apps') {
      downloadCsv(
        `ems-apps-${stamp}.csv`,
        ['Application', 'EmpCode', 'Employee', 'Department', 'Device', 'Seconds', 'Category'],
        (analytics.data?.applications ?? []).map((row) => [
          row.application,
          row.empCode,
          row.fullName,
          row.department,
          row.deviceName,
          row.totalSeconds,
          row.category,
        ]),
      );
      toast.success('CSV exported');
      return;
    }
    if (tab === 'websites') {
      downloadCsv(
        `ems-websites-${stamp}.csv`,
        ['Domain', 'EmpCode', 'Employee', 'Department', 'Device', 'Seconds', 'Visits', 'Category'],
        (analytics.data?.websites ?? []).map((row) => [
          row.domain,
          row.empCode,
          row.fullName,
          row.department,
          row.deviceName,
          row.totalSeconds,
          row.visitCount,
          row.category,
        ]),
      );
      toast.success('CSV exported');
      return;
    }
    if (tab === 'activity') {
      downloadCsv(
        `ems-activity-${stamp}.csv`,
        ['Date', 'EmpCode', 'Employee', 'Department', 'Device', 'ActiveSeconds', 'IdleSeconds', 'FirstActivity', 'LastActivity'],
        (analytics.data?.activity ?? []).map((row) => [
          row.activityDate,
          row.empCode,
          row.fullName,
          row.department,
          row.deviceName,
          row.activeSeconds,
          row.idleSeconds,
          row.firstActivity,
          row.lastActivity,
        ]),
      );
      toast.success('CSV exported');
      return;
    }
    downloadCsv(
      `ems-devices-${stamp}.csv`,
      ['Device', 'Employee', 'EmpCode', 'OS', 'Agent', 'Online', 'Authorized', 'LastHeartbeat'],
      (analytics.data?.devices ?? []).map((row) => [
        row.machineName,
        row.fullName,
        row.empCode,
        row.osVersion,
        row.agentVersion,
        row.online ? 'Yes' : 'No',
        row.isAuthorized ? 'Yes' : 'No',
        row.lastHeartbeatUtc,
      ]),
    );
    toast.success('CSV exported');
  };

  const distribution = useMemo(
    () =>
      (analytics.data?.productivityDistribution ?? []).map((row) => ({
        key: row.key,
        label: row.label,
        value: row.totalSeconds,
        color:
          row.key === 'productive'
            ? 'var(--success)'
            : row.key === 'neutral'
              ? 'var(--info)'
              : 'var(--destructive)',
      })),
    [analytics.data?.productivityDistribution],
  );

  const trendRows = useMemo(
    () =>
      (analytics.data?.productivityTrend ?? []).map((row) => ({
        date: row.date,
        productivePct: row.productivePct,
        neutralPct: row.neutralPct,
        nonProductivePct: row.nonProductivePct,
      })),
    [analytics.data?.productivityTrend],
  );

  const appTrendRows = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of analytics.data?.applications ?? []) {
      // No per-day field on aggregated usage rows; use application totals for bar-like trend via area of top apps.
      map.set(row.application, (map.get(row.application) ?? 0) + row.totalSeconds);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([application, totalSeconds]) => ({ application, totalSeconds }));
  }, [analytics.data?.applications]);

  const webTrendRows = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of analytics.data?.websites ?? []) {
      map.set(row.domain, (map.get(row.domain) ?? 0) + row.totalSeconds);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([domain, totalSeconds]) => ({ domain, totalSeconds }));
  }, [analytics.data?.websites]);

  const kpis = analytics.data?.productivityKpis;
  const deviceSummary = analytics.data?.deviceSummary;

  const empColumns = useMemo(
    () => [
      empColumn.display({
        id: 'index',
        header: '#',
        cell: (ctx) => <span className="text-muted-foreground">{ctx.row.index + 1}</span>,
        enableSorting: false,
      }),
      empColumn.display({
        id: 'employee',
        header: 'Employee',
        cell: (ctx) => (
          <div>
            <p className="font-medium">{ctx.row.original.fullName ?? '—'}</p>
            <p className="text-xs text-muted-foreground">{ctx.row.original.empCode ?? '—'}</p>
          </div>
        ),
      }),
      empColumn.accessor('department', { header: 'Department', cell: (ctx) => ctx.getValue() ?? '—' }),
      empColumn.accessor('deviceName', { header: 'Device', cell: (ctx) => ctx.getValue() ?? '—' }),
      empColumn.accessor('productiveSeconds', {
        header: 'Productive Time',
        cell: (ctx) => (
          <span>
            {formatDurationSeconds(ctx.getValue())}
            <span className="ml-1 text-xs text-muted-foreground">
              ({ctx.row.original.totalSeconds > 0
                ? Math.round((ctx.getValue() * 100) / ctx.row.original.totalSeconds)
                : 0}
              %)
            </span>
          </span>
        ),
      }),
      empColumn.accessor('neutralSeconds', {
        header: 'Neutral Time',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      empColumn.accessor('nonProductiveSeconds', {
        header: 'Non-Productive',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      empColumn.accessor('productivityLabel', {
        header: 'Productivity',
        cell: (ctx) => productivityBadge(ctx.getValue()),
      }),
      empColumn.accessor('totalSeconds', {
        header: 'Total Time',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
    ],
    [],
  );

  const deptColumns = useMemo(
    () => [
      deptColumn.accessor('department', { header: 'Department' }),
      deptColumn.accessor('employeeCount', { header: 'Employees' }),
      deptColumn.accessor('productiveSeconds', {
        header: 'Productive',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      deptColumn.accessor('neutralSeconds', {
        header: 'Neutral',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      deptColumn.accessor('nonProductiveSeconds', {
        header: 'Non-Productive',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      deptColumn.accessor('productivityPct', {
        header: 'Productivity %',
        cell: (ctx) => `${ctx.getValue()}%`,
      }),
    ],
    [],
  );

  const appColumns = useMemo(
    () => [
      appColumn.accessor('application', { header: 'Application' }),
      appColumn.display({
        id: 'employee',
        header: 'Employee',
        cell: (ctx) => (
          <div>
            <p className="font-medium">{ctx.row.original.fullName ?? '—'}</p>
            <p className="text-xs text-muted-foreground">{ctx.row.original.empCode ?? '—'}</p>
          </div>
        ),
      }),
      appColumn.accessor('department', { header: 'Department', cell: (ctx) => ctx.getValue() ?? '—' }),
      appColumn.accessor('deviceName', { header: 'Device', cell: (ctx) => ctx.getValue() ?? '—' }),
      appColumn.accessor('totalSeconds', {
        header: 'Duration',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      appColumn.accessor('category', {
        header: 'Productivity',
        cell: (ctx) => productivityBadge(ctx.getValue()),
      }),
    ],
    [],
  );

  const webColumns = useMemo(
    () => [
      webColumn.accessor('domain', { header: 'Website' }),
      webColumn.display({
        id: 'employee',
        header: 'Employee',
        cell: (ctx) => (
          <div>
            <p className="font-medium">{ctx.row.original.fullName ?? '—'}</p>
            <p className="text-xs text-muted-foreground">{ctx.row.original.empCode ?? '—'}</p>
          </div>
        ),
      }),
      webColumn.accessor('department', { header: 'Department', cell: (ctx) => ctx.getValue() ?? '—' }),
      webColumn.accessor('deviceName', { header: 'Device', cell: (ctx) => ctx.getValue() ?? '—' }),
      webColumn.accessor('totalSeconds', {
        header: 'Duration',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      webColumn.accessor('visitCount', { header: 'Visits' }),
      webColumn.accessor('category', {
        header: 'Productivity',
        cell: (ctx) => productivityBadge(ctx.getValue()),
      }),
    ],
    [],
  );

  const activityColumns = useMemo(
    () => [
      activityColumn.accessor('activityDate', { header: 'Date', cell: (ctx) => ctx.getValue() ?? '—' }),
      activityColumn.display({
        id: 'employee',
        header: 'Employee',
        cell: (ctx) => (
          <div>
            <p className="font-medium">{ctx.row.original.fullName ?? '—'}</p>
            <p className="text-xs text-muted-foreground">{ctx.row.original.empCode ?? '—'}</p>
          </div>
        ),
      }),
      activityColumn.accessor('department', { header: 'Department', cell: (ctx) => ctx.getValue() ?? '—' }),
      activityColumn.accessor('deviceName', { header: 'Device', cell: (ctx) => ctx.getValue() ?? '—' }),
      activityColumn.accessor('activeSeconds', {
        header: 'Active Duration',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      activityColumn.accessor('idleSeconds', {
        header: 'Idle Duration',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      activityColumn.accessor('firstActivity', {
        header: 'First Activity',
        cell: (ctx) => ctx.getValue() || '—',
      }),
      activityColumn.accessor('lastActivity', {
        header: 'Last Activity',
        cell: (ctx) => ctx.getValue() || '—',
      }),
    ],
    [],
  );

  const deviceColumns = useMemo(
    () => [
      deviceColumn.accessor('machineName', { header: 'Device', cell: (ctx) => ctx.getValue() ?? '—' }),
      deviceColumn.display({
        id: 'employee',
        header: 'Employee',
        cell: (ctx) =>
          ctx.row.original.empCode
            ? `${ctx.row.original.empCode}${ctx.row.original.fullName ? ` — ${ctx.row.original.fullName}` : ''}`
            : 'Unassigned',
      }),
      deviceColumn.accessor('osVersion', { header: 'OS', cell: (ctx) => ctx.getValue() ?? '—' }),
      deviceColumn.accessor('agentVersion', { header: 'Agent', cell: (ctx) => ctx.getValue() ?? '—' }),
      deviceColumn.display({
        id: 'status',
        header: 'Status',
        cell: (ctx) => {
          if (!ctx.row.original.isAuthorized) return <Badge variant="secondary">Revoked</Badge>;
          return (
            <Badge variant="secondary" className={ctx.row.original.online ? 'bg-emerald-500/15 text-emerald-700' : ''}>
              {ctx.row.original.online ? 'Online' : 'Offline'}
            </Badge>
          );
        },
      }),
      deviceColumn.accessor('lastHeartbeatUtc', {
        header: 'Last Heartbeat',
        cell: (ctx) => (ctx.getValue() ? new Date(ctx.getValue()!).toLocaleString() : '—'),
      }),
    ],
    [],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics"
        description="Comprehensive EMS reports with productivity, application, website, activity and device insights."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={draftStart}
              onChange={(event) => setDraftStart(event.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              aria-label="Report start date"
            />
            <span className="text-sm text-muted-foreground">–</span>
            <input
              type="date"
              value={draftEnd}
              onChange={(event) => setDraftEnd(event.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              aria-label="Report end date"
            />
          </div>
        }
      />

      <Tabs value={tab} onValueChange={(value) => setTab(value as EmsBridgeAnalyticsTab)}>
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-muted/50 p-1">
          {TABS.map((item) => (
            <TabsTrigger
              key={item.id}
              value={item.id}
              className="gap-1.5 rounded-lg px-3 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <item.icon className="size-3.5" aria-hidden />
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="mt-3 rounded-xl border border-border/60 bg-card p-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[16rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search employee (name or code)..."
                className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              className="h-9 min-w-40 rounded-md border border-input bg-background px-3 text-sm"
              aria-label="Department"
            >
              <option value="">All Departments</option>
              {departments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
              className="h-9 min-w-48 rounded-md border border-input bg-background px-3 text-sm"
              aria-label="Employee"
            >
              <option value="">All Employees</option>
              {people.map((person) => (
                <option key={person.publicId} value={person.publicId}>
                  {person.empCode ? `${person.empCode} — ${person.fullName ?? ''}` : person.fullName}
                </option>
              ))}
            </select>
            <select
              value={device}
              onChange={(event) => setDevice(event.target.value)}
              className="h-9 min-w-40 rounded-md border border-input bg-background px-3 text-sm"
              aria-label="Device"
            >
              <option value="">All Devices</option>
              {devices.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <Button type="button" size="sm" onClick={generate}>
              Generate Report
            </Button>
            <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={exportCsv}>
              <Download className="size-3.5" aria-hidden />
              Export CSV
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5"
              disabled={!TABS.find((item) => item.id === tab)?.exportName || excelExport.isPending}
              onClick={() => excelExport.mutate()}
            >
              <Download className="size-3.5" aria-hidden />
              Export Excel
            </Button>
            <Button type="button" size="sm" variant="ghost" className="gap-1.5" onClick={resetFilters}>
              <RotateCcw className="size-3.5" aria-hidden />
              Reset
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5"
              disabled={analytics.isFetching}
              onClick={() => void analytics.refetch()}
            >
              <RefreshCw className={cn('size-3.5', analytics.isFetching && 'animate-spin')} aria-hidden />
              Refresh
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Showing {startDate} – {endDate}. Activity metrics are EMS tracking data, not official HRMS attendance.
          </p>
        </div>

        {analytics.isPending ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <KpiSkeleton key={index} />
            ))}
          </div>
        ) : analytics.isError ? (
          <div className="mt-4">
            <ErrorState error={normalizeApiError(analytics.error)} onRetry={() => void analytics.refetch()} />
          </div>
        ) : (
          <>
            <TabsContent value="productivity" className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <ReportKpi label="Productivity Time" value={`${kpis?.productivePct ?? 0}%`} icon={Sparkles} tone="success" />
                <ReportKpi label="Neutral Time" value={`${kpis?.neutralPct ?? 0}%`} icon={Activity} tone="info" />
                <ReportKpi
                  label="Non-Productive Time"
                  value={`${kpis?.nonProductivePct ?? 0}%`}
                  icon={Activity}
                  tone="danger"
                />
                <ReportKpi
                  label="Total Tracked Time"
                  value={formatDurationSeconds(kpis?.totalTrackedSeconds ?? 0)}
                  icon={AppWindow}
                  tone="violet"
                />
                <ReportKpi
                  label="Employees Tracked"
                  value={String(kpis?.employeesTracked ?? 0)}
                  icon={Users}
                  tone="primary"
                />
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                <SectionCard title="Productivity Distribution" description="Share of tracked application time">
                  <PieBreakdown
                    data={distribution}
                    layout="stack"
                    showZeros
                    centerLabel={{
                      value: `${kpis?.productivePct ?? 0}%`,
                      caption: 'Productive',
                    }}
                    emptyTitle="No productivity distribution for this range"
                  />
                </SectionCard>
                <SectionCard title="Productivity Trend" description="Daily productive / neutral / non-productive %">
                  {trendRows.length === 0 ? (
                    <EmptyState title="No trend data" description="Daily productivity appears when application usage exists in range." />
                  ) : (
                    <AreaChart data={trendRows} xKey="date" series={TREND_SERIES} height={240} />
                  )}
                </SectionCard>
              </div>
              <SectionCard title="Employee Productivity Summary">
                {(analytics.data?.employeeProductivity.length ?? 0) === 0 ? (
                  <EmptyState title="No employee productivity" description="No mapped application usage for the selected filters." />
                ) : (
                  <DataTable data={analytics.data?.employeeProductivity ?? []} columns={empColumns} />
                )}
              </SectionCard>
              <SectionCard title="Department-wise Summary">
                {(analytics.data?.departmentProductivity.length ?? 0) === 0 ? (
                  <EmptyState title="No department summary" description="Department rollups appear when employee usage exists." />
                ) : (
                  <DataTable data={analytics.data?.departmentProductivity ?? []} columns={deptColumns} />
                )}
              </SectionCard>
            </TabsContent>

            <TabsContent value="apps" className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <ReportKpi
                  label="Applications"
                  value={String(analytics.data?.usageSummary?.totalApplications ?? 0)}
                  icon={AppWindow}
                  tone="violet"
                />
                <ReportKpi
                  label="Total App Usage"
                  value={formatDurationSeconds(analytics.data?.usageSummary?.totalApplicationSeconds ?? 0)}
                  icon={Activity}
                  tone="info"
                />
                <ReportKpi
                  label="Productive App Usage"
                  value={formatDurationSeconds(analytics.data?.usageSummary?.productiveApplicationSeconds ?? 0)}
                  icon={Sparkles}
                  tone="success"
                />
              </div>
              <SectionCard title="Usage by Application" description="Top applications by tracked duration">
                {appTrendRows.length === 0 ? (
                  <EmptyState title="No application trend" description="No application usage in this range." />
                ) : (
                  <AreaChart data={appTrendRows} xKey="application" series={APP_TREND_SERIES} height={220} />
                )}
              </SectionCard>
              <SectionCard title="Employee Application Usage">
                {(analytics.data?.applications.length ?? 0) === 0 ? (
                  <EmptyState title="No application usage" description="No mapped application rows for these filters." />
                ) : (
                  <DataTable data={analytics.data?.applications ?? []} columns={appColumns} />
                )}
              </SectionCard>
            </TabsContent>

            <TabsContent value="websites" className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <ReportKpi
                  label="Websites"
                  value={String(analytics.data?.usageSummary?.totalWebsites ?? 0)}
                  icon={Globe2}
                  tone="danger"
                />
                <ReportKpi
                  label="Website Usage"
                  value={formatDurationSeconds(analytics.data?.usageSummary?.totalWebsiteSeconds ?? 0)}
                  icon={Activity}
                  tone="warning"
                />
                <ReportKpi
                  label="Visits"
                  value={String((analytics.data?.websites ?? []).reduce((sum, row) => sum + row.visitCount, 0))}
                  icon={Users}
                  tone="info"
                />
              </div>
              <SectionCard title="Usage by Domain">
                {webTrendRows.length === 0 ? (
                  <EmptyState title="No website trend" description="No browsing activity in this range." />
                ) : (
                  <AreaChart data={webTrendRows} xKey="domain" series={APP_TREND_SERIES} height={220} />
                )}
              </SectionCard>
              <SectionCard title="Employee Website Usage">
                {(analytics.data?.websites.length ?? 0) === 0 ? (
                  <EmptyState title="No website usage" description="No mapped website rows for these filters." />
                ) : (
                  <DataTable data={analytics.data?.websites ?? []} columns={webColumns} />
                )}
              </SectionCard>
            </TabsContent>

            <TabsContent value="activity" className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <ReportKpi
                  label="Tracked Duration"
                  value={formatDurationSeconds(kpis?.totalTrackedSeconds ?? 0)}
                  icon={Activity}
                  tone="violet"
                />
                <ReportKpi
                  label="Employees"
                  value={String(kpis?.employeesTracked ?? 0)}
                  icon={Users}
                  tone="primary"
                />
                <ReportKpi
                  label="Active Rows"
                  value={String(analytics.data?.activity.length ?? 0)}
                  icon={Monitor}
                  tone="info"
                />
              </div>
              <SectionCard
                title="Employee Activity Summary"
                description="EMS activity tracking (active/idle). Not official HRMS attendance."
              >
                {(analytics.data?.activity.length ?? 0) === 0 ? (
                  <EmptyState
                    title="No EMS activity summaries"
                    description="Attendance/activity rows appear when EMS daily activity summaries exist for the range."
                  />
                ) : (
                  <DataTable data={analytics.data?.activity ?? []} columns={activityColumns} />
                )}
              </SectionCard>
            </TabsContent>

            <TabsContent value="devices" className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <ReportKpi label="Total Devices" value={String(deviceSummary?.total ?? 0)} icon={Monitor} tone="violet" />
                <ReportKpi label="Online" value={String(deviceSummary?.online ?? 0)} icon={Monitor} tone="success" />
                <ReportKpi label="Offline" value={String(deviceSummary?.offline ?? 0)} icon={Monitor} tone="warning" />
                <ReportKpi label="Revoked" value={String(deviceSummary?.revoked ?? 0)} icon={Monitor} tone="danger" />
              </div>
              <SectionCard title="Device Inventory" description="Agent versions and last heartbeat for mapped employees">
                {(analytics.data?.devices.length ?? 0) === 0 ? (
                  <EmptyState title="No devices" description="No enrolled devices match the current filters." />
                ) : (
                  <DataTable data={analytics.data?.devices ?? []} columns={deviceColumns} />
                )}
              </SectionCard>
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}
