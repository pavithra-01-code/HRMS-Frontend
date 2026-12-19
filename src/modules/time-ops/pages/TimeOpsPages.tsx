import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { MetricCard, type MetricTone } from '@/components/common/MetricCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { featurePackApi, featurePackKeys } from '@/services/hrms/featurePack';
import { timeOperationsApi, timeOperationsKeys } from '@/services/hrms/timeOperations';
import { notify } from '@/services/notification/toast.service';

import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import { dayLabel, lifecycleTone, todayIso } from '@/modules/lifecycle-ops/utils/status';
import { TeamAttendanceView } from '@/modules/team-attendance';

/** HR Admin / Super Admin · company-wide team attendance board. */
export function TeamAttendancePage() {
  return (
    <TeamAttendanceView
      title="Team Attendance"
      description="Daily clock-in status across the company. Pending attendance requests are approved under Attendance Approvals."
      approvalsPath="/ops/team/attendance-approvals"
    />
  );
}

export function AttendanceHistoryPage() {
  const [fromDate, setFromDate] = useState(() => {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return from.toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(todayIso());
  const [searchTerm, setSearchTerm] = useState('');
  const [applied, setApplied] = useState({ fromDate, toDate, searchTerm: '' });

  const list = useQuery({
    queryKey: timeOperationsKeys.list(applied),
    queryFn: () => timeOperationsApi.filter(applied),
  });
  const kpis = useQuery({
    queryKey: timeOperationsKeys.kpis,
    queryFn: timeOperationsApi.kpis,
  });
  const rows = list.data?.items ?? [];

  return (
    <LifecycleOpsShell
      title="Attendance history"
      description="Company attendance register from time operations."
    >
      <div className="grid gap-3 sm:grid-cols-4">
        <Kpi label="Clocked in today" value={kpis.data?.clockedInToday} toneIndex={0} />
        <Kpi label="Present" value={kpis.data?.presentToday} toneIndex={1} />
        <Kpi label="Absent" value={kpis.data?.absentToday} toneIndex={2} />
        <Kpi label="Late" value={kpis.data?.lateToday} toneIndex={3} />
      </div>
      <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
        <div className="space-y-1">
          <Label>From</Label>
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>To</Label>
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>Search</Label>
          <Input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-48" />
        </div>
        <Button
          type="button"
          onClick={() =>
            setApplied({
              fromDate,
              toDate,
              ...(searchTerm.trim() ? { searchTerm: searchTerm.trim() } : { searchTerm: '' }),
            })
          }
        >
          Apply
        </Button>
      </div>
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : null}
      {rows.length === 0 && !list.isLoading ? (
        <EmptyState title="No attendance rows" description="Adjust the date range or search." />
      ) : (
        <ul className="divide-y rounded-lg border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">
                  {row.employeeName} · {row.employeeCode}
                </p>
                <p className="text-sm text-muted-foreground">
                  {dayLabel(row.attendanceDate)} · {row.shiftName || 'No shift'} · In{' '}
                  {row.checkInTime || '—'} · Out {row.checkOutTime || '—'} · {row.source}
                </p>
              </div>
              <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
            </li>
          ))}
        </ul>
      )}
    </LifecycleOpsShell>
  );
}

export function AttendanceSubmissionPage() {
  const queryClient = useQueryClient();
  const settings = useQuery({
    queryKey: featurePackKeys.settings,
    queryFn: featurePackApi.settings,
  });
  const save = useMutation({
    mutationFn: (row: { requestType: string; isEnabled: boolean; beforeValue?: number | null; afterDays?: number | null }) =>
      featurePackApi.saveSetting(row.requestType, {
        isEnabled: row.isEnabled,
        beforeValue: row.beforeValue,
        afterDays: row.afterDays,
      }),
    onSuccess: async () => {
      notify.success('Setting saved');
      await queryClient.invalidateQueries({ queryKey: featurePackKeys.settings });
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });

  const rows = settings.data ?? [];

  return (
    <LifecycleOpsShell
      title="Attendance submission"
      description="Which request types employees can raise, and window rules."
    >
      {settings.isLoading ? <LoadingState variant="rows" /> : null}
      {settings.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(settings.error)}
        </p>
      ) : null}
      {rows.length === 0 && !settings.isLoading ? (
        <EmptyState title="No settings" description="Attendance submission settings are empty." />
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.requestType} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
              <div>
                <p className="font-medium">{row.title || row.requestType}</p>
                <p className="text-xs text-muted-foreground">
                  Before {row.beforeValue ?? '—'} {row.beforeUnit || 'days'} · After {row.afterDays ?? '—'} days
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={row.isEnabled}
                  disabled={save.isPending}
                  onCheckedChange={(checked) =>
                    save.mutate({
                      requestType: row.requestType,
                      isEnabled: checked,
                      beforeValue: row.beforeValue,
                      afterDays: row.afterDays,
                    })
                  }
                />
                <span className="text-sm">{row.isEnabled ? 'On' : 'Off'}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </LifecycleOpsShell>
  );
}

