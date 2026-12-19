import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { Eye, Monitor, RefreshCw, ShieldOff } from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { getErrorMessage, normalizeApiError } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

import { getEmsBridgeDevices, revokeEmsBridgeDevice, type EmsBridgeFleetDevice } from '../api/emsBridge.api';

const column = createColumnHelper<EmsBridgeFleetDevice>();

function relativeTime(iso?: string | null) {
  if (!iso) return 'Never';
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

function shortOs(os?: string | null) {
  if (!os?.trim()) return '—';
  const value = os.trim();
  if (/windows\s*11/i.test(value)) return 'Windows 11';
  if (/windows\s*10/i.test(value)) return 'Windows 10';
  if (/windows/i.test(value)) return 'Windows';
  return value.length > 28 ? `${value.slice(0, 28)}…` : value;
}

function DeviceSkeleton() {
  return (
    <div className="space-y-3">
      <div className="h-9 w-full max-w-3xl animate-pulse rounded-md bg-muted/50" />
      <div className="overflow-hidden rounded-xl border border-border/60">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex gap-3 border-b border-border/40 px-4 py-3 last:border-0">
            <div className="size-9 animate-pulse rounded-full bg-muted/60" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3.5 w-1/3 animate-pulse rounded bg-muted/60" />
              <div className="h-3 w-1/4 animate-pulse rounded bg-muted/40" />
            </div>
            <div className="h-3 w-20 animate-pulse rounded bg-muted/40" />
            <div className="h-3 w-16 animate-pulse rounded bg-muted/40" />
          </div>
        ))}
      </div>
    </div>
  );
}

function StatusPill({ online, authorized }: { online: boolean; authorized: boolean }) {
  if (!authorized) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
        <span className="size-2 rounded-full bg-amber-500" aria-hidden />
        Revoked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className={cn('size-2 rounded-full', online ? 'bg-emerald-500' : 'bg-rose-500')} aria-hidden />
      {online ? 'Online' : 'Offline'}
    </span>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-2 border-b border-border/40 py-2 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words font-medium">{value}</dd>
    </div>
  );
}

