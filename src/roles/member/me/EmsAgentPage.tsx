import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  HeartPulse,
  Laptop,
  Monitor,
  RefreshCw,
  Settings2,
  Shield,
  ShieldOff,
  Ticket,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { DataTable } from '@/components/tables/DataTable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import {
  downloadMyEmsAgent,
  generateMyEmsEnrollmentTicket,
  getMyEmsAgentOverview,
  type EmsMyAgentDevice,
  type EmsMyAgentOverview,
} from '@/modules/ems/api/emsBridge.api';
import { getErrorMessage, normalizeApiError } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

const column = createColumnHelper<EmsMyAgentDevice>();

type TabId = 'devices' | 'guide';

function formatWhen(iso?: string | null) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

function statusLabel(value?: string | null) {
  if (!value) return 'Unknown';
  return value.replace(/([a-z])([A-Z])/g, '$1 $2');
}

function KpiCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: typeof Monitor;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/80 px-4 py-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="mt-1 text-xl font-semibold tracking-tight">{value}</p>
        </div>
        <span className="rounded-lg bg-primary/15 p-2 text-primary">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
    </div>
  );
}

function EnrollmentPill({ status }: { status: string }) {
  const tone =
    status === 'Enrolled' || status === 'Registered'
      ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
      : status === 'Pending'
        ? 'bg-sky-600/20 text-sky-700 dark:text-sky-300 border-sky-500/30'
        : status === 'Revoked'
          ? 'bg-rose-600/20 text-rose-700 dark:text-rose-300 border-rose-500/30'
          : 'bg-muted text-muted-foreground border-border';
  return <Badge className={cn('border', tone)}>{statusLabel(status)}</Badge>;
}

function AgentStatusCell({ status }: { status: string }) {
  const tone =
    status === 'Active'
      ? 'bg-emerald-500'
      : status === 'Inactive' || status === 'Registered'
        ? 'bg-amber-500'
        : status === 'Revoked'
          ? 'bg-rose-500'
          : 'bg-slate-500';
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className={cn('size-2 rounded-full', tone)} aria-hidden />
      {statusLabel(status)}
    </span>
  );
}

