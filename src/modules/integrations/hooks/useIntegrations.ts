import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { SYNC_FREQUENCY_LABELS, type SyncFrequency } from '../constants/integrations.constants';
import { integrationsKeys, integrationsQueries } from '../queries/integrations.queries';
import { integrationsService } from '../services/integrations.service';
import type {
  ConnectPayload,
  Connector,
  NewWebhookPayload,
  WebhookEndpoint,
} from '../types/integrations.types';

export function useIntegrationsOverview() {
  return useQuery(integrationsQueries.overview());
}

function useInvalidateIntegrations() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: integrationsKeys.all });
}

export function useConnectIntegration() {
  const invalidate = useInvalidateIntegrations();
  return useApiMutation<Connector, ConnectPayload & { connector: Connector }>({
    mutationFn: ({ connector, ...payload }) => integrationsService.connect(connector.id, payload),
    successMessage: (connector) => `${connector.name} connected · first sync started`,
    errorTitle: 'Could not connect',
    onSuccess: invalidate,
  });
}

export function useUpdateSyncFrequency() {
  const invalidate = useInvalidateIntegrations();
  return useApiMutation<Connector, { connector: Connector; syncFrequency: SyncFrequency }>({
    mutationFn: ({ connector, syncFrequency }) =>
      integrationsService.updateConnection(connector.id, { syncFrequency }),
    successMessage: (connector) =>
      `${connector.name} now syncs: ${SYNC_FREQUENCY_LABELS[connector.syncFrequency].toLowerCase()}`,
    errorTitle: 'Could not change the sync frequency',
    onSuccess: invalidate,
  });
}

export function useDisconnectIntegration() {
  const invalidate = useInvalidateIntegrations();
  return useApiMutation<Connector, Connector>({
    mutationFn: (connector) => integrationsService.disconnect(connector.id),
    successMessage: (connector) => `${connector.name} disconnected`,
    errorTitle: 'Could not disconnect',
    onSuccess: invalidate,
  });
}

export function useSyncNow() {
  const invalidate = useInvalidateIntegrations();
  return useApiMutation<Connector, Connector>({
    mutationFn: (connector) => integrationsService.sync(connector.id),
    successMessage: (connector) => `${connector.name} sync started`,
    errorTitle: 'Could not start the sync',
    onSuccess: invalidate,
  });
}

export function useAddWebhook() {
  const invalidate = useInvalidateIntegrations();
  return useApiMutation<WebhookEndpoint, NewWebhookPayload>({
    mutationFn: integrationsService.addWebhook,
    successMessage: (webhook) =>
      `Webhook added for ${webhook.events.length} ${webhook.events.length === 1 ? 'event' : 'events'}`,
    errorTitle: 'Could not add the webhook',
    onSuccess: invalidate,
  });
}

export function useToggleWebhook() {
  const invalidate = useInvalidateIntegrations();
  return useApiMutation<WebhookEndpoint, WebhookEndpoint>({
    mutationFn: (webhook) =>
      integrationsService.setWebhookState(webhook.id, { active: webhook.status === 'PAUSED' }),
    successMessage: (webhook) =>
      webhook.status === 'PAUSED' ? 'Webhook paused' : 'Webhook deliveries resumed',
    errorTitle: 'Could not update the webhook',
    onSuccess: invalidate,
  });
}

export function useDeleteWebhook() {
  const invalidate = useInvalidateIntegrations();
  return useApiMutation<undefined, WebhookEndpoint>({
    mutationFn: (webhook) => integrationsService.deleteWebhook(webhook.id),
    successMessage: 'Webhook removed',
    errorTitle: 'Could not remove the webhook',
    onSuccess: invalidate,
  });
}
