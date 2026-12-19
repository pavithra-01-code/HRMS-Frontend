import { Loader2 } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';
import { formatTimeAgo } from '@/utils/date/formatDate';

import {
  AUTH_METHOD_LABELS,
  CONNECTION_STATUS_META,
  CONNECTOR_CATEGORY_META,
} from '../constants/integrations.constants';
import type { Connector } from '../types/integrations.types';
import { isConnected } from '../utils/integrationStats';

export function ConnectorLogo({
  connector,
  className,
}: {
  connector: Pick<Connector, 'initials' | 'category'>;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold tracking-tight',
        TONE_STYLES[CONNECTOR_CATEGORY_META[connector.category].tone].soft,
        className,
      )}
    >
      {connector.initials}
    </span>
  );
}

interface ConnectorCardProps {
  connector: Connector;
  canManage: boolean;
  onOpen: (connector: Connector) => void;
}

export function ConnectorCard({ connector, canManage, onOpen }: ConnectorCardProps) {
  const format = useFormatters();
  const status = CONNECTION_STATUS_META[connector.status];
  const connected = isConnected(connector);

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-xl border p-4',
        connector.status === 'ERROR' && 'border-destructive/40',
      )}
    >
      <div className="flex items-start gap-3">
        <ConnectorLogo connector={connector} />
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-[13px] font-semibold">{connector.name}</h4>
          <p className="truncate text-xs text-muted-foreground">{connector.vendor}</p>
        </div>
        <StatusBadge tone={status.tone} label={status.label} className="shrink-0" />
      </div>
      <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{connector.description}</p>
      {connector.status === 'ERROR' && connector.errorMessage && (
        <p className="mt-2 line-clamp-2 text-xs text-destructive">{connector.errorMessage}</p>
      )}
      <div className="mt-auto flex items-end justify-between gap-2 pt-4">
        <div className="min-w-0 text-xs text-muted-foreground">
          {connected ? (
            <>
              <p className="flex items-center gap-1 truncate">
                {connector.status === 'SYNCING' ? (
                  <>
                    <Loader2 className="size-3 animate-spin" aria-hidden />
                    Sync in progress
                  </>
                ) : connector.lastSyncAt ? (
                  `Synced ${formatTimeAgo(connector.lastSyncAt)}`
                ) : (
                  'Not synced yet'
                )}
              </p>
              <p className="truncate tabular-nums">
                {format.number(connector.recordsSynced)} {connector.recordLabel}
              </p>
            </>
          ) : (
            <p className="truncate">{AUTH_METHOD_LABELS[connector.authMethod]}</p>
          )}
        </div>
        {(connected || canManage) && (
          <Button
            size="sm"
            variant={connected ? 'outline' : 'default'}
            className="shrink-0"
            onClick={() => onOpen(connector)}
            aria-label={`${connected ? 'Manage' : 'Connect'} ${connector.name}`}
          >
            {connected ? 'Manage' : 'Connect'}
          </Button>
        )}
      </div>
    </div>
  );
}