function AccessBanner({
  overview,
  onDownload,
  downloading,
}: {
  overview: EmsMyAgentOverview;
  onDownload: () => void;
  downloading: boolean;
}) {
  if (overview.accessEnabled) {
    const downloadDisabled = downloading || !overview.integrationEnabled;
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-5 text-emerald-400" aria-hidden />
            <div>
              <p className="font-medium text-emerald-700 dark:text-emerald-300">EMS Access Enabled</p>
              <p className="text-sm text-muted-foreground">{overview.accessMessage}</p>
              {!overview.installerAvailable ? (
                <p className="mt-1 text-xs text-amber-800 dark:text-amber-200">
                  Installer file is not configured on the HRMS API host. Ask IT to set EmsMaster:AgentInstallerPath, or
                  use Generate Enrollment Ticket after obtaining the agent package from IT.
                </p>
              ) : null}
            </div>
          </div>
          <Button
            type="button"
            className="gap-1.5"
            disabled={downloadDisabled || !overview.installerAvailable}
            onClick={onDownload}
            title={
              !overview.installerAvailable
                ? 'Installer is not configured on the server'
                : 'Download the Windows EMS agent'
            }
          >
            <Download className="size-3.5" aria-hidden />
            {downloading ? 'Downloading…' : 'Download Agent'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3">
      <ShieldOff className="mt-0.5 size-5 text-rose-700 dark:text-rose-300" aria-hidden />
      <div>
        <p className="font-medium text-rose-800 dark:text-rose-200">
          {overview.accessState === 'NotEligible' ? 'Account not eligible' : 'EMS Access Disabled'}
        </p>
        <p className="text-sm text-muted-foreground">
          {overview.accessMessage ||
            'EMS access has not been enabled for your account. Please contact your HR administrator.'}
        </p>
      </div>
    </div>
  );
}

/** Employee self-service EMS agent install, devices and enrollment. */
export default function EmsAgentPage() {
  usePageTitle('EMS Agent');
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabId>('devices');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [freshTicket, setFreshTicket] = useState<string | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<EmsMyAgentDevice | null>(null);

  const overview = useQuery({
    queryKey: ['ems-bridge', 'me-agent'],
    queryFn: getMyEmsAgentOverview,
    retry: (count, error) => {
      const status = normalizeApiError(error).status;
      return status !== 503 && status !== 403 && count < 1;
    },
  });

  const download = useMutation({
    mutationFn: () => downloadMyEmsAgent('AETRAM_EMS_Agent_Package.zip'),
    onSuccess: () =>
      toast.success('Agent package download started — extract the ZIP and run Install_EMS.bat as Administrator'),
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const mint = useMutation({
    mutationFn: () => generateMyEmsEnrollmentTicket(60),
    onSuccess: (result) => {
      setFreshTicket(result.ticket ?? null);
      setDrawerOpen(true);
      toast.success('Enrollment ticket generated');
      void queryClient.invalidateQueries({ queryKey: ['ems-bridge', 'me-agent'] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const devices = overview.data?.devices ?? [];
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return devices;
    return devices.filter((device) => {
      const hay = `${device.machineName ?? ''} ${device.osVersion ?? ''} ${device.agentVersion ?? ''} ${device.enrollmentStatus} ${device.agentStatus}`.toLowerCase();
      return hay.includes(term);
    });
  }, [devices, search]);

  const columns = useMemo(
    () => [
      column.display({
        id: 'index',
        header: '#',
        cell: ({ row }) => row.index + 1,
      }),
      column.accessor('machineName', {
        header: 'Device Name',
        cell: ({ getValue }) => getValue() || '—',
      }),
      column.accessor('osVersion', {
        header: 'Operating System',
        cell: ({ getValue }) => getValue() || '—',
      }),
      column.accessor('agentVersion', {
        header: 'Agent Version',
        cell: ({ getValue }) => (getValue() ? `v${getValue()}` : '—'),
      }),
      column.accessor('enrollmentStatus', {
        header: 'Enrollment Status',
        cell: ({ getValue }) => <EnrollmentPill status={getValue()} />,
      }),
      column.accessor('agentStatus', {
        header: 'Agent Status',
        cell: ({ getValue }) => <AgentStatusCell status={getValue()} />,
      }),
      column.accessor('lastHeartbeatUtc', {
        header: 'Last Heartbeat',
        cell: ({ getValue }) => formatWhen(getValue()),
      }),
      column.display({
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" size="sm" variant="ghost" onClick={(event) => event.stopPropagation()}>
                <Eye className="size-3.5" aria-hidden />
                View
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setSelectedDevice(row.original);
                  setDrawerOpen(true);
                }}
              >
                View details
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      }),
    ],
    [],
  );

  if (overview.isPending) return <LoadingState />;
  if (overview.isError) {
    const api = normalizeApiError(overview.error);
    return (
      <div className="space-y-4">
        <PageHeader title="EMS Agent" description="Manage your EMS agent, devices and enrollment in one place." />
        <ErrorState error={api} onRetry={() => void overview.refetch()} />
      </div>
    );
  }

  const data = overview.data!;
  const canAct = data.accessEnabled && data.integrationEnabled;

  return (
    <div className="space-y-4">
      <PageHeader
        title="EMS Agent"
        description="Manage your EMS agent, devices and enrollment in one place."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => void overview.refetch()} disabled={overview.isFetching}>
              <RefreshCw className={cn('size-3.5', overview.isFetching && 'animate-spin')} aria-hidden />
              Refresh
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => setDrawerOpen(true)}>
              <Settings2 className="size-3.5" aria-hidden />
              Configuration
            </Button>
          </div>
        }
      />

      <AccessBanner overview={data} onDownload={() => download.mutate()} downloading={download.isPending} />

      {!data.fleetAvailable ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          Live device status is temporarily unavailable
          {data.fleetMessage ? `: ${data.fleetMessage}` : '.'} Access and policy below still come from HRMS. Use Refresh
          to retry.
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Registered Devices" value={data.registeredDeviceCount} icon={Laptop} />
        <KpiCard label="Agent Status" value={statusLabel(data.overallAgentStatus)} icon={HeartPulse} />
        <KpiCard label="Active Enrollment Tickets" value={data.activeEnrollmentTicketCount} icon={Ticket} />
        <KpiCard
          label="Screenshot Interval"
          value={`${data.effectiveScreenshotIntervalSeconds} sec`}
          icon={Shield}
        />
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl bg-muted/40 p-1">
        <button
          type="button"
          className={cn(
            'rounded-lg px-3 py-2 text-sm transition-colors',
            tab === 'devices' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
          onClick={() => setTab('devices')}
        >
          My Devices & Enrollment
        </button>
        <button
          type="button"
          className={cn(
            'rounded-lg px-3 py-2 text-sm transition-colors',
            tab === 'guide' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
          onClick={() => setTab('guide')}
        >
          Installation Guide
        </button>
      </div>

      {tab === 'devices' ? (
        <div className="space-y-3 rounded-xl border border-border/60 bg-card/40 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search device or ticket..."
              className="h-9 min-w-[14rem] flex-1 rounded-md border border-border bg-background px-3 text-sm"
            />
            <Button type="button" size="sm" variant="outline" onClick={() => void overview.refetch()}>
              <RefreshCw className="size-3.5" aria-hidden />
              Refresh
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!canAct || !data.enrollment.canGenerateTicket || mint.isPending}
              onClick={() => mint.mutate()}
            >
              <Ticket className="size-3.5" aria-hidden />
              Generate Enrollment Ticket
            </Button>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title={devices.length === 0 ? 'No devices registered yet' : 'No devices match your search'}
              description={
                canAct
                  ? 'Download the agent, generate an enrollment ticket, and complete installation on your work PC.'
                  : 'EMS access is required before devices can enroll.'
              }
            />
          ) : (
            <DataTable
              columns={columns}
              data={filtered}
              onRowClick={(row) => {
                setSelectedDevice(row);
                setDrawerOpen(true);
              }}
            />
          )}
          <p className="text-xs text-muted-foreground">
            Showing {filtered.length === 0 ? 0 : 1}–{filtered.length} of {filtered.length} device
            {filtered.length === 1 ? '' : 's'}.
          </p>
        </div>
      ) : (
        <div className="space-y-4 rounded-xl border border-border/60 bg-card/40 p-4">
          <ol className="list-decimal space-y-3 pl-5 text-sm text-muted-foreground">
            <li>
              <span className="font-medium text-foreground">Download Agent.</span> Use Download Agent to get the
              IT-approved ZIP package
              {data.configuredAgentVersion ? ` (version ${data.configuredAgentVersion})` : ''}.
            </li>
            <li>
              <span className="font-medium text-foreground">Install Windows Agent.</span> Extract the ZIP, then
              right-click <code>Install_EMS.bat</code> → Run as administrator (Windows 10/11 64-bit).
            </li>
            <li>
              <span className="font-medium text-foreground">Enroll Device.</span> Generate a one-time enrollment ticket
              and paste it when the agent prompts. Sign in with employee code <strong>{data.employeeCode}</strong>.
            </li>
            <li>
              <span className="font-medium text-foreground">Start Monitoring.</span> Keep the agent running during work
              hours. Heartbeat and screenshots update automatically (interval{' '}
              {data.effectiveScreenshotIntervalSeconds}s).
            </li>
          </ol>
          <div className="rounded-lg border border-border/50 bg-muted/20 p-3 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Requirements & troubleshooting</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Windows 10/11 64-bit recommended.</li>
              <li>Company network access to EMS Master is required for enrollment and heartbeats.</li>
              <li>Download alone does not register a device — enrollment and heartbeat must succeed.</li>
              <li>If enrollment fails, generate a fresh ticket and retry. Expired tickets cannot be reused.</li>
              <li>If this page shows Unavailable, EMS Master may be offline — refresh after connectivity returns.</li>
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={!canAct || !data.installerAvailable || download.isPending} onClick={() => download.mutate()}>
              <Download className="size-3.5" aria-hidden />
              Download Agent
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setDrawerOpen(true)}>
              <BookOpen className="size-3.5" aria-hidden />
              Open configuration
            </Button>
          </div>
        </div>
      )}

      <Sheet
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) setSelectedDevice(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Settings2 className="size-4" aria-hidden />
              EMS Configuration
            </SheetTitle>
            <SheetDescription>Your assigned EMS monitoring policy and settings.</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-5">
            <section className="space-y-3 rounded-lg border border-border/60 p-3">
              <p className="text-sm font-medium">Monitoring Policy</p>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">Screenshot Interval</span>
                <Badge className="border border-emerald-500/30 bg-emerald-600/20 text-emerald-700 dark:text-emerald-300">
                  {data.policy.screenshotIntervalLabel}
                </Badge>
              </div>
              {(
                [
                  ['Activity Tracking', data.policy.activityTracking],
                  ['Application Usage', data.policy.applicationUsage],
                  ['Website Usage', data.policy.websiteUsage],
                ] as const
              ).map(([label, on]) => (
                <div key={label} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">{label}</span>
                  <Switch checked={on} disabled aria-label={label} />
                </div>
              ))}
              <p className="text-xs text-muted-foreground">Read-only. HR controls monitoring policy.</p>
            </section>

            <section className="space-y-3 rounded-lg border border-border/60 p-3">
              <p className="text-sm font-medium">Enrollment Details</p>
              {data.enrollment.ticketStatus === 'NotGenerated' && !freshTicket ? (
                <p className="text-sm text-muted-foreground">{data.enrollment.guidance}</p>
              ) : (
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Enrollment Ticket</dt>
                    <dd className="flex items-center gap-1 font-mono text-xs">
                      {freshTicket ? (
                        <>
                          <span className="max-w-[12rem] truncate">{freshTicket}</span>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-7"
                            onClick={async () => {
                              await navigator.clipboard.writeText(freshTicket);
                              toast.success('Ticket copied');
                            }}
                          >
                            <Copy className="size-3.5" aria-hidden />
                          </Button>
                        </>
                      ) : (
                        data.enrollment.maskedTicketId || '—'
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Status</dt>
                    <dd>
                      <Badge variant="outline">{statusLabel(data.enrollment.ticketStatus)}</Badge>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Generated On</dt>
                    <dd>{formatWhen(data.enrollment.generatedAtUtc)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Expires On</dt>
                    <dd>{formatWhen(data.enrollment.expiresAtUtc)}</dd>
                  </div>
                </dl>
              )}
              {freshTicket ? (
                <p className="text-xs text-amber-800 dark:text-amber-200">
                  Copy this ticket now. It is shown only once and is never stored in the browser after you leave this
                  page.
                </p>
              ) : null}
            </section>

            {selectedDevice ? (
              <section className="space-y-2 rounded-lg border border-border/60 p-3 text-sm">
                <p className="font-medium">Selected device</p>
                <p>{selectedDevice.machineName || `Device ${selectedDevice.deviceId}`}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedDevice.osVersion || 'OS unknown'} · Agent {selectedDevice.agentVersion || '—'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <EnrollmentPill status={selectedDevice.enrollmentStatus} />
                  <AgentStatusCell status={selectedDevice.agentStatus} />
                </div>
                <p className="text-xs text-muted-foreground">Heartbeat {formatWhen(selectedDevice.lastHeartbeatUtc)}</p>
              </section>
            ) : null}

            <section className="space-y-2">
              <p className="text-sm font-medium">Quick Actions</p>
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!canAct || !data.installerAvailable || download.isPending}
                  onClick={() => download.mutate()}
                >
                  <Download className="size-3.5" aria-hidden />
                  Download Agent
                </Button>
                <Button type="button" variant="outline" onClick={() => setTab('guide')}>
                  <BookOpen className="size-3.5" aria-hidden />
                  View Installation Guide
                </Button>
                <Button type="button" variant="outline" onClick={() => void overview.refetch()}>
                  <Activity className="size-3.5" aria-hidden />
                  Refresh Device Status
                </Button>
                {canAct ? (
                  <Button type="button" disabled={mint.isPending} onClick={() => mint.mutate()}>
                    <Ticket className="size-3.5" aria-hidden />
                    Generate Enrollment Ticket
                  </Button>
                ) : null}
              </div>
            </section>

            <p className="flex gap-2 text-xs text-muted-foreground">
              <Monitor className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              Screenshots and telemetry go to EMS Master. HRMS only shows your authorized status.
            </p>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </div>
  );
}
