import { useQuery } from '@tanstack/react-query';
import type { LucideIcon } from 'lucide-react';
import { ClipboardList, Monitor, RefreshCw, Unplug, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

import { AreaChart } from '@/components/charts/AreaChart';
import type { ChartSeries } from '@/components/charts/chartConfig';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { SectionCard } from '@/components/common/SectionCard';
import { toneStyle, type AccentTone } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Button } from '@/components/ui/button';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { normalizeApiError } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

import { getEmsBridgeDashboard } from '../api/emsBridge.api';
import { emsTodayIso } from '../emsDate';

const ACTIVE_SERIES: ChartSeries[] = [{ key: 'activeUserMinutes', label: 'Active users (minutes)' }];

const PRODUCTIVITY_COLORS: Record<string, string> = {
  productive: 'var(--success)',
  neutral: 'var(--warning)',
  non: 'var(--destructive)',
};

function KpiSkeleton() {
  return <div className="h-[7.5rem] animate-pulse rounded-xl border border-border/60 bg-muted/40" />;
}

function EmsKpiCard({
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
    <div className="rounded-xl border border-border/70 bg-card px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
          {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
        </div>
        <span
          className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', style.soft)}
          aria-hidden
        >
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
      </div>
    </div>
  );
}

export function EmsDashboardPage() {
  usePageTitle('EMS Dashboard');
  const [date, setDate] = useState(emsTodayIso);
  const dashboard = useQuery({
    queryKey: ['ems-bridge', 'dashboard', date],
    queryFn: () => getEmsBridgeDashboard(date),
    retry: (count, error) => {
      const api = normalizeApiError(error);
      if (api.status === 503) return false;
      return count < 1;
    },
  });

  const productivitySlices = useMemo(() => {
    const rows = dashboard.data?.productivityBreakdown ?? [];
    return rows.map((row) => ({
      key: row.key,
      label: row.label,
      value: row.totalSeconds,
      color: PRODUCTIVITY_COLORS[row.key] ?? undefined,
    }));
  }, [dashboard.data?.productivityBreakdown]);

  const productivePct = useMemo(() => {
    const rows = dashboard.data?.productivityBreakdown ?? [];
    const total = rows.reduce((sum, row) => sum + row.totalSeconds, 0);
    const productive = rows.find((row) => row.key === 'productive')?.totalSeconds ?? 0;
    if (total <= 0) return '0';
    return `${Math.round((productive / total) * 100)}`;
  }, [dashboard.data?.productivityBreakdown]);

  const activeChartRows = useMemo(
    () =>
      (dashboard.data?.activeByHour ?? []).map((row) => ({
        hour: row.displayHour ?? row.hourBlock,
        activeUserMinutes: row.activeUserMinutes,
      })),
    [dashboard.data?.activeByHour],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Dashboard date"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={dashboard.isFetching}
          onClick={() => void dashboard.refetch()}
        >
          <RefreshCw className={cn('mr-2 size-4', dashboard.isFetching && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {dashboard.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiSkeleton />
          <KpiSkeleton />
          <KpiSkeleton />
          <KpiSkeleton />
        </div>
      ) : dashboard.isError ? (
        <ErrorState error={normalizeApiError(dashboard.error)} onRetry={() => void dashboard.refetch()} />
      ) : dashboard.data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <EmsKpiCard
              label="Employees Enabled"
              value={String(dashboard.data.kpis.totalEmployees)}
              note={`${dashboard.data.kpis.activeTrackedEmployees} active today`}
              icon={Users}
              tone="success"
            />
            <EmsKpiCard
              label="Connected Devices"
              value={String(dashboard.data.fleet.online)}
              note={`${dashboard.data.fleet.total} enrolled`}
              icon={Monitor}
              tone="info"
            />
            <EmsKpiCard
              label="Offline Devices"
              value={String(dashboard.data.fleet.offline)}
              icon={Unplug}
              tone="danger"
            />
            <EmsKpiCard
              label="Pending Enrollment"
              value={String(dashboard.data.kpis.pendingEnrollmentCount ?? 0)}
              note={
                (dashboard.data.kpis.pendingEnrollmentCount ?? 0) > 0
                  ? 'Unauthorized or unbound devices'
                  : 'No pending devices'
              }
              icon={ClipboardList}
              tone="violet"
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <SectionCard title="Productivity Overview" description={`Totals for ${dashboard.data.date}`}>
              <PieBreakdown
                data={productivitySlices}
                layout="stack"
                showZeros
                centerLabel={{ value: `${productivePct}%`, caption: 'Productive' }}
                emptyTitle="No productivity data for this day"
              />
            </SectionCard>
            <SectionCard title="Active Employees Today" description="User-active minutes by hour">
              {activeChartRows.length === 0 ? (
                <EmptyState
                  title="No hourly trend yet"
                  description="Hourly activity will appear when EMS returns timeline aggregates."
                />
              ) : (
                <AreaChart data={activeChartRows} xKey="hour" series={ACTIVE_SERIES} height={220} />
              )}
            </SectionCard>
          </div>
        </>
      ) : null}
    </div>
  );
}