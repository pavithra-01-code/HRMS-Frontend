import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import type { LucideIcon } from 'lucide-react';
import {
  AppWindow,
  Clock3,
  Globe2,
  Monitor,
  RefreshCw,
  Rocket,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { PageHeader } from '@/components/common/PageHeader';
import { toneStyle, type AccentTone } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { normalizeApiError } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

import {
  getEmsBridgeUsage,
  type EmsBridgeUsageApplicationRow,
  type EmsBridgeUsageWebsiteRow,
} from '../api/emsBridge.api';
import { emsTodayIso, formatDurationSeconds } from '../emsDate';

const appColumn = createColumnHelper<EmsBridgeUsageApplicationRow>();
const webColumn = createColumnHelper<EmsBridgeUsageWebsiteRow>();

function KpiSkeleton() {
  return <div className="h-[6.5rem] animate-pulse rounded-xl border border-border/60 bg-muted/40" />;
}

function TableSkeleton() {
  return (
    <div className="space-y-3 rounded-xl border border-border/60 bg-card p-4">
      <div className="h-9 w-full max-w-3xl animate-pulse rounded-md bg-muted/50" />
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="flex gap-3 border-b border-border/40 py-3 last:border-0">
          <div className="size-8 animate-pulse rounded-md bg-muted/60" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3.5 w-1/3 animate-pulse rounded bg-muted/60" />
            <div className="h-3 w-1/4 animate-pulse rounded bg-muted/40" />
          </div>
          <div className="h-3 w-20 animate-pulse rounded bg-muted/40" />
          <div className="h-3 w-16 animate-pulse rounded bg-muted/40" />
        </div>
      ))}
    </div>
  );
}

