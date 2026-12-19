import { Activity, CircleX, Plug, Webhook } from 'lucide-react';
import { useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';

import { AddWebhookDialog } from '../components/AddWebhookDialog';
import { ApiAndWebhooksCard } from '../components/ApiAndWebhooksCard';
import { ConnectDialog } from '../components/ConnectDialog';
import { ConnectorCatalogue } from '../components/ConnectorCatalogue';
import { ConnectorSheet } from '../components/ConnectorSheet';
import {
  API_QUOTA_WARNING_PERCENT,
  INTEGRATIONS_ROUTES,
  SYNC_ERROR_WINDOW_HOURS,
} from '../constants/integrations.constants';
import { useIntegrationsOverview } from '../hooks/useIntegrations';
import type { Connector } from '../types/integrations.types';
import { isConnected, quotaPercent, recentSyncFailures } from '../utils/integrationStats';

/** SA-4: third-party connectors with sync health, plus API keys and webhooks. */
export default function IntegrationsHubPage() {
  const title = useNavItemLabel(INTEGRATIONS_ROUTES.hub, 'Integrations Hub');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.INTEGRATION.MANAGE);
  const overview = useIntegrationsOverview();
  const [openId, setOpenId] = useState<string | null>(null);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [addingWebhook, setAddingWebhook] = useState(false);

  const connectors = overview.data?.connectors ?? [];
  const webhooks = overview.data?.webhooks ?? [];
  const apiUsage = overview.data?.apiUsage ?? { callsToday: 0, dailyQuota: 0 };
  const open = connectors.find((item) => item.id === openId) ?? null;
  const connecting = connectors.find((item) => item.id === connectingId) ?? null;

  const connected = connectors.filter(isConnected);
  const syncing = connectors.filter((item) => item.status === 'SYNCING').length;
  const failing = connectors.filter((item) => item.status === 'ERROR').length;
  const { failures, affected } = recentSyncFailures(
    connectors,
    SYNC_ERROR_WINDOW_HOURS,
    new Date(),
  );
  const quota = quotaPercent(apiUsage);
  const activeWebhooks = webhooks.filter((item) => item.status !== 'PAUSED').length;
  const failingWebhooks = webhooks.filter((item) => item.status === 'FAILING').length;

  const onOpen = (connector: Connector) =>
    isConnected(connector) ? setOpenId(connector.id) : setConnectingId(connector.id);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Connect the HRMS to messaging, identity, banks, accounting and government portals, and keep every sync healthy."
      />

      <StatGrid>
        <KpiCard
          label="Connected"
          value={String(connected.length)}
          suffix={`/ ${connectors.length}`}
          icon={Plug}
          tone="primary"
          footnote={`${syncing} syncing now · ${failing} need attention`}
        />
        <KpiCard
          label={`Sync errors (${SYNC_ERROR_WINDOW_HOURS}h)`}
          value={String(failures)}
          icon={CircleX}
          tone={failures ? 'danger' : 'success'}
          footnote={
            failures
              ? `Across ${affected} ${affected === 1 ? 'connector' : 'connectors'}`
              : 'Every sync succeeded'
          }
        />
        <KpiCard
          label="API calls today"
          value={format.number(apiUsage.callsToday)}
          icon={Activity}
          tone={quota >= API_QUOTA_WARNING_PERCENT ? 'warning' : 'info'}
          footnote={`${quota}% of the ${format.number(apiUsage.dailyQuota)} daily quota`}
        />
        <KpiCard
          label="Webhooks active"
          value={String(activeWebhooks)}
          suffix={`/ ${webhooks.length}`}
          icon={Webhook}
          tone={failingWebhooks ? 'warning' : 'success'}
          footnote={
            failingWebhooks
              ? `${failingWebhooks} failing ${failingWebhooks === 1 ? 'delivery' : 'deliveries'}`
              : 'All deliveries healthy'
          }
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <>
            <ConnectorCatalogue
              connectors={loaded.connectors}
              canManage={canManage}
              onOpen={onOpen}
            />
            <ApiAndWebhooksCard
              apiKeys={loaded.apiKeys}
              apiUsage={loaded.apiUsage}
              webhooks={loaded.webhooks}
              canManage={canManage}
              onAddWebhook={() => setAddingWebhook(true)}
            />
          </>
        )}
      </QueryState>

      <ConnectorSheet
        connector={open}
        canManage={canManage}
        onOpenChange={(next) => !next && setOpenId(null)}
        onReconnect={(connector) => setConnectingId(connector.id)}
      />
      <ConnectDialog
        connector={connecting}
        onOpenChange={(next) => !next && setConnectingId(null)}
      />
      <AddWebhookDialog open={addingWebhook} onOpenChange={setAddingWebhook} />
    </PageTransition>
  );
}
