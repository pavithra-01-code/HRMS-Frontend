import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import {
  CheckCircle2,
  Circle,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Ticket,
  UserRound,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { DataTable } from '@/components/tables/DataTable';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { getErrorMessage, normalizeApiError } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

import {
  bulkDisableEmsEmployeeAccess,
  bulkEnableEmsEmployeeAccess,
  configureEmsDepartmentAccess,
  disableEmsEmployeeAccess,
  enableEmsEmployeeAccess,
  generateEmsEmployeeAccessTicket,
  getEmsDepartmentAccessRows,
  getEmsEmployeeAccessDetail,
  getEmsEmployeeAccessList,
  previewEmsDepartmentAccess,
  revokeEmsBridgeDevice,
  setEmsGlobalAccess,
  type EmsEmployeeAccessListItem,
} from '../api/emsBridge.api';

const column = createColumnHelper<EmsEmployeeAccessListItem>();

function relativeTime(iso?: string | null) {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const deltaSec = Math.round((Date.now() - then) / 1000);
  if (deltaSec < 60) return `${Math.max(0, deltaSec)} sec ago`;
  const mins = Math.round(deltaSec / 60);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} hr ago`;
  return new Date(iso).toLocaleString();
}

function AccessPill({ enabled }: { enabled: boolean }) {
  return (
    <Badge variant={enabled ? 'default' : 'secondary'} className={enabled ? 'bg-emerald-600' : undefined}>
      {enabled ? 'Enabled' : 'Disabled'}
    </Badge>
  );
}

function AgentPill({ status }: { status: string }) {
  const tone =
    status === 'Active'
      ? 'bg-emerald-500'
      : status === 'AwaitingInstallation' || status === 'EnrollmentPending'
        ? 'bg-amber-500'
        : status === 'Revoked' || status === 'NotEnabled'
          ? 'bg-rose-500'
          : 'bg-slate-400';
  const label = status.replace(/([a-z])([A-Z])/g, '$1 $2');
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className={cn('size-2 rounded-full', tone)} aria-hidden />
      {label}
    </span>
  );
}

function KpiCard({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

type BulkMode = 'enable' | 'disable' | null;
type DeptMode = { departmentId: number; enabled: boolean } | null;

export function EmsEmployeeAccessPage() {
  usePageTitle('Employee Access');
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState<string>('all');
  const [emsAccess, setEmsAccess] = useState('all');
  const [agentStatus, setAgentStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detailId, setDetailId] = useState<string | null>(null);
  const [bulkMode, setBulkMode] = useState<BulkMode>(null);
  const [deptMode, setDeptMode] = useState<DeptMode>(null);
  const [ticketValue, setTicketValue] = useState<string | null>(null);
  const [revokeDeviceId, setRevokeDeviceId] = useState<number | null>(null);

  const list = useQuery({
    queryKey: ['ems-bridge', 'employee-access', search, departmentId, emsAccess, agentStatus, page, pageSize],
    queryFn: () =>
      getEmsEmployeeAccessList({
        search: search.trim() || undefined,
        departmentId: departmentId === 'all' ? undefined : Number(departmentId),
        emsAccess: emsAccess === 'all' ? undefined : emsAccess,
        agentStatus: agentStatus === 'all' ? undefined : agentStatus,
        sortBy: 'name',
        page,
        pageSize,
      }),
    retry: (count, error) => normalizeApiError(error).status !== 503 && count < 1,
  });

  const departments = useQuery({
    queryKey: ['ems-bridge', 'employee-access', 'departments'],
    queryFn: getEmsDepartmentAccessRows,
    staleTime: 60_000,
  });

  const detail = useQuery({
    queryKey: ['ems-bridge', 'employee-access', 'detail', detailId],
    queryFn: () => getEmsEmployeeAccessDetail(detailId!),
    enabled: Boolean(detailId),
  });

  const deptPreview = useQuery({
    queryKey: ['ems-bridge', 'employee-access', 'dept-preview', deptMode],
    queryFn: () => previewEmsDepartmentAccess(deptMode!.departmentId, deptMode!.enabled),
    enabled: Boolean(deptMode),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['ems-bridge', 'employee-access'] });
  };

  const globalMutation = useMutation({
    mutationFn: (enabled: boolean) => setEmsGlobalAccess(enabled),
    onSuccess: () => {
      toast.success('Global EMS access updated');
      invalidate();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const refreshAccessViews = async () => {
    await queryClient.invalidateQueries({ queryKey: ['ems-bridge', 'employee-access'] });
    if (detailId) {
      await queryClient.refetchQueries({ queryKey: ['ems-bridge', 'employee-access', 'detail', detailId] });
    }
  };

  const enableMutation = useMutation({
    mutationFn: (id: string) => enableEmsEmployeeAccess(id),
    onSuccess: async () => {
      toast.success('EMS access enabled');
      await refreshAccessViews();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const disableMutation = useMutation({
    mutationFn: (id: string) => disableEmsEmployeeAccess(id),
    onSuccess: async () => {
      toast.success('EMS access disabled');
      await refreshAccessViews();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const bulkMutation = useMutation({
    mutationFn: async () => {
      const ids = [...selected];
      return bulkMode === 'enable'
        ? bulkEnableEmsEmployeeAccess(ids)
        : bulkDisableEmsEmployeeAccess(ids);
    },
    onSuccess: (result) => {
      toast.success(`${result.succeeded} updated${result.skipped ? `, ${result.skipped} skipped` : ''}`);
      setSelected(new Set());
      setBulkMode(null);
      invalidate();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const deptMutation = useMutation({
    mutationFn: () => configureEmsDepartmentAccess(deptMode!.departmentId, deptMode!.enabled),
    onSuccess: () => {
      toast.success('Department EMS access updated');
      setDeptMode(null);
      invalidate();
      void departments.refetch();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const ticketMutation = useMutation({
    mutationFn: (id: string) => generateEmsEmployeeAccessTicket(id),
    onSuccess: (result) => {
      setTicketValue(result.ticket ?? null);
      toast.success(result.ticketReleased ? 'Enrollment ticket generated' : 'Ticket generated (secret withheld)');
      invalidate();
      void detail.refetch();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const revokeMutation = useMutation({
    mutationFn: (deviceId: number) => revokeEmsBridgeDevice(deviceId),
    onSuccess: () => {
      toast.success('Device revoked');
      setRevokeDeviceId(null);
      void detail.refetch();
      invalidate();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const stats = list.data?.stats;
  const items = list.data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((list.data?.totalCount ?? 0) / pageSize));

  const toggleSelected = (id: string, on: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const allPageSelected = items.length > 0 && items.every((row) => selected.has(row.employeePublicId));

  const columns = useMemo(
    () => [
      column.display({
        id: 'select',
        header: () => (
          <Checkbox
            checked={allPageSelected}
            onCheckedChange={(value) => {
              if (value) setSelected(new Set(items.map((row) => row.employeePublicId)));
              else setSelected(new Set());
            }}
            aria-label="Select all on page"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={selected.has(row.original.employeePublicId)}
            onCheckedChange={(value) => toggleSelected(row.original.employeePublicId, Boolean(value))}
            aria-label={`Select ${row.original.employeeCode}`}
            onClick={(event) => event.stopPropagation()}
          />
        ),
      }),
      column.accessor('employeeCode', {
        header: 'Employee',
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.employeeCode}</p>
            <p className="text-xs text-muted-foreground">{row.original.fullName}</p>
          </div>
        ),
      }),
      column.accessor('department', { header: 'Department', cell: (info) => info.getValue() || '—' }),
      column.accessor('designation', { header: 'Designation', cell: (info) => info.getValue() || '—' }),
      column.accessor('employmentStatus', { header: 'Status' }),
      column.accessor('emsAccessEnabled', {
        header: 'EMS Access',
        cell: ({ row }) => (
          <div className="space-y-1">
            <AccessPill enabled={row.original.emsAccessEnabled} />
            <p className="text-[11px] text-muted-foreground">{row.original.accessSource}</p>
          </div>
        ),
      }),
      column.accessor('agentStatus', {
        header: 'Agent Status',
        cell: ({ row }) => <AgentPill status={row.original.agentStatus} />,
      }),
      column.accessor('registeredDeviceCount', { header: 'Devices' }),
      column.accessor('lastHeartbeatUtc', {
        header: 'Last Heartbeat',
        cell: ({ getValue }) => relativeTime(getValue()),
      }),
      column.display({
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={(event) => {
              event.stopPropagation();
              setTicketValue(null);
              setDetailId(row.original.employeePublicId);
            }}
          >
            Manage
          </Button>
        ),
      }),
    ],
    [allPageSelected, items, selected],
  );

  if (list.isError) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Employee Access & Agent Deployment"
          description="Manage employee eligibility, Windows Agent enrollment and device registration."
        />
        <ErrorState error={normalizeApiError(list.error)} onRetry={() => void list.refetch()} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Employee Access & Agent Deployment"
        description="Manage employee eligibility, Windows Agent enrollment and device registration."
        actions={
          <Button type="button" variant="outline" size="sm" onClick={() => void list.refetch()} disabled={list.isFetching}>
            <RefreshCw className={cn('size-3.5', list.isFetching && 'animate-spin')} aria-hidden />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <KpiCard label="Total Eligible" value={stats?.totalEligibleEmployees ?? '—'} hint="Active employees" />
        <KpiCard label="EMS Enabled" value={stats?.emsEnabledEmployees ?? '—'} />
        <KpiCard label="Agents Registered" value={stats?.agentsRegistered ?? '—'} />
        <KpiCard label="Agents Active" value={stats?.agentsActive ?? '—'} hint="Heartbeat &lt; 5 min" />
        <KpiCard label="Pending Installation" value={stats?.pendingInstallation ?? '—'} />
        <KpiCard label="Disabled" value={stats?.disabledEmployees ?? '—'} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-card px-4 py-3">
        <div className="flex items-center gap-3">
          <Switch
            checked={Boolean(stats?.globalEmsEnabled)}
            disabled={globalMutation.isPending || !stats}
            onCheckedChange={(checked) => globalMutation.mutate(checked)}
            aria-label="Enable EMS globally"
          />
          <div>
            <p className="text-sm font-medium">Enable EMS for eligible employees</p>
            <p className="text-xs text-muted-foreground">
              Global off blocks enrollment. Screenshot interval: {stats?.effectiveScreenshotIntervalSeconds ?? 300}s.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-muted-foreground" htmlFor="dept-policy">
            Department policy
          </label>
          <select
            id="dept-policy"
            className="h-9 rounded-md border border-border bg-background px-2 text-sm"
            defaultValue=""
            onChange={(event) => {
              const id = Number(event.target.value);
              if (!id) return;
              const row = departments.data?.find((item) => item.departmentId === id);
              setDeptMode({ departmentId: id, enabled: !(row?.isEnabled ?? false) });
              event.target.value = '';
            }}
          >
            <option value="">Configure department…</option>
            {(departments.data ?? []).map((dept) => (
              <option key={dept.departmentId} value={dept.departmentId}>
                {dept.departmentName} ({dept.isEnabled ? 'On' : 'Off'} · {dept.eligibleEmployeeCount})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search name or ID"
          className="h-9 min-w-[14rem] flex-1 rounded-md border border-border bg-background px-3 text-sm"
        />
        <select
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          value={departmentId}
          onChange={(event) => {
            setDepartmentId(event.target.value);
            setPage(1);
          }}
        >
          <option value="all">All departments</option>
          {(departments.data ?? []).map((dept) => (
            <option key={dept.departmentId} value={dept.departmentId}>
              {dept.departmentName}
            </option>
          ))}
        </select>
        <select
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          value={emsAccess}
          onChange={(event) => {
            setEmsAccess(event.target.value);
            setPage(1);
          }}
        >
          <option value="all">EMS access: All</option>
          <option value="enabled">Enabled</option>
          <option value="disabled">Disabled</option>
        </select>
        <select
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          value={agentStatus}
          onChange={(event) => {
            setAgentStatus(event.target.value);
            setPage(1);
          }}
        >
          <option value="all">Agent status: All</option>
          {[
            'NotEnabled',
            'AwaitingInstallation',
            'EnrollmentPending',
            'Registered',
            'Active',
            'Inactive',
            'Revoked',
          ].map((status) => (
            <option key={status} value={status}>
              {status.replace(/([a-z])([A-Z])/g, '$1 $2')}
            </option>
          ))}
        </select>
      </div>

      {selected.size > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2">
          <Users className="size-4 text-primary" aria-hidden />
          <span className="text-sm font-medium">{selected.size} selected</span>
          <Button type="button" size="sm" onClick={() => setBulkMode('enable')}>
            <ShieldCheck className="size-3.5" aria-hidden />
            Enable access
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setBulkMode('disable')}>
            <ShieldOff className="size-3.5" aria-hidden />
            Disable access
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      ) : null}

      {list.isPending ? (
        <div className="h-64 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
      ) : items.length === 0 ? (
        <EmptyState title="No employees match" description="Adjust filters or enable EMS for a department." />
      ) : (
        <DataTable
          columns={columns}
          data={items}
          onRowClick={(row) => {
            setTicketValue(null);
            setDetailId(row.employeePublicId);
          }}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p>
          Showing {(list.data?.totalCount ?? 0) === 0 ? 0 : (page - 1) * pageSize + 1}–
          {Math.min(page * pageSize, list.data?.totalCount ?? 0)} of {list.data?.totalCount ?? 0}
        </p>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span>
            Page {page} / {totalPages}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <Sheet open={Boolean(detailId)} onOpenChange={(open) => !open && setDetailId(null)}>
        <SheetContent className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>
              {detail.data?.summary.employeeCode} {detail.data?.summary.fullName}
            </SheetTitle>
            <SheetDescription>
              {detail.data?.summary.designation || 'Employee'} · {detail.data?.summary.department || 'No department'}
            </SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-4">
            {detail.isPending ? (
              <div className="h-40 animate-pulse rounded-lg bg-muted/40" />
            ) : detail.isError ? (
              <ErrorState error={normalizeApiError(detail.error)} onRetry={() => void detail.refetch()} />
            ) : detail.data ? (
              <>
                <div className="flex flex-wrap gap-2">
                  <AccessPill enabled={detail.data.summary.emsAccessEnabled} />
                  <AgentPill status={detail.data.summary.agentStatus} />
                  <Badge variant="outline">Source: {detail.data.summary.accessSource}</Badge>
                </div>

                <div className="space-y-3 rounded-lg border border-border/60 p-3">
                  <p className="text-sm font-medium">Enrollment progress</p>
                  {detail.data.timeline.map((step) => (
                    <div key={step.key} className="flex gap-3 text-sm">
                      {step.completed ? (
                        <CheckCircle2 className="mt-0.5 size-4 text-emerald-600" aria-hidden />
                      ) : (
                        <Circle className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
                      )}
                      <div>
                        <p className="font-medium">{step.label}</p>
                        <p className="text-xs text-muted-foreground">{step.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  {detail.data.summary.emsAccessEnabled ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={disableMutation.isPending}
                      onClick={() => disableMutation.mutate(detail.data!.summary.employeePublicId)}
                    >
                      <ShieldOff className="size-3.5" aria-hidden />
                      Disable EMS
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      disabled={enableMutation.isPending}
                      onClick={() => enableMutation.mutate(detail.data!.summary.employeePublicId)}
                    >
                      <ShieldCheck className="size-3.5" aria-hidden />
                      Enable EMS
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={!detail.data.summary.emsAccessEnabled || ticketMutation.isPending}
                    onClick={() => ticketMutation.mutate(detail.data!.summary.employeePublicId)}
                  >
                    <Ticket className="size-3.5" aria-hidden />
                    Generate enrollment ticket
                  </Button>
                  <Button type="button" size="sm" variant="ghost" asChild>
                    <Link to={`/employees/${detail.data.summary.employeePublicId}`}>
                      <UserRound className="size-3.5" aria-hidden />
                      View profile
                    </Link>
                  </Button>
                </div>

                {ticketValue ? (
                  <div className="rounded-md border border-border/70 bg-muted/30 p-3">
                    <p className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
                      <KeyRound className="size-3.5" aria-hidden />
                      One-time ticket (share securely; not logged)
                    </p>
                    <p className="break-all font-mono text-sm">{ticketValue}</p>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <p className="text-sm font-medium">Registered devices</p>
                  {detail.data.devices.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No devices registered yet.</p>
                  ) : (
                    detail.data.devices.map((device) => (
                      <div key={device.deviceId} className="rounded-lg border border-border/60 p-3 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-medium">{device.machineName || `Device ${device.deviceId}`}</p>
                            <p className="text-xs text-muted-foreground">
                              {device.osVersion || 'OS unknown'} · v{device.agentVersion || '—'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Heartbeat {relativeTime(device.lastHeartbeatUtc)} ·{' '}
                              {device.isAuthorized ? (device.online ? 'Online' : 'Offline') : 'Revoked'}
                            </p>
                          </div>
                          {device.isAuthorized ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={() => setRevokeDeviceId(device.deviceId)}
                            >
                              Revoke
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <p className="text-xs text-muted-foreground">
                  Effective screenshot interval: {detail.data.effectiveScreenshotIntervalSeconds}s.{' '}
                  {detail.data.effectivePolicyNote}
                </p>
              </>
            ) : null}
          </SheetBody>
        </SheetContent>
      </Sheet>

      <AlertDialog open={bulkMode !== null} onOpenChange={(open) => !open && setBulkMode(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {bulkMode === 'enable' ? 'Enable EMS access?' : 'Disable EMS access?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will {bulkMode === 'enable' ? 'enable' : 'disable'} EMS for {selected.size} selected employee
              {selected.size === 1 ? '' : 's'}. The action is audited.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => bulkMutation.mutate()} disabled={bulkMutation.isPending}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deptMode !== null} onOpenChange={(open) => !open && setDeptMode(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deptMode?.enabled ? 'Enable department EMS access?' : 'Disable department EMS access?'}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                {deptPreview.isPending ? (
                  <p>Loading affected employees…</p>
                ) : deptPreview.data ? (
                  <>
                    <p>
                      {deptPreview.data.departmentName}: {deptPreview.data.eligibleEmployeeCount} eligible employee
                      {deptPreview.data.eligibleEmployeeCount === 1 ? '' : 's'}. Individual overrides stay in effect.
                    </p>
                    <p>
                      Will enable ~{deptPreview.data.willEnableCount}, will disable ~{deptPreview.data.willDisableCount}.
                    </p>
                  </>
                ) : (
                  <p>Could not preview department impact.</p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deptMutation.mutate()} disabled={deptMutation.isPending || !deptPreview.data}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={revokeDeviceId !== null} onOpenChange={(open) => !open && setRevokeDeviceId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke device?</AlertDialogTitle>
            <AlertDialogDescription>
              The agent on this device will lose authorization. This uses the existing EMS Master revoke API and is
              audited.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => revokeDeviceId != null && revokeMutation.mutate(revokeDeviceId)}
              disabled={revokeMutation.isPending}
            >
              Revoke
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
