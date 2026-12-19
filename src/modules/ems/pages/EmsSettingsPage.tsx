import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  CircleAlert,
  CircleCheck,
  CircleOff,
  Download,
  Eye,
  FileText,
  HeartPulse,
  Lock,
  Monitor,
  RefreshCw,
  Save,
  Server,
  Shield,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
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
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useSubtabSwitches } from '@/hooks/modules/useSubtabSwitches';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { dashTile } from '@/roles/common/dashboardSurfaces';
import { getErrorMessage, normalizeApiError } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

import {
  downloadEmsBridgeAgent,
  getEmsBridgeSettingsHealth,
  testEmsBridgeConnection,
  type EmsBridgeSettingsHealth,
} from '../api/emsBridge.api';
import {
  getEmsSettings,
  saveEmsSettings,
  type EmsSettings,
  type EmsVisibilityGrant,
} from '../api/ems.api';
import { useEmsMenuStore } from '../emsMenuStore';

type SettingsTab =
  'general' | 'agent' | 'enrollment' | 'monitoring' | 'visibility' | 'retention' | 'health';

const TABS: { id: SettingsTab; label: string; icon: LucideIcon }[] = [
  { id: 'general', label: 'General', icon: Server },
  { id: 'agent', label: 'Agent Configuration', icon: Monitor },
  { id: 'enrollment', label: 'Enrollment', icon: Shield },
  { id: 'monitoring', label: 'Monitoring Policy', icon: Activity },
  { id: 'visibility', label: 'Who Can See', icon: Eye },
  { id: 'retention', label: 'Data Retention', icon: Trash2 },
  { id: 'health', label: 'Integration Health', icon: HeartPulse },
];

const SCREENSHOT_INTERVAL_OPTIONS = [
  { label: '2 Minutes', seconds: 120 },
  { label: '5 Minutes', seconds: 300 },
  { label: '10 Minutes', seconds: 600 },
  { label: '15 Minutes', seconds: 900 },
];

const SCREENSHOTS_PER_INTERVAL_OPTIONS = [1, 2, 3, 4, 5];

const VISIBILITY_ROLES: { key: string; label: string; scope: string; locked?: boolean }[] = [
  { key: 'SUPER_ADMIN', label: 'Super Admin', scope: 'Entire company', locked: true },
  { key: 'HR_ADMIN', label: 'HR', scope: 'Entire company' },
  { key: 'MANAGER', label: 'Manager', scope: 'Own team only' },
  { key: 'EMPLOYEE', label: 'Employee', scope: 'Self only' },
];

const VISIBILITY_FEATURES: { key: string; label: string }[] = [
  { key: 'Screenshots', label: 'Screenshots' },
  { key: 'AppUsage', label: 'App / Website usage' },
  { key: 'Reports', label: 'Reports' },
];

function visibilityEnabled(
  grants: EmsVisibilityGrant[] | undefined,
  roleKey: string,
  featureKey: string,
) {
  const match = grants?.find(
    (g) =>
      g.roleKey.toUpperCase() === roleKey.toUpperCase() &&
      g.featureKey.toLowerCase() === featureKey.toLowerCase(),
  );
  return match?.isEnabled ?? roleKey === 'SUPER_ADMIN';
}

const RETENTION_OPTIONS = [30, 60, 90, 180, 365];

const PAGE_TITLE = 'EMS Settings';
const PAGE_DESCRIPTION =
  'Configure EMS integration, agent, monitoring, enrollment and data policies.';

function SettingsSkeleton() {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-64 animate-pulse rounded-xl border border-border/60 bg-muted/40"
        />
      ))}
    </div>
  );
}

/** Titled settings card: icon, title, short description, rows, optional stat footer. */
function SettingsCard({
  title,
  description,
  icon: Icon,
  action,
  children,
  footer,
}: {
  title: string;
  description?: string;
  icon: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Card className={cn(dashTile, 'gap-0 overflow-hidden py-0')}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/50 px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold">{title}</h2>
            {description ? (
              <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>
            ) : null}
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>
      <div className="divide-y divide-border/50 px-5">{children}</div>
      {footer ? <div className="border-t border-border/50 bg-muted/25">{footer}</div> : null}
    </Card>
  );
}