function UsageKpiCard({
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

function productivityTone(category?: string | null): 'success' | 'info' | 'warning' | 'neutral' {
  const value = (category ?? '').toLowerCase();
  if (value.includes('product') && !value.includes('unproduct') && !value.includes('non')) return 'success';
  if (value.includes('unproduct') || value.includes('non-product') || value.includes('nonproduct')) return 'warning';
  if (value.includes('neutral')) return 'info';
  return 'neutral';
}

function ProductivityBadge({ category }: { category?: string | null }) {
  const label = category?.trim() || 'Neutral';
  const tone = productivityTone(label);
  return (
    <Badge
      variant="secondary"
      className={cn(
        'rounded-full px-2.5 font-medium capitalize',
        tone === 'success' && 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
        tone === 'info' && 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
        tone === 'warning' && 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
      )}
    >
      {label}
    </Badge>
  );
}

function AppGlyph({ name }: { name: string }) {
  const letter = name.trim().charAt(0).toUpperCase() || 'A';
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-violet/12 text-sm font-semibold text-violet">
      {letter}
    </span>
  );
}

function employeeLabel(code?: string | null, name?: string | null) {
  if (code && name) return `${code} — ${name}`;
  return name ?? code ?? '—';
}

export function EmsUsagePage() {
  usePageTitle('Application & Website Usage');
  const [tab, setTab] = useState<'applications' | 'websites'>('applications');
  const [startDate, setStartDate] = useState(emsTodayIso);
  const [endDate, setEndDate] = useState(emsTodayIso);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [productivity, setProductivity] = useState('');
  const [device, setDevice] = useState('');

  const usage = useQuery({
    queryKey: ['ems-bridge', 'usage', startDate, endDate, department, search, productivity, device],
    queryFn: () =>
      getEmsBridgeUsage({
        startDate,
        endDate,
        department: department || undefined,
        search: search || undefined,
        category: productivity || undefined,
        device: device || undefined,
      }),
    retry: (count, error) => {
      const api = normalizeApiError(error);
      if (api.status === 503) return false;
      return count < 1;
    },
  });

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const row of usage.data?.applications ?? []) {
      if (row.department?.trim()) set.add(row.department.trim());
    }
    for (const row of usage.data?.websites ?? []) {
      if (row.department?.trim()) set.add(row.department.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [usage.data]);

  const devices = useMemo(() => {
    const set = new Set<string>();
    for (const row of usage.data?.applications ?? []) {
      if (row.deviceName?.trim()) set.add(row.deviceName.trim());
    }
    for (const row of usage.data?.websites ?? []) {
      if (row.deviceName?.trim()) set.add(row.deviceName.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [usage.data]);

  const productivityOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of [...(usage.data?.applications ?? []), ...(usage.data?.websites ?? [])]) {
      if (row.category?.trim()) set.add(row.category.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [usage.data]);

  const summary = usage.data?.summary;
  const productivePct =
    summary && summary.totalApplicationSeconds > 0
      ? Math.round((summary.productiveApplicationSeconds / summary.totalApplicationSeconds) * 100)
      : 0;
  const websitePct =
    summary && summary.totalApplicationSeconds + summary.totalWebsiteSeconds > 0
      ? Math.round(
          (summary.totalWebsiteSeconds /
            (summary.totalApplicationSeconds + summary.totalWebsiteSeconds)) *
            100,
        )
      : 0;

  const appColumns = useMemo(
    () => [
      appColumn.display({
        id: 'index',
        header: '#',
        cell: (ctx) => <span className="tabular-nums text-muted-foreground">{ctx.row.index + 1}</span>,
        enableSorting: false,
      }),
      appColumn.accessor('application', {
        header: 'Application',
        cell: (ctx) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <AppGlyph name={ctx.getValue()} />
            <div className="min-w-0">
              <p className="truncate font-medium">{ctx.getValue()}</p>
              {ctx.row.original.processName ? (
                <p className="truncate text-xs text-muted-foreground">{ctx.row.original.processName}</p>
              ) : null}
            </div>
          </div>
        ),
      }),
      appColumn.display({
        id: 'employee',
        header: 'Employee',
        cell: (ctx) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{ctx.row.original.fullName ?? '—'}</p>
            <p className="truncate text-xs text-muted-foreground">{ctx.row.original.empCode ?? '—'}</p>
          </div>
        ),
      }),
      appColumn.accessor('department', {
        header: 'Department',
        cell: (ctx) => ctx.getValue() ?? '—',
      }),
      appColumn.accessor('deviceName', {
        header: 'Device',
        cell: (ctx) => ctx.getValue() ?? '—',
      }),
      appColumn.accessor('totalSeconds', {
        header: 'Total Usage',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      appColumn.accessor('firstActive', {
        header: 'First Active',
        cell: (ctx) => ctx.getValue() ?? '—',
      }),
      appColumn.accessor('lastActive', {
        header: 'Last Active',
        cell: (ctx) => ctx.getValue() ?? '—',
      }),
      appColumn.accessor('category', {
        header: 'Productivity',
        cell: (ctx) => <ProductivityBadge category={ctx.getValue()} />,
      }),
    ],
    [],
  );

  const webColumns = useMemo(
    () => [
      webColumn.display({
        id: 'index',
        header: '#',
        cell: (ctx) => <span className="tabular-nums text-muted-foreground">{ctx.row.index + 1}</span>,
        enableSorting: false,
      }),
      webColumn.accessor('domain', {
        header: 'Website',
        cell: (ctx) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-rose-500/12 text-rose-600">
              <Globe2 className="size-4" aria-hidden />
            </span>
            <p className="truncate font-medium">{ctx.getValue()}</p>
          </div>
        ),
      }),
      webColumn.display({
        id: 'employee',
        header: 'Employee',
        cell: (ctx) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{ctx.row.original.fullName ?? '—'}</p>
            <p className="truncate text-xs text-muted-foreground">{ctx.row.original.empCode ?? '—'}</p>
          </div>
        ),
      }),
      webColumn.accessor('department', {
        header: 'Department',
        cell: (ctx) => ctx.getValue() ?? '—',
      }),
      webColumn.accessor('deviceName', {
        header: 'Device',
        cell: (ctx) => ctx.getValue() ?? '—',
      }),
      webColumn.accessor('totalSeconds', {
        header: 'Visit Duration',
        cell: (ctx) => formatDurationSeconds(ctx.getValue()),
      }),
      webColumn.accessor('visitCount', {
        header: 'Visits',
        cell: (ctx) => <span className="tabular-nums">{ctx.getValue()}</span>,
      }),
      webColumn.accessor('firstVisited', {
        header: 'First Visited',
        cell: (ctx) => ctx.getValue() ?? '—',
      }),
      webColumn.accessor('lastVisited', {
        header: 'Last Visited',
        cell: (ctx) => ctx.getValue() ?? '—',
      }),
      webColumn.accessor('category', {
        header: 'Productivity',
        cell: (ctx) => <ProductivityBadge category={ctx.getValue()} />,
      }),
    ],
    [],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Application & Website Usage"
        description="Track employee application and website usage with productivity insights."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              aria-label="Start date"
            />
            <span className="text-sm text-muted-foreground">–</span>
            <input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              aria-label="End date"
            />
          </div>
        }
      />

      {usage.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <KpiSkeleton key={index} />
          ))}
        </div>
      ) : usage.isError ? (
        <ErrorState error={normalizeApiError(usage.error)} onRetry={() => void usage.refetch()} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <UsageKpiCard
            label="Total Applications"
            value={String(summary?.totalApplications ?? 0)}
            icon={AppWindow}
            tone="violet"
          />
          <UsageKpiCard
            label="Total App Usage"
            value={formatDurationSeconds(summary?.totalApplicationSeconds ?? 0)}
            icon={Clock3}
            tone="info"
          />
          <UsageKpiCard
            label="Productive Usage"
            value={formatDurationSeconds(summary?.productiveApplicationSeconds ?? 0)}
            note={`${productivePct}% of app usage`}
            icon={Rocket}
            tone="success"
          />
          <UsageKpiCard
            label="Total Websites"
            value={String(summary?.totalWebsites ?? 0)}
            icon={Globe2}
            tone="danger"
          />
          <UsageKpiCard
            label="Website Usage"
            value={formatDurationSeconds(summary?.totalWebsiteSeconds ?? 0)}
            note={`${websitePct}% of tracked time`}
            icon={Monitor}
            tone="warning"
          />
        </div>
      )}

      <Tabs value={tab} onValueChange={(value) => setTab(value as 'applications' | 'websites')}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TabsList className="h-auto rounded-full bg-muted/60 p-1">
            <TabsTrigger value="applications" className="rounded-full px-4 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Application Usage
            </TabsTrigger>
            <TabsTrigger value="websites" className="rounded-full px-4 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Website Usage
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[16rem] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                tab === 'applications'
                  ? 'Search application, employee or code...'
                  : 'Search website, employee or code...'
              }
              className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm"
              aria-label="Search usage"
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
            value={productivity}
            onChange={(event) => setProductivity(event.target.value)}
            className="h-9 min-w-36 rounded-md border border-input bg-background px-3 text-sm"
            aria-label="Productivity"
          >
            <option value="">All Types</option>
            {productivityOptions.map((item) => (
              <option key={item} value={item}>
                {item}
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
          <Button
            type="button"
            size="sm"
            className="gap-1.5"
            disabled={usage.isFetching}
            onClick={() => void usage.refetch()}
          >
            <RefreshCw className={cn('size-3.5', usage.isFetching && 'animate-spin')} aria-hidden />
            Refresh
          </Button>
        </div>

        <TabsContent value="applications" className="mt-4">
          {usage.isPending ? (
            <TableSkeleton />
          ) : usage.isError ? null : (usage.data?.applications.length ?? 0) === 0 ? (
            <div className="rounded-xl border border-border/60 bg-card p-8">
              <EmptyState
                title="No application usage"
                description="No application activity was recorded for the selected filters and date range."
              />
            </div>
          ) : (
            <div className="rounded-xl border border-border/60 bg-card p-2 shadow-sm sm:p-3">
              <DataTable data={usage.data?.applications ?? []} columns={appColumns} />
            </div>
          )}
        </TabsContent>

        <TabsContent value="websites" className="mt-4">
          {usage.isPending ? (
            <TableSkeleton />
          ) : usage.isError ? null : (usage.data?.websites.length ?? 0) === 0 ? (
            <div className="rounded-xl border border-border/60 bg-card p-8">
              <EmptyState
                title="No website usage"
                description="No browsing activity was recorded for the selected filters and date range."
              />
            </div>
          ) : (
            <div className="rounded-xl border border-border/60 bg-card p-2 shadow-sm sm:p-3">
              <DataTable data={usage.data?.websites ?? []} columns={webColumns} />
            </div>
          )}
        </TabsContent>
      </Tabs>

      {!usage.isPending && !usage.isError && (usage.data?.applications.length || usage.data?.websites.length) ? (
        <p className="text-xs text-muted-foreground">
          Showing mapped employees only
          {usage.data?.applications[0]
            ? ` · e.g. ${employeeLabel(usage.data.applications[0].empCode, usage.data.applications[0].fullName)}`
            : ''}
          .
        </p>
      ) : null}
    </div>
  );
}