export function BiometricPage() {
  const queryClient = useQueryClient();
  const [csv, setCsv] = useState('EMP001,2026-10-16T09:15:00,IN\n');
  const list = useQuery({
    queryKey: featurePackKeys.vendor,
    queryFn: featurePackApi.vendorPunches,
  });
  const queue = useMutation({
    mutationFn: async () => {
      const lines = csv
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .flatMap((line) => {
          const [employeeCode, punchTime, punchType] = line.split(',').map((part) => part.trim());
          if (!employeeCode || !punchTime) return [];
          return [{ employeeCode, punchTime, punchType }];
        });
      return featurePackApi.queueVendor(lines);
    },
    onSuccess: async (result) => {
      notify.success(result.message || `Queued ${result.queued}`);
      await queryClient.invalidateQueries({ queryKey: featurePackKeys.vendor });
    },
    onError: (error) => notify.error(error, 'Queue failed'),
  });

  const rows = list.data ?? [];

  return (
    <LifecycleOpsShell
      title="Vendor biometric punches"
      description="Review vendor punch feed and queue CSV lines (employeeCode,punchTime,punchType)."
    >
      <div className="grid gap-3 rounded-lg border p-4">
        <Label>Queue lines</Label>
        <Textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={4} />
        <Button type="button" disabled={queue.isPending} onClick={() => queue.mutate()}>
          Queue punches
        </Button>
      </div>
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {rows.length === 0 && !list.isLoading ? (
        <EmptyState title="No vendor punches" description="Queued punches appear here after processing." />
      ) : (
        <ul className="divide-y rounded-lg border">
          {rows.map((row, index) => (
            <li key={`${row.employeeCode}-${row.punchTime}-${index}`} className="flex flex-wrap justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">{row.employeeCode}</p>
                <p className="text-sm text-muted-foreground">
                  {row.punchTime} · {row.punchType}
                  {row.error ? ` · ${row.error}` : ''}
                </p>
              </div>
              <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
            </li>
          ))}
        </ul>
      )}
    </LifecycleOpsShell>
  );
}

const WORKFORCE_META: Record<string, { title: string; description: string; type: string }> = {
  BlueCollar: {
    title: 'Blue Collar Employees',
    description: 'Workforce operations for employees without a self-service login.',
    type: 'BlueCollar',
  },
  Attendance: {
    title: 'Workforce Attendance',
    description: 'Attendance corrections raised from Workforce Operations.',
    type: 'AttendanceCorrection',
  },
  Leave: {
    title: 'Workforce Leave',
    description: 'Leave requests raised from Workforce Operations.',
    type: 'Leave',
  },
  Permission: {
    title: 'Workforce Permissions',
    description: 'Short permission requests raised from Workforce Operations.',
    type: 'Permission',
  },
  Regularization: {
    title: 'Regularization',
    description: 'Attendance regularizations raised from Workforce Operations.',
    type: 'Regularization',
  },
};