/** One setting: name and hint on the left, its control or value on the right. */
function SettingRow({
  label,
  hint,
  children,
  stacked = false,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  /** Put the control under the label (wide controls such as a table or text box). */
  stacked?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex gap-3 py-3.5',
        stacked ? 'flex-col' : 'flex-col sm:flex-row sm:items-center sm:justify-between',
      )}
    >
      <div className="min-w-0 sm:max-w-md">
        <p className="text-sm font-medium">{label}</p>
        {hint ? (
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>
        ) : null}
      </div>
      <div className={cn('min-w-0', stacked ? 'w-full' : 'shrink-0 sm:text-right')}>{children}</div>
    </div>
  );
}

type Tone = 'success' | 'danger' | 'muted' | 'info';

const TONE_CLASS: Record<Tone, string> = {
  success: 'border-success/30 bg-success/10 text-success',
  danger: 'border-destructive/30 bg-destructive/10 text-destructive',
  muted: 'border-border bg-muted/50 text-muted-foreground',
  info: 'border-primary/30 bg-primary/10 text-primary',
};

/** Small status pill for read-only values (fixed, unsupported, connected …). */
function Tag({
  tone = 'muted',
  icon: Icon,
  children,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASS[tone],
      )}
    >
      {Icon ? <Icon className="size-3.5" aria-hidden /> : null}
      {children}
    </span>
  );
}

function Value({ children }: { children: ReactNode }) {
  return <span className="text-sm font-semibold tabular-nums">{children}</span>;
}

function VersionChip({ version }: { version?: string | null }) {
  if (!version) return <Value>—</Value>;
  return (
    <code className="rounded-md border border-border bg-muted/40 px-2 py-0.5 font-mono text-xs font-semibold">
      v{version.replace(/^v/i, '')}
    </code>
  );
}

