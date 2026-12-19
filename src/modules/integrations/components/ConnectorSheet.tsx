import {
  CircleAlert,
  CircleCheck,
  CircleX,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Unplug,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';

import { DetailList } from '@/components/common/DetailList';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';
import { formatTimeAgo } from '@/utils/date/formatDate';

import {
  AUTH_METHOD_LABELS,
  CONNECTION_STATUS_META,
  CONNECTOR_CATEGORY_META,
  SYNC_FREQUENCY_OPTIONS,
  SYNC_RESULT_META,
  type SyncFrequency,
  type SyncResult,
} from '../constants/integrations.constants';
import {
  useDisconnectIntegration,
  useSyncNow,
  useUpdateSyncFrequency,
} from '../hooks/useIntegrations';
import type { Connector } from '../types/integrations.types';
import { syncSuccessRate } from '../utils/integrationStats';

import { ConnectorLogo } from './ConnectorCard';

const RESULT_ICONS: Record<SyncResult, { icon: LucideIcon; className: string }> = {
  SUCCESS: { icon: CircleCheck, className: 'text-success' },
  PARTIAL: { icon: CircleAlert, className: 'text-warning' },
  FAILED: { icon: CircleX, className: 'text-destructive' },
};

interface ConnectorSheetProps {
  connector: Connector | null;
  canManage: boolean;
  onOpenChange: (open: boolean) => void;
  onReconnect: (connector: Connector) => void;
}

export function ConnectorSheet({
  connector,
  canManage,
  onOpenChange,
  onReconnect,
}: ConnectorSheetProps) {
  const format = useFormatters();
  const syncNow = useSyncNow();
  const updateFrequency = useUpdateSyncFrequency();
  const disconnect = useDisconnectIntegration();
  const [confirming, setConfirming] = useState(false);
  const syncing = connector?.status === 'SYNCING';

  return (
    <>
      <SideSheet
        open={connector !== null}
        onOpenChange={onOpenChange}
        width="lg"
        title={connector?.name}
        description={connector?.description}
        header={
          connector && (
            <div className="flex items-center gap-3">
              <ConnectorLogo connector={connector} />
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge
                  tone={CONNECTION_STATUS_META[connector.status].tone}
                  label={CONNECTION_STATUS_META[connector.status].label}
                />
                <StatusBadge
                  tone="neutral"
                  label={CONNECTOR_CATEGORY_META[connector.category].label}
                  dot={false}
                />
              </div>
            </div>
          )
        }
        footer={
          connector &&
          canManage && (
            <>
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => setConfirming(true)}
              >
                <Unplug aria-hidden />
                Disconnect
              </Button>
              {connector.status === 'ERROR' && (
                <Button variant="outline" onClick={() => onReconnect(connector)}>
                  <KeyRound aria-hidden />
                  Reconnect
                </Button>
              )}
              <Button
                disabled={syncing || syncNow.isPending}
                onClick={() => syncNow.mutate(connector)}
              >
                {syncing || syncNow.isPending ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <RefreshCw aria-hidden />
                )}
                {syncing ? 'Syncing…' : 'Sync now'}
              </Button>
            </>
          )
        }
      >
        {connector && (
          <>
            {connector.status === 'ERROR' && connector.errorMessage && (
              <div
                role="alert"
                className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-[13px]"
              >
                <CircleX className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                <div className="min-w-0 space-y-1">
                  <p className="font-medium text-destructive">Last sync failed</p>
                  <p className="text-muted-foreground">{connector.errorMessage}</p>
                </div>
              </div>
            )}

            <DetailList
              items={[
                { label: 'Connected by', value: connector.connectedBy },
                {
                  label: 'Connected since',
                  value: connector.connectedSince && format.date(connector.connectedSince),
                },
                {
                  label: 'Last sync',
                  value: syncing
                    ? `In progress, started ${formatTimeAgo(connector.syncStartedAt)}`
                    : connector.lastSyncAt &&
                      `${format.dateTime(connector.lastSyncAt)} (${formatTimeAgo(connector.lastSyncAt)})`,
                },
                {
                  label: 'Records synced',
                  value: `${format.number(connector.recordsSynced)} ${connector.recordLabel}`,
                },
                { label: 'Authentication', value: AUTH_METHOD_LABELS[connector.authMethod] },
                {
                  label: 'Success rate',
                  value: connector.syncLog.length
                    ? `${syncSuccessRate(connector)}% of the last ${connector.syncLog.length} syncs`
                    : undefined,
                },
                ...connector.configFields.map((field) => ({
                  label: field.label,
                  value: connector.config[field.key],
                })),
              ]}
            />

            <SheetSection title="Sync frequency">
              <Select
                value={connector.syncFrequency}
                disabled={!canManage || updateFrequency.isPending}
                onValueChange={(value) =>
                  updateFrequency.mutate({ connector, syncFrequency: value as SyncFrequency })
                }
              >
                <SelectTrigger className="w-full sm:w-72" aria-label="Sync frequency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SYNC_FREQUENCY_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SheetSection>

            <SheetSection title="Access granted">
              <div className="flex flex-wrap gap-1.5">
                {connector.scopes.map((scope) => (
                  <Badge key={scope} variant="secondary" className="font-mono text-[11px]">
                    {scope}
                  </Badge>
                ))}
              </div>
              <p className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                <ShieldCheck className="mt-px size-4 shrink-0 text-success" aria-hidden />
                Credentials are exchanged via OAuth or stored on the server. They are never shown or
                entered in the browser.
              </p>
            </SheetSection>

            <SheetSection title="Recent syncs">
              {connector.syncLog.length === 0 ? (
                <EmptyState
                  title="No syncs yet"
                  description="The first sync runs right after connecting."
                />
              ) : (
                <ol className="divide-y rounded-xl border">
                  {connector.syncLog.map((entry) => {
                    const { icon: Icon, className } = RESULT_ICONS[entry.result];
                    return (
                      <li key={entry.id} className="flex items-start gap-3 p-3">
                        <Icon className={cn('mt-0.5 size-4 shrink-0', className)} aria-hidden />
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px]">
                            <span className="sr-only">
                              {SYNC_RESULT_META[entry.result].label}:{' '}
                            </span>
                            {entry.message}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format.dateTime(entry.at)} · {format.number(entry.records)}{' '}
                            {connector.recordLabel} · {entry.durationSeconds}s
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </SheetSection>
          </>
        )}
      </SideSheet>

      <ConfirmDialog
        open={confirming && connector !== null}
        onOpenChange={setConfirming}
        title={`Disconnect ${connector?.name ?? ''}?`}
        description="Syncing stops straight away and the stored credentials are revoked on the server. Data already synced stays in the HRMS. You can connect again at any time."
        confirmLabel="Disconnect"
        destructive
        onConfirm={async () => {
          if (!connector) return;
          await disconnect.mutateAsync(connector);
          onOpenChange(false);
        }}
      />
    </>
  );
}