export function EmsDevicesPage() {
  usePageTitle('Device Management');
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [employee, setEmployee] = useState('');
  const [osFilter, setOsFilter] = useState('');
  const [status, setStatus] = useState<'all' | 'online' | 'offline' | 'revoked'>('all');
  const [agentVersion, setAgentVersion] = useState('');
  const [selected, setSelected] = useState<EmsBridgeFleetDevice | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<EmsBridgeFleetDevice | null>(null);

  const devices = useQuery({
    queryKey: ['ems-bridge', 'devices'],
    queryFn: getEmsBridgeDevices,
    retry: (count, error) => {
      const api = normalizeApiError(error);
      if (api.status === 503) return false;
      return count < 1;
    },
  });

  const revoke = useMutation({
    mutationFn: (deviceId: number) => revokeEmsBridgeDevice(deviceId),
    onSuccess: async () => {
      toast.success('Device authorization revoked');
      setRevokeTarget(null);
      setSelected(null);
      await queryClient.invalidateQueries({ queryKey: ['ems-bridge', 'devices'] });
      await queryClient.invalidateQueries({ queryKey: ['ems-bridge', 'dashboard'] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const rows = devices.data?.devices ?? [];

  const employeeOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of rows) {
      const code = row.empCode?.trim();
      if (!code) continue;
      map.set(code, row.fullName?.trim() ? `${code} — ${row.fullName}` : code);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [rows]);

  const osOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of rows) {
      const label = shortOs(row.osVersion);
      if (label !== '—') set.add(label);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [rows]);

  const versionOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of rows) {
      if (row.agentVersion?.trim()) set.add(row.agentVersion.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (needle) {
        const haystack = [
          row.machineName,
          row.empCode,
          row.fullName,
          row.macAddress,
          row.osVersion,
          row.agentVersion,
          row.localIpAddress,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      if (employee && (row.empCode ?? '') !== employee) return false;
      if (osFilter && shortOs(row.osVersion) !== osFilter) return false;
      if (agentVersion && (row.agentVersion ?? '') !== agentVersion) return false;
      if (status === 'online' && !(row.online && row.isAuthorized)) return false;
      if (status === 'offline' && !(!row.online && row.isAuthorized)) return false;
      if (status === 'revoked' && row.isAuthorized) return false;
      return true;
    });
  }, [rows, search, employee, osFilter, agentVersion, status]);

  const columns = useMemo(
    () => [
      column.accessor('machineName', {
        header: 'Device',
        cell: (ctx) => (
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Monitor className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium">{ctx.getValue() ?? 'Unknown device'}</p>
              <p className="truncate text-xs text-muted-foreground">{ctx.row.original.macAddress ?? '—'}</p>
            </div>
          </div>
        ),
      }),
      column.display({
        id: 'employee',
        header: 'Employee',
        cell: (ctx) => (
          <div className="min-w-0">
            <p className="truncate font-medium">
              {ctx.row.original.empCode
                ? `${ctx.row.original.empCode}${ctx.row.original.fullName ? ` — ${ctx.row.original.fullName}` : ''}`
                : 'Unassigned'}
            </p>
            {ctx.row.original.location ? (
              <p className="truncate text-xs text-muted-foreground">{ctx.row.original.location}</p>
            ) : null}
          </div>
        ),
      }),
      column.accessor('osVersion', {
        header: 'OS',
        cell: (ctx) => shortOs(ctx.getValue()),
      }),
      column.accessor('agentVersion', {
        header: 'Agent',
        cell: (ctx) => ctx.getValue() ?? '—',
      }),
      column.display({
        id: 'connection',
        header: 'Status',
        cell: (ctx) => (
          <StatusPill online={ctx.row.original.online} authorized={ctx.row.original.isAuthorized} />
        ),
      }),
      column.accessor('lastHeartbeatUtc', {
        header: 'Last heartbeat',
        cell: (ctx) => relativeTime(ctx.getValue()),
      }),
      column.display({
        id: 'actions',
        header: 'Actions',
        cell: (ctx) => (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label="View device details"
              onClick={(event) => {
                event.stopPropagation();
                setSelected(ctx.row.original);
              }}
            >
              <Eye className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 text-destructive hover:text-destructive"
              aria-label="Revoke device"
              disabled={!ctx.row.original.isAuthorized || !ctx.row.original.isActive || revoke.isPending}
              onClick={(event) => {
                event.stopPropagation();
                setRevokeTarget(ctx.row.original);
              }}
            >
              <ShieldOff className="size-4" />
            </Button>
          </div>
        ),
      }),
    ],
    [revoke.isPending],
  );

  if (devices.isPending) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Device Management"
          description="Enrolled computers, heartbeat status, and authorization controls."
        />
        <DeviceSkeleton />
      </div>
    );
  }

  if (devices.isError) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Device Management"
          description="Enrolled computers, heartbeat status, and authorization controls."
        />
        <ErrorState error={normalizeApiError(devices.error)} onRetry={() => void devices.refetch()} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Device Management"
        description="Enrolled computers, heartbeat status, and authorization controls."
        actions={
          devices.data ? (
            <Badge variant="secondary" className="font-normal">
              {devices.data.online} online · {devices.data.offline} offline · {devices.data.total} total
            </Badge>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search device, employee, MAC, IP..."
          className="h-9 min-w-56 flex-1 rounded-md border border-input bg-background px-3 text-sm sm:max-w-sm"
          aria-label="Search devices"
        />
        <select
          value={employee}
          onChange={(event) => setEmployee(event.target.value)}
          className="h-9 min-w-44 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Employee filter"
        >
          <option value="">All employees</option>
          {employeeOptions.map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={osFilter}
          onChange={(event) => setOsFilter(event.target.value)}
          className="h-9 min-w-36 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Operating system filter"
        >
          <option value="">All OS</option>
          {osOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value as typeof status)}
          className="h-9 min-w-36 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Connection status filter"
        >
          <option value="all">All status</option>
          <option value="online">Online</option>
          <option value="offline">Offline</option>
          <option value="revoked">Revoked</option>
        </select>
        <select
          value={agentVersion}
          onChange={(event) => setAgentVersion(event.target.value)}
          className="h-9 min-w-36 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Agent version filter"
        >
          <option value="">All versions</option>
          {versionOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={devices.isFetching}
          onClick={() => void devices.refetch()}
        >
          <RefreshCw className={cn('mr-2 size-4', devices.isFetching && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {filtered.length === 0 ? (
          <EmptyState
          title={rows.length === 0 ? 'No devices enrolled' : 'No devices match filters'}
          description={
            rows.length === 0
              ? 'Install the EMS agent and complete enrollment to see fleet health here.'
              : 'Try clearing search or status filters.'
          }
        />
      ) : (
        <DataTable data={filtered} columns={columns} onRowClick={(row) => setSelected(row)} />
      )}

      <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.machineName ?? 'Device details'}</SheetTitle>
                <SheetDescription>
                  Device #{selected.deviceId}
                  {selected.empCode ? ` · ${selected.empCode}` : ''}
                </SheetDescription>
              </SheetHeader>
              <SheetBody className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill online={selected.online} authorized={selected.isAuthorized} />
                  {selected.isPrimary ? <Badge variant="secondary">Primary</Badge> : null}
                  {selected.captureProfile ? <Badge variant="outline">{selected.captureProfile}</Badge> : null}
                </div>
                <dl>
                  <DetailRow label="Employee" value={selected.fullName ?? 'Unassigned'} />
                  <DetailRow label="Employee code" value={selected.empCode ?? '—'} />
                  <DetailRow label="Location" value={selected.location ?? '—'} />
                  <DetailRow label="Operating system" value={selected.osVersion ?? '—'} />
                  <DetailRow label="Agent version" value={selected.agentVersion ?? '—'} />
                  <DetailRow label="MAC address" value={selected.macAddress ?? '—'} />
                  <DetailRow label="Local IP" value={selected.localIpAddress ?? '—'} />
                  <DetailRow
                    label="Registered"
                    value={
                      selected.firstRegisteredUtc
                        ? new Date(selected.firstRegisteredUtc).toLocaleString()
                        : '—'
                    }
                  />
                  <DetailRow
                    label="Last heartbeat"
                    value={
                      selected.lastHeartbeatUtc
                        ? `${relativeTime(selected.lastHeartbeatUtc)} (${new Date(selected.lastHeartbeatUtc).toLocaleString()})`
                        : 'Never'
                    }
                  />
                  <DetailRow
                    label="Screenshots"
                    value={selected.blurScreenshots === false ? 'Clear' : 'Blurred'}
                  />
                  <DetailRow label="Active" value={selected.isActive ? 'Yes' : 'No'} />
                  <DetailRow label="Authorized" value={selected.isAuthorized ? 'Yes' : 'No'} />
                </dl>
                <Button
                  type="button"
                  variant="destructive"
                  className="w-full"
                  disabled={!selected.isAuthorized || !selected.isActive || revoke.isPending}
                  onClick={() => setRevokeTarget(selected)}
                >
                  <ShieldOff className="mr-2 size-4" />
                  Revoke device
                </Button>
              </SheetBody>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={Boolean(revokeTarget)} onOpenChange={(open) => !open && setRevokeTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke device authorization?</AlertDialogTitle>
            <AlertDialogDescription>
              {revokeTarget
                ? `This stops ${revokeTarget.machineName ?? 'this computer'} (${revokeTarget.empCode ?? 'unassigned'}) from posting EMS activity. Re-enrollment with a new ticket is required to restore access.`
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revoke.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={revoke.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                if (revokeTarget) revoke.mutate(revokeTarget.deviceId);
              }}
            >
              {revoke.isPending ? 'Revoking…' : 'Revoke'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