/** Footer row of small figures (health, last check, latency …). */
function StatStrip({
  items,
}: {
  items: { label: string; value: ReactNode; tone?: 'success' | 'danger' }[];
}) {
  return (
    <dl className="grid grid-cols-1 divide-y divide-border/50 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      {items.map((item) => (
        <div key={item.label} className="px-5 py-3">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd
            className={cn(
              'mt-1 text-sm font-semibold tabular-nums',
              item.tone === 'success' && 'text-success',
              item.tone === 'danger' && 'text-destructive',
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function formatCheckedAt(iso?: string | null) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

export function EmsSettingsPage() {
  usePageTitle(PAGE_TITLE);
  const queryClient = useQueryClient();
  const resetMenu = useEmsMenuStore((state) => state.reset);
  const [tab, setTab] = useState<SettingsTab>('general');
  // Tabs switched off in Access Control → Modules are hidden; fall back to the first one left.
  const subtabs = useSubtabSwitches('ems.settings');
  const visibleTabs = TABS.filter((item) => subtabs.isOn(item.id));
  const activeTab: SettingsTab | undefined = visibleTabs.some((item) => item.id === tab)
    ? tab
    : visibleTabs[0]?.id;
  const [draft, setDraft] = useState<EmsSettings | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [health, setHealth] = useState<EmsBridgeSettingsHealth | null>(null);

  const bridgeHealth = useQuery({
    queryKey: ['ems-bridge', 'settings-health'],
    queryFn: getEmsBridgeSettingsHealth,
    retry: false,
  });

  const settings = useQuery({
    queryKey: ['ems', 'settings'],
    queryFn: getEmsSettings,
    retry: (count, error) => normalizeApiError(error).status !== 403 && count < 1,
  });

  useEffect(() => {
    if (bridgeHealth.data) setHealth(bridgeHealth.data);
  }, [bridgeHealth.data]);

  useEffect(() => {
    if (!settings.data) return;
    const next = structuredClone(settings.data);
    if (!next.policy.screenshotsPerInterval || next.policy.screenshotsPerInterval < 1) {
      next.policy.screenshotsPerInterval = 5;
    }
    if (!next.visibilityGrants) next.visibilityGrants = [];
    setDraft(next);
  }, [settings.data]);

  const save = useMutation({
    mutationFn: saveEmsSettings,
    onSuccess: async (next) => {
      setDraft(next);
      setConfirmSave(false);
      resetMenu();
      await queryClient.invalidateQueries({ queryKey: ['ems'] });
      toast.success('EMS settings saved');
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const testConnection = useMutation({
    mutationFn: testEmsBridgeConnection,
    onSuccess: (next) => {
      setHealth(next);
      const status = next.emsMasterHealth?.status?.toLowerCase();
      if (next.emsMasterHealth?.reachable) {
        toast.success(
          status === 'native'
            ? 'EMS native ingest is healthy'
            : 'EMS integration is reachable',
        );
      } else {
        toast.error(next.emsMasterHealth?.detail || 'EMS integration is unreachable');
      }
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const downloadInstaller = useMutation({
    mutationFn: () => downloadEmsBridgeAgent('ems-agent-installer'),
    onSuccess: () => toast.success('Installer download started'),
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const caps = health?.capabilities;
  const probe = health?.emsMasterHealth;
  const online = Boolean(health?.integrationEnabled && probe?.reachable);
  const baseUrl = health?.emsMasterBaseUrl?.trim() || '';

  const screenshotInterval = useMemo(() => {
    const seconds = draft?.policy.screenshotIntervalSeconds ?? 120;
    const match = SCREENSHOT_INTERVAL_OPTIONS.find((item) => item.seconds === seconds);
    return match?.seconds ?? seconds;
  }, [draft?.policy.screenshotIntervalSeconds]);

  const idleMinutes = Math.max(1, Math.round((draft?.policy.idleThresholdSeconds ?? 300) / 60));

  // Each tab shows its own card; General shows only the server connection.
  const showCard = (section: SettingsTab) => activeTab === section;

  if (bridgeHealth.isPending || settings.isPending) {
    return (
      <div className="space-y-5">
        <PageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
        <SettingsSkeleton />
      </div>
    );
  }

  if (bridgeHealth.isError && settings.isError) {
    return (
      <div className="space-y-5">
        <PageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
        <ErrorState
          error={normalizeApiError(bridgeHealth.error ?? settings.error)}
          onRetry={() => {
            void bridgeHealth.refetch();
            void settings.refetch();
          }}
        />
      </div>
    );
  }

  const connectionTag = online ? (
    <Tag tone="success" icon={CircleCheck}>
      Connected
    </Tag>
  ) : health?.integrationEnabled ? (
    <Tag tone="danger" icon={CircleAlert}>
      Unreachable
    </Tag>
  ) : (
    <Tag icon={CircleOff}>Disabled</Tag>
  );

  const refreshButton = (label: string) => (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="gap-1.5"
      disabled={testConnection.isPending}
      onClick={() => testConnection.mutate()}
    >
      <RefreshCw
        className={cn('size-3.5', testConnection.isPending && 'animate-spin')}
        aria-hidden
      />
      {label}
    </Button>
  );

  const editable = Boolean(draft?.canEdit);

  return (
    <div className="space-y-5">
      <PageHeader
        title={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        actions={
          editable ? (
            <Button
              type="button"
              className="gap-1.5"
              disabled={save.isPending || !draft}
              onClick={() => setConfirmSave(true)}
            >
              <Save className="size-3.5" aria-hidden />
              {save.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          ) : null
        }
      />

      <Tabs value={activeTab ?? ''} onValueChange={(value) => setTab(value as SettingsTab)}>
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1">
          {visibleTabs.map((item) => (
            <TabsTrigger key={item.id} value={item.id} className="flex-none gap-1.5 px-3 py-1.5">
              <item.icon className="size-3.5" aria-hidden />
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {visibleTabs.length === 0 ? (
        <EmptyState
          title="All settings tabs are turned off"
          description="Turn them back on in Access Control → Modules → EMS → Settings."
        />
      ) : null}

      {!editable && draft ? (
        <p className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-4 py-2.5 text-sm text-muted-foreground">
          <Lock className="size-4 shrink-0" aria-hidden />
          You can view these settings. Only HR and Super Admin can change them.
        </p>
      ) : null}

      <div className="grid items-start gap-4">
        {showCard('general') ? (
          <SettingsCard
            title="EMS Server Configuration"
            description="Connection between HRMS and the EMS Master service."
            icon={Server}
            action={refreshButton('Test Connection')}
            footer={
              <StatStrip
                items={[
                  {
                    label: 'API Health',
                    value: online
                      ? 'Healthy'
                      : health?.integrationEnabled
                        ? 'Unreachable'
                        : 'Disabled',
                    tone: online ? 'success' : 'danger',
                  },
                  { label: 'Last Checked', value: formatCheckedAt(probe?.checkedAtUtc) },
                  {
                    label: 'Response Time',
                    value:
                      probe?.latencyMilliseconds != null ? `${probe.latencyMilliseconds} ms` : '—',
                    tone: online ? 'success' : undefined,
                  },
                ]}
              />
            }
          >
            <SettingRow
              label="EMS Server URL"
              hint={
                health?.nativeAgentIngestEnabled ? (
                  <>
                    Agent ingest mode: {health.ingestMode ?? 'Dual'} (HRMS /api/v1/agent). Master URL
                    is an optional cutover endpoint.
                  </>
                ) : (
                  <>
                    Filled from HRMS <code className="font-mono">EmsMaster:BaseUrl</code>. API keys
                    are never shown in the browser.
                  </>
                )
              }
              stacked
            >
              <Input
                value={baseUrl || 'Not configured'}
                readOnly
                aria-label="EMS Server URL"
                className="bg-muted/30 font-mono text-[13px]"
              />
            </SettingRow>
            <SettingRow label="Connection Status" hint="Result of the last health check.">
              {connectionTag}
            </SettingRow>
          </SettingsCard>
        ) : null}

        {showCard('agent') ? (
          <SettingsCard
            title="Agent Configuration"
            description="Desktop agent version and installer for employee devices."
            icon={Monitor}
          >
            <SettingRow label="Approved Agent Version" hint="Version devices are expected to run.">
              <VersionChip version={health?.configuredAgentVersion} />
            </SettingRow>
            <SettingRow label="Configured Release" hint="Release published to the installer.">
              <VersionChip version={health?.configuredAgentVersion} />
            </SettingRow>
            <SettingRow label="Installer" hint="Windows installer for the EMS agent.">
              {health?.agentInstallerConfigured ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  disabled={downloadInstaller.isPending}
                  onClick={() => downloadInstaller.mutate()}
                >
                  <Download className="size-3.5" aria-hidden />
                  {downloadInstaller.isPending ? 'Preparing…' : 'Download Installer'}
                </Button>
              ) : (
                <Tag>Not configured on the API host</Tag>
              )}
            </SettingRow>
            <SettingRow
              label="Update Policy"
              hint={
                caps?.agentUpdatePolicySupported
                  ? undefined
                  : 'The agent version is set in the HRMS EmsMaster options.'
              }
            >
              {caps?.agentUpdatePolicySupported ? (
                <Tag tone="success">Configurable</Tag>
              ) : (
                <Tag>Not configurable</Tag>
              )}
            </SettingRow>
          </SettingsCard>
        ) : null}

        {showCard('enrollment') ? (
          <SettingsCard
            title="Enrollment Settings"
            description="How employee devices are enrolled into EMS."
            icon={Shield}
          >
            <SettingRow
              label="Ticket Expiry Duration"
              hint={`Default when creating tickets. Each ticket can be set from 1 to ${
                caps?.maxEnrollmentTicketTtlMinutes ?? 1440
              } minutes.`}
            >
              <Value>{caps?.defaultEnrollmentTicketTtlMinutes ?? 60} minutes</Value>
            </SettingRow>
            <SettingRow label="Single-Use Ticket" hint="Allow only one device per redeemed ticket.">
              <Switch
                checked={caps?.enrollmentTicketsAreSingleUse ?? true}
                disabled
                aria-label="Single-use ticket"
              />
            </SettingRow>
            <SettingRow
              label="Device Authorization"
              hint="EMS can require admin authorization after a device enrolls."
            >
              <Switch
                checked={caps?.deviceAuthorizationSupported ?? true}
                disabled
                aria-label="Device authorization"
              />
            </SettingRow>
            <SettingRow
              label="Auto Revoke (Inactive)"
              hint={
                caps?.automaticDeviceRevokeSupported
                  ? undefined
                  : 'Revoke devices manually from Device Management.'
              }
            >
              {caps?.automaticDeviceRevokeSupported ? (
                <Tag tone="success">Enabled</Tag>
              ) : (
                <Tag>Not supported</Tag>
              )}
            </SettingRow>
          </SettingsCard>
        ) : null}

        {showCard('monitoring') ? (
          <SettingsCard
            title="Monitoring Policy"
            description="What the agent collects and how often."
            icon={Activity}
          >
            {!draft ? (
              <EmptyState
                title="Policy unavailable"
                description="Could not load company EMS tracking policy."
              />
            ) : (
              <>
                <SettingRow label="Activity Collection" hint="Track application and website usage.">
                  <Switch
                    checked={draft.policy.enabled}
                    disabled={!draft.canEdit}
                    aria-label="Activity collection"
                    onCheckedChange={(checked) =>
                      setDraft({ ...draft, policy: { ...draft.policy, enabled: checked === true } })
                    }
                  />
                </SettingRow>
                <SettingRow label="Screenshot Interval" hint="How often a capture window starts.">
                  <Select
                    value={String(screenshotInterval)}
                    disabled={!draft.canEdit}
                    onValueChange={(value) =>
                      setDraft({
                        ...draft,
                        policy: { ...draft.policy, screenshotIntervalSeconds: Number(value) },
                      })
                    }
                  >
                    <SelectTrigger className="w-full sm:w-48" aria-label="Screenshot interval">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SCREENSHOT_INTERVAL_OPTIONS.map((option) => (
                        <SelectItem key={option.seconds} value={String(option.seconds)}>
                          {option.label}
                        </SelectItem>
                      ))}
                      {!SCREENSHOT_INTERVAL_OPTIONS.some(
                        (item) => item.seconds === screenshotInterval,
                      ) ? (
                        <SelectItem value={String(screenshotInterval)}>
                          {Math.round(screenshotInterval / 60)} Minutes
                        </SelectItem>
                      ) : null}
                    </SelectContent>
                  </Select>
                </SettingRow>
                <SettingRow
                  label="Screenshots Per Interval"
                  hint="Default is 5 every 5 minutes (about one a minute). The agent picks this up on its next heartbeat."
                >
                  <Select
                    value={String(draft.policy.screenshotsPerInterval ?? 5)}
                    disabled={!draft.canEdit}
                    onValueChange={(value) =>
                      setDraft({
                        ...draft,
                        policy: { ...draft.policy, screenshotsPerInterval: Number(value) },
                      })
                    }
                  >
                    <SelectTrigger className="w-full sm:w-48" aria-label="Screenshots per interval">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SCREENSHOTS_PER_INTERVAL_OPTIONS.map((count) => (
                        <SelectItem key={count} value={String(count)}>
                          {count} screenshot{count === 1 ? '' : 's'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </SettingRow>
                <SettingRow
                  label="Idle Detection"
                  hint="Mark as idle after this long with no activity."
                >
                  <div className="flex items-center gap-2 sm:justify-end">
                    <Input
                      type="number"
                      min={1}
                      value={idleMinutes}
                      disabled={!draft.canEdit}
                      aria-label="Idle detection minutes"
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          policy: {
                            ...draft.policy,
                            idleThresholdSeconds: Math.max(1, Number(event.target.value) || 1) * 60,
                          },
                        })
                      }
                      className="w-24 text-right tabular-nums"
                    />
                    <span className="text-sm text-muted-foreground">minutes</span>
                  </div>
                </SettingRow>
                <SettingRow label="Blur Screenshots" hint="Blur screenshots captured by the agent.">
                  <Switch
                    checked={draft.policy.blurScreenshots}
                    disabled={!draft.canEdit}
                    aria-label="Blur screenshots"
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        policy: { ...draft.policy, blurScreenshots: checked === true },
                      })
                    }
                  />
                </SettingRow>
                <SettingRow
                  label="Capture on Lock / Sleep"
                  hint={
                    caps?.captureOnLockSleepSupported
                      ? undefined
                      : 'Not available in the current EMS Master agent policy.'
                  }
                >
                  {caps?.captureOnLockSleepSupported ? (
                    <Tag tone="success">Configurable</Tag>
                  ) : (
                    <Tag>Not supported</Tag>
                  )}
                </SettingRow>
                <SettingRow
                  label="Employee Privacy Notice"
                  hint="Shown to employees about what EMS monitors."
                  stacked={noticeOpen}
                >
                  <div className={cn('space-y-2', noticeOpen && 'w-full')}>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => setNoticeOpen((v) => !v)}
                    >
                      <FileText className="size-3.5" aria-hidden />
                      {noticeOpen
                        ? 'Hide Notice'
                        : draft.canEdit
                          ? 'View / Edit Notice'
                          : 'View Notice'}
                    </Button>
                    {noticeOpen ? (
                      <Textarea
                        rows={5}
                        value={draft.policy.noticeText ?? ''}
                        disabled={!draft.canEdit}
                        aria-label="Employee privacy notice"
                        onChange={(event) =>
                          setDraft({
                            ...draft,
                            policy: { ...draft.policy, noticeText: event.target.value },
                          })
                        }
                      />
                    ) : null}
                  </div>
                </SettingRow>
              </>
            )}
          </SettingsCard>
        ) : null}

        {showCard('visibility') ? (
          <SettingsCard
            title="Who Can See EMS Data"
            description="Managers see only their reportees; employees see only themselves."
            icon={Eye}
          >
            {!draft ? (
              <EmptyState
                title="Visibility unavailable"
                description="Could not load visibility policy."
              />
            ) : (
              <>
                <div className="py-4">
                  <div className="overflow-x-auto rounded-lg border border-border/60">
                    <table className="w-full min-w-[480px] text-sm">
                      <thead className="bg-muted/40 text-xs text-muted-foreground">
                        <tr className="border-b border-border/60">
                          <th className="px-4 py-2.5 text-left font-medium">Role</th>
                          {VISIBILITY_FEATURES.map((feature) => (
                            <th key={feature.key} className="px-4 py-2.5 text-center font-medium">
                              {feature.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {VISIBILITY_ROLES.map((role) => (
                          <tr key={role.key} className="transition-colors hover:bg-muted/20">
                            <td className="px-4 py-3">
                              <p className="flex items-center gap-1.5 font-medium">
                                {role.label}
                                {role.locked ? (
                                  <Lock
                                    className="size-3 text-muted-foreground"
                                    aria-label="Always on"
                                  />
                                ) : null}
                              </p>
                              <p className="text-xs text-muted-foreground">{role.scope}</p>
                            </td>
                            {VISIBILITY_FEATURES.map((feature) => {
                              const checked = visibilityEnabled(
                                draft.visibilityGrants,
                                role.key,
                                feature.key,
                              );
                              const locked = role.locked === true;
                              return (
                                <td key={feature.key} className="px-4 py-3 text-center">
                                  <Switch
                                    checked={checked}
                                    disabled={!draft.canEdit || locked}
                                    aria-label={`${role.label} ${feature.label}`}
                                    onCheckedChange={(next) => {
                                      const grants = [...(draft.visibilityGrants ?? [])];
                                      const idx = grants.findIndex(
                                        (g) =>
                                          g.roleKey.toUpperCase() === role.key.toUpperCase() &&
                                          g.featureKey.toLowerCase() === feature.key.toLowerCase(),
                                      );
                                      const current = idx >= 0 ? grants[idx] : undefined;
                                      if (current) {
                                        grants[idx] = { ...current, isEnabled: next === true };
                                      } else {
                                        grants.push({
                                          roleKey: role.key,
                                          featureKey: feature.key,
                                          isEnabled: next === true,
                                        });
                                      }
                                      setDraft({ ...draft, visibilityGrants: grants });
                                    }}
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <SettingRow
                  label="Employee Self-View"
                  hint="Employees may open their own EMS page. Also follows the Monitoring Policy."
                >
                  <Switch
                    checked={draft.policy.selfView}
                    disabled={!draft.canEdit}
                    aria-label="Employee self-view"
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        policy: { ...draft.policy, selfView: checked === true },
                      })
                    }
                  />
                </SettingRow>
              </>
            )}
          </SettingsCard>
        ) : null}

        {showCard('retention') ? (
          <SettingsCard
            title="Data Retention"
            description="How long EMS data is kept before cleanup."
            icon={Trash2}
          >
            <SettingRow label="Activity Data Retention" hint="HRMS company policy.">
              {draft ? (
                <Select
                  value={String(draft.policy.retentionDays)}
                  disabled={!draft.canEdit}
                  onValueChange={(value) =>
                    setDraft({
                      ...draft,
                      policy: { ...draft.policy, retentionDays: Number(value) },
                    })
                  }
                >
                  <SelectTrigger className="w-full sm:w-48" aria-label="Activity data retention">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RETENTION_OPTIONS.map((days) => (
                      <SelectItem key={days} value={String(days)}>
                        {days} Days
                      </SelectItem>
                    ))}
                    {!RETENTION_OPTIONS.includes(draft.policy.retentionDays) ? (
                      <SelectItem value={String(draft.policy.retentionDays)}>
                        {draft.policy.retentionDays} Days
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
              ) : (
                <Value>—</Value>
              )}
            </SettingRow>
            <SettingRow label="Screenshot Retention" hint="EMS Master cleanup job.">
              <span className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Value>{caps?.emsMasterScreenshotRetentionDays ?? 30} days</Value>
                <Tag icon={Lock}>Fixed</Tag>
              </span>
            </SettingRow>
            <SettingRow label="Activity Prune" hint="EMS Master cleanup job.">
              <span className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Value>{caps?.emsMasterActivityRetentionDays ?? 90} days</Value>
                <Tag icon={Lock}>Fixed</Tag>
              </span>
            </SettingRow>
            <SettingRow
              label="Audit Log Retention"
              hint={
                caps?.auditLogRetentionConfigurable
                  ? undefined
                  : 'Not available through the current EMS / HRMS settings.'
              }
            >
              {caps?.auditLogRetentionConfigurable ? (
                <Tag tone="success">Configurable</Tag>
              ) : (
                <Tag>Not configurable</Tag>
              )}
            </SettingRow>
            <SettingRow
              label="Automatic Cleanup"
              hint="The EMS Master retention job archives and prunes expired data."
            >
              <Switch checked disabled aria-label="Automatic cleanup" />
            </SettingRow>
          </SettingsCard>
        ) : null}

        {showCard('health') ? (
          <SettingsCard
            title="Integration Health"
            description="Live status of the EMS integration."
            icon={HeartPulse}
            action={refreshButton('Refresh Health')}
            footer={
              <StatStrip
                items={[
                  {
                    label: 'Last Successful Check',
                    value: online ? formatCheckedAt(probe?.checkedAtUtc) : '—',
                  },
                  {
                    label: 'Integration',
                    value: health?.integrationEnabled ? 'Enabled' : 'Disabled',
                  },
                  {
                    label: 'Recent Errors',
                    value: online ? '0' : '1+',
                    tone: online ? 'success' : 'danger',
                  },
                ]}
              />
            }
          >
            <div className="py-4">
              <div
                className={cn(
                  'flex items-start gap-3 rounded-lg border px-4 py-3',
                  online ? TONE_CLASS.success : TONE_CLASS.danger,
                )}
              >
                {online ? (
                  <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
                ) : (
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                )}
                <div className="min-w-0 text-sm">
                  <p className="font-semibold">
                    {online
                      ? 'Integration healthy'
                      : health?.integrationEnabled
                        ? 'Integration issue'
                        : 'Integration disabled'}
                  </p>
                  <p className="mt-0.5 break-words text-foreground/80">
                    {online
                      ? probe?.status?.toLowerCase() === 'native'
                        ? 'Native HRMS agent ingest is online. Application and website usage are recorded in HRMS.'
                        : 'EMS is connected and responding normally.'
                      : health?.integrationEnabled
                        ? (probe?.detail ?? 'EMS is not reachable.')
                        : 'Enable EmsMaster or set EmsAgent:IngestMode to Dual/Native.'}
                  </p>
                </div>
              </div>
            </div>
          </SettingsCard>
        ) : null}
      </div>

      <AlertDialog open={confirmSave} onOpenChange={(open) => !open && setConfirmSave(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Save EMS settings?</AlertDialogTitle>
            <AlertDialogDescription>
              This updates the EMS monitoring and retention policy for this company. Sensitive
              changes are audited.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={save.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={save.isPending || !draft}
              onClick={(event) => {
                // Keep the dialog open until the save finishes; onSuccess closes it.
                event.preventDefault();
                if (draft) save.mutate(draft);
              }}
            >
              {save.isPending ? 'Saving…' : 'Save Changes'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
