import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { useMemo, useState } from 'react';

import { AreaChart } from '@/components/charts/AreaChart';
import type { ChartSeries } from '@/components/charts/chartConfig';
import { PageHeader } from '@/components/common/PageHeader';
import { SectionCard } from '@/components/common/SectionCard';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { DataTable } from '@/components/tables/DataTable';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { normalizeApiError } from '@/services/api/apiErrorHandler';

import {
  getEmsBridgeEmployeeActivity,
  getEmsBridgeEmployees,
  type EmsBridgeEmployeeRow,
} from '../api/emsBridge.api';
import { emsTodayIso } from '../emsDate';

const column = createColumnHelper<EmsBridgeEmployeeRow>();

const HOURLY_SERIES: ChartSeries[] = [
  { key: 'activeUserMinutes', label: 'Active (min)' },
  { key: 'idleMinutes', label: 'Idle (min)' },
];

export function EmsActivityPage() {
  usePageTitle('Employee Activity');
  const [date, setDate] = useState(emsTodayIso);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<EmsBridgeEmployeeRow | null>(null);

  const employees = useQuery({
    queryKey: ['ems-bridge', 'employees', date, department, search],
    queryFn: () =>
      getEmsBridgeEmployees({
        date,
        department: department || undefined,
        search: search || undefined,
      }),
    retry: (count, error) => {
      const api = normalizeApiError(error);
      if (api.status === 503) return false;
      return count < 1;
    },
  });

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const row of employees.data ?? []) {
      if (row.department?.trim()) set.add(row.department.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [employees.data]);

  const filtered = useMemo(() => {
    const needle = status.trim().toLowerCase();
    return (employees.data ?? []).filter((row) => {
      if (!needle) return true;
      return (row.status ?? '').toLowerCase().includes(needle);
    });
  }, [employees.data, status]);

  const detail = useQuery({
    queryKey: ['ems-bridge', 'activity', selected?.publicId, date],
    queryFn: () => getEmsBridgeEmployeeActivity(selected!.publicId, date),
    enabled: Boolean(selected?.publicId && selected.publicId !== '00000000-0000-0000-0000-000000000000'),
  });

  const columns = useMemo(
    () => [
      column.accessor('fullName', {
        header: 'Employee',
        cell: (ctx) => (
          <div>
            <p className="font-medium">{ctx.getValue() ?? '—'}</p>
            <p className="text-xs text-muted-foreground">
              {ctx.row.original.empCode ?? '—'}
              {ctx.row.original.department ? ` · ${ctx.row.original.department}` : ''}
            </p>
          </div>
        ),
      }),
      column.accessor('machineName', { header: 'Computer', cell: (ctx) => ctx.getValue() ?? '—' }),
      column.accessor('checkIn', { header: 'Check in', cell: (ctx) => ctx.getValue() ?? '—' }),
      column.accessor('totalTimeSpent', { header: 'Active', cell: (ctx) => ctx.getValue() ?? '—' }),
      column.accessor('userActiveProductivityPct', {
        header: 'Productivity',
        cell: (ctx) => `${ctx.getValue()}%`,
      }),
      column.accessor('status', { header: 'Status', cell: (ctx) => ctx.getValue() ?? '—' }),
      column.display({
        id: 'actions',
        header: '',
        cell: (ctx) => (
          <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(ctx.row.original)}>
            View details
          </Button>
        ),
      }),
    ],
    [],
  );

  if (employees.isPending) return <LoadingState />;
  if (employees.isError) {
    return (
      <div className="space-y-4">
        <PageHeader title="Employee Activity" description="Daily activity from EMS Master for mapped employees." />
        <ErrorState error={normalizeApiError(employees.error)} onRetry={() => void employees.refetch()} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Employee Activity"
        description="Search and review workforce activity. Open a row to see hourly trends for the selected day."
      />
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Activity date"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name or code"
          className="h-9 w-52 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Search employees"
        />
        <select
          value={department}
          onChange={(event) => setDepartment(event.target.value)}
          className="h-9 min-w-40 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Department"
        >
          <option value="">All departments</option>
          {departments.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <input
          type="search"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          placeholder="Filter status"
          className="h-9 w-40 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Status filter"
        />
        <Button type="button" variant="outline" size="sm" onClick={() => void employees.refetch()}>
          Refresh
        </Button>
      </div>

      <QueryState
        query={employees}
        isEmpty={(rows) => rows.length === 0}
        empty={
          <EmptyState
            title="No employees"
            description="No tracked employees match this date and filters, or EMS integration is empty."
          />
        }
      >
        {() => (
          <DataTable
            data={filtered}
            columns={columns}
            onRowClick={(row) => setSelected(row)}
          />
        )}
      </QueryState>

      <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.fullName ?? 'Employee'}</SheetTitle>
                <SheetDescription>
                  {selected.empCode ?? '—'} · {date}
                  {selected.machineName ? ` · ${selected.machineName}` : ''}
                </SheetDescription>
              </SheetHeader>
              <SheetBody className="space-y-4">
                <SectionCard title="Day summary" description="Check-in and productivity for the selected date.">
                  <QueryState
                    query={detail}
                    isEmpty={() => false}
                    empty={<EmptyState title="No detail" description="Activity detail is not available." />}
                  >
                    {(activity) => (
                      <dl className="grid gap-2 text-sm">
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Check in</dt>
                          <dd>{activity.summary?.checkIn ?? selected.checkIn ?? '—'}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Check out</dt>
                          <dd>{activity.summary?.checkOut ?? selected.checkOut ?? '—'}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Duration</dt>
                          <dd>{activity.summary?.totalDuration ?? selected.totalTimeSpent ?? '—'}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">User active %</dt>
                          <dd>
                            {activity.summary?.userActiveProductivityPct ?? selected.userActiveProductivityPct}%
                          </dd>
                        </div>
                      </dl>
                    )}
                  </QueryState>
                </SectionCard>
                <SectionCard title="Hourly activity" description="Active vs idle minutes per hour.">
                  <QueryState
                    query={detail}
                    isEmpty={(activity) => (activity.hourlyCharts?.length ?? 0) === 0}
                    empty={
                      <EmptyState
                        title="No hourly data"
                        description="Hourly activity will appear when EMS returns timeline aggregates."
                      />
                    }
                  >
                    {(activity) => (
                      <AreaChart
                        data={(activity.hourlyCharts ?? []).map((row) => ({
                          hour: row.displayHour ?? row.hourBlock,
                          activeUserMinutes: row.activeUserMinutes,
                          idleMinutes: row.idleMinutes,
                        }))}
                        xKey="hour"
                        series={HOURLY_SERIES}
                        height={200}
                      />
                    )}
                  </QueryState>
                </SectionCard>
              </SheetBody>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}