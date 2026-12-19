import type { z } from 'zod';

import { INTEGRATIONS_ENDPOINTS } from '@/modules/integrations/constants/integrations.constants';
import {
  createConnectSchema,
  webhookSchema,
} from '@/modules/integrations/schemas/integrations.schema';
import type {
  ConnectionSettingsPayload,
  Connector,
  WebhookEndpoint,
  WebhookStatePayload,
} from '@/modules/integrations/types/integrations.types';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  SYNC_DURATION_MS,
  DAILY_API_QUOTA,
  apiCallsToday,
  completeSync,
  createApiKeys,
  createConnectors,
  createWebhooks,
} from '../data/integrations';
import { createRandom } from '../data/random';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const SYNC_SEED = 5120;
/** API calls a manual sync adds to today's usage. */
const CALLS_PER_SYNC = 40;

const random = createRandom(SYNC_SEED);
let connectors: Connector[] = createConnectors();
let webhooks: WebhookEndpoint[] = createWebhooks();
const apiKeys = createApiKeys();
let extraCalls = 0;

function validationError(error: z.ZodError): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: Object.fromEntries(
      error.issues.map((issue) => [issue.path.join('.'), issue.message]),
    ),
  });
}

/** Running syncs finish a few seconds after they start, as a background job would. */
function settle(now: Date) {
  connectors = connectors.map((connector) =>
    connector.status === 'SYNCING' &&
    connector.syncStartedAt &&
    now.getTime() - new Date(connector.syncStartedAt).getTime() >= SYNC_DURATION_MS
      ? completeSync(connector, now, random)
      : connector,
  );
}

function findConnector(request: MockRequest): Connector {
  const connector = connectors.find((item) => item.id === request.params.connectorId);
  if (!connector) {
    throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Integration not found' });
  }
  return connector;
}

function requireConnected(connector: Connector) {
  if (connector.status === 'NOT_CONNECTED') {
    throw new MockHttpError(409, {
      code: 'CONFLICT',
      message: `${connector.name} is not connected`,
    });
  }
}

function save(updated: Connector): Connector {
  connectors = connectors.map((item) => (item.id === updated.id ? updated : item));
  return updated;
}

function findWebhook(request: MockRequest): WebhookEndpoint {
  const webhook = webhooks.find((item) => item.id === request.params.webhookId);
  if (!webhook) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Webhook not found' });
  return webhook;
}

export const integrationsHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: INTEGRATIONS_ENDPOINTS.overview,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.INTEGRATION.MANAGE);
      settle(new Date());
      return {
        data: {
          connectors,
          webhooks,
          apiKeys,
          apiUsage: {
            callsToday: Math.min(DAILY_API_QUOTA, apiCallsToday() + extraCalls),
            dailyQuota: DAILY_API_QUOTA,
          },
        },
      };
    },
  },
  {
    method: 'POST',
    path: INTEGRATIONS_ENDPOINTS.connect(':connectorId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.INTEGRATION.MANAGE);
      const connector = findConnector(request);
      if (connector.status === 'CONNECTED' || connector.status === 'SYNCING') {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: `${connector.name} is already connected`,
        });
      }
      const parsed = createConnectSchema(connector.configFields).safeParse(request.body);
      if (!parsed.success) validationError(parsed.error);
      const now = new Date().toISOString();
      const reconnecting = connector.status === 'ERROR';
      return {
        status: 201,
        data: save({
          ...connector,
          status: 'SYNCING',
          syncStartedAt: now,
          syncFrequency: parsed.data.syncFrequency,
          config: parsed.data.config,
          errorMessage: undefined,
          connectedBy: user.fullName,
          connectedSince: reconnecting ? connector.connectedSince : now,
        }),
      };
    },
  },
  {
    method: 'PATCH',
    path: INTEGRATIONS_ENDPOINTS.connection(':connectorId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.INTEGRATION.MANAGE);
      const connector = findConnector(request);
      requireConnected(connector);
      const { syncFrequency } = request.body as ConnectionSettingsPayload;
      return { data: save({ ...connector, syncFrequency }) };
    },
  },
  {
    method: 'DELETE',
    path: INTEGRATIONS_ENDPOINTS.connection(':connectorId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.INTEGRATION.MANAGE);
      const connector = findConnector(request);
      requireConnected(connector);
      return {
        data: save({
          ...connector,
          status: 'NOT_CONNECTED',
          recordsSynced: 0,
          lastSyncAt: undefined,
          syncStartedAt: undefined,
          connectedBy: undefined,
          connectedSince: undefined,
          errorMessage: undefined,
          config: {},
          syncLog: [],
        }),
      };
    },
  },
  {
    method: 'POST',
    path: INTEGRATIONS_ENDPOINTS.sync(':connectorId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.INTEGRATION.MANAGE);
      const connector = findConnector(request);
      requireConnected(connector);
      if (connector.status === 'SYNCING') {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: `${connector.name} is already syncing`,
        });
      }
      extraCalls += CALLS_PER_SYNC;
      return {
        data: save({ ...connector, status: 'SYNCING', syncStartedAt: new Date().toISOString() }),
      };
    },
  },
  {
    method: 'POST',
    path: INTEGRATIONS_ENDPOINTS.webhooks,
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.INTEGRATION.MANAGE);
      const parsed = webhookSchema.safeParse(request.body);
      if (!parsed.success) validationError(parsed.error);
      const { url, description, events } = parsed.data;
      if (webhooks.some((item) => item.url.toLowerCase() === url.toLowerCase())) {
        throw new MockHttpError(422, {
          code: 'VALIDATION',
          message: 'Validation failed',
          fieldErrors: { url: 'This endpoint is already registered' },
        });
      }
      const webhook: WebhookEndpoint = {
        id: `webhook-${Date.now()}`,
        url,
        description: description || undefined,
        events,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        createdBy: user.fullName,
      };
      webhooks = [webhook, ...webhooks];
      return { status: 201, data: webhook };
    },
  },
  {
    method: 'PATCH',
    path: INTEGRATIONS_ENDPOINTS.webhook(':webhookId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.INTEGRATION.MANAGE);
      const webhook = findWebhook(request);
      const { active } = request.body as WebhookStatePayload;
      const updated: WebhookEndpoint = { ...webhook, status: active ? 'ACTIVE' : 'PAUSED' };
      webhooks = webhooks.map((item) => (item === webhook ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'DELETE',
    path: INTEGRATIONS_ENDPOINTS.webhook(':webhookId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.INTEGRATION.MANAGE);
      const webhook = findWebhook(request);
      webhooks = webhooks.filter((item) => item !== webhook);
      return { status: 204 };
    },
  },
];