export function WorkforceOpsPage({ kind = 'BlueCollar' }: { kind?: keyof typeof WORKFORCE_META }) {
  const queryClient = useQueryClient();
  const meta = WORKFORCE_META[kind] ??
    WORKFORCE_META.BlueCollar ?? {
      title: 'Workforce',
      description: '',
      type: kind,
    };
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(todayIso());
  const list = useQuery({
    queryKey: featurePackKeys.operations,
    queryFn: featurePackApi.operations,
  });
  const decide = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'Approved' | 'Rejected' }) =>
      featurePackApi.decideOperation(id, status),
    onSuccess: async () => {
      notify.success('Operation updated');
      await queryClient.invalidateQueries({ queryKey: featurePackKeys.operations });
    },
    onError: (error) => notify.error(error, 'Update failed'),
  });
  const create = useMutation({
    mutationFn: () =>
      featurePackApi.saveOperation({
        operationType: meta.type,
        operationDate: date,
        reason,
      }),
    onSuccess: async () => {
      notify.success('Request saved');
      setReason('');
      await queryClient.invalidateQueries({ queryKey: featurePackKeys.operations });
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });
  const rows = (list.data ?? []).filter((row) => {
    if (kind === 'BlueCollar') return true;
    return row.operationType.toLowerCase().includes(meta.type.toLowerCase().replace('correction', ''))
      || row.operationType.toLowerCase() === meta.type.toLowerCase();
  });

  return (
    <LifecycleOpsShell title={meta.title} description={meta.description}>
      <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <div className="space-y-1">
          <Label>Reason</Label>
          <Input value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>Date</Label>
          <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        <Button type="button" disabled={create.isPending || reason.trim().length < 5} onClick={() => create.mutate()}>
          Add request
        </Button>
      </div>
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {rows.length === 0 && !list.isLoading ? (
        <EmptyState title="No operations" description="No workforce operations queued." />
      ) : (
        <ul className="divide-y rounded-lg border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">
                  {row.employeeName || 'Employee'} · {row.operationType}
                </p>
                <p className="text-sm text-muted-foreground">
                  {dayLabel(row.operationDate)} · {row.reason}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
                {/pend/i.test(row.status) ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      disabled={decide.isPending}
                      onClick={() => decide.mutate({ id: row.id, status: 'Approved' })}
                    >
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={decide.isPending}
                      onClick={() => decide.mutate({ id: row.id, status: 'Rejected' })}
                    >
                      Reject
                    </Button>
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </LifecycleOpsShell>
  );
}

export function WorkforceAttendancePage() {
  return <WorkforceOpsPage kind="Attendance" />;
}
export function WorkforceLeavePage() {
  return <WorkforceOpsPage kind="Leave" />;
}
export function WorkforcePermissionsPage() {
  return <WorkforceOpsPage kind="Permission" />;
}
export function WorkforceRegularizationPage() {
  return <WorkforceOpsPage kind="Regularization" />;
}

export function LeaveBalanceImportPage() {
  const year = new Date().getFullYear();
  const [csv, setCsv] = useState('');
  const importMut = useMutation({
    mutationFn: () => featurePackApi.importBalances(csv, year),
    onSuccess: (result) =>
      notify.success(`Updated ${result.updated}, failed ${result.failed}`),
    onError: (error) => notify.error(error, 'Import failed'),
  });

  const balances = useQuery({
    queryKey: timeOperationsKeys.balances({ year: String(year) }),
    queryFn: () => timeOperationsApi.balances({ year: String(year) }),
  });

  return (
    <LifecycleOpsShell
      title="Leave balances"
      description="View balances and import CSV via feature-pack leave-balances endpoints."
      actions={
        <Button
          type="button"
          variant="outline"
          onClick={() => featurePackApi.exportBalances(year)}
        >
          Export CSV
        </Button>
      }
    >
      <div className="grid gap-3 rounded-lg border p-4">
        <Label>Import CSV</Label>
        <Textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={4} placeholder="Paste CSV…" />
        <Button type="button" disabled={importMut.isPending || !csv.trim()} onClick={() => importMut.mutate()}>
          Import
        </Button>
      </div>
      {balances.isLoading ? <LoadingState variant="rows" /> : null}
      {(balances.data?.items.length ?? 0) === 0 && !balances.isLoading ? (
        <EmptyState title="No balances" description="Balances appear after policy sync / import." />
      ) : (
        <ul className="divide-y rounded-lg border">
          {(balances.data?.items ?? []).slice(0, 100).map((row) => (
            <li key={row.id} className="flex flex-wrap justify-between gap-3 px-4 py-3 text-sm">
              <span>
                {row.employeeName} · {row.leaveTypeName}
              </span>
              <span className="tabular-nums text-muted-foreground">
                Available {row.availableDays} · Used {row.usedDays} · Entitled {row.entitledDays}
              </span>
            </li>
          ))}
        </ul>
      )}
    </LifecycleOpsShell>
  );
}

const KPI_TONE_CYCLE: MetricTone[] = ['info', 'violet', 'warning', 'success'];

function Kpi({ label, value, toneIndex = 0 }: { label: string; value?: number; toneIndex?: number }) {
  return (
    <MetricCard
      label={label}
      value={value ?? '—'}
      tone={KPI_TONE_CYCLE[toneIndex % KPI_TONE_CYCLE.length]}
    />
  );
}
