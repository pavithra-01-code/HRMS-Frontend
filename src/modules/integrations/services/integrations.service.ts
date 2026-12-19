import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { INTEGRATIONS_ENDPOINTS } from '../constants/integrations.constants';
import type {
  ConnectionSettingsPayload,
  ConnectPayload,
  Connector,
  IntegrationsOverview,
  NewWebhookPayload,
  WebhookEndpoint,
  WebhookStatePayload,
} from '../types/integrations.types';

export const integrationsService = {
  overview: () =>
    apiClient.get<IntegrationsOverview>(INTEGRATIONS_ENDPOINTS.overview).then((r) => r.data),

  connect: (connectorId: ID, payload: ConnectPayload) =>
    apiClient
      .post<Connector>(INTEGRATIONS_ENDPOINTS.connect(connectorId), payload)
      .then((r) => r.data),

  updateConnection: (connectorId: ID, payload: ConnectionSettingsPayload) =>
    apiClient
      .patch<Connector>(INTEGRATIONS_ENDPOINTS.connection(connectorId), payload)
      .then((r) => r.data),

  disconnect: (connectorId: ID) =>
    apiClient.delete<Connector>(INTEGRATIONS_ENDPOINTS.connection(connectorId)).then((r) => r.data),

  sync: (connectorId: ID) =>
    apiClient.post<Connector>(INTEGRATIONS_ENDPOINTS.sync(connectorId)).then((r) => r.data),

  addWebhook: (payload: NewWebhookPayload) =>
    apiClient.post<WebhookEndpoint>(INTEGRATIONS_ENDPOINTS.webhooks, payload).then((r) => r.data),

  setWebhookState: (webhookId: ID, payload: WebhookStatePayload) =>
    apiClient
      .patch<WebhookEndpoint>(INTEGRATIONS_ENDPOINTS.webhook(webhookId), payload)
      .then((r) => r.data),

  deleteWebhook: (webhookId: ID) =>
    apiClient.delete(INTEGRATIONS_ENDPOINTS.webhook(webhookId)).then(() => undefined),
};
