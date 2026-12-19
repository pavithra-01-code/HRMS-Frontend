import type { ID } from '@/types/common/common.types';

import type {
  ApiKeyEnvironment,
  AuthMethod,
  ConfigFieldKind,
  ConnectionStatus,
  ConnectorCategory,
  SyncFrequency,
  SyncResult,
  WebhookEvent,
  WebhookStatus,
} from '../constants/integrations.constants';

/** A non-secret setting asked for when connecting; secrets never pass through the browser. */
export interface ConfigField {
  key: string;
  label: string;
  kind: ConfigFieldKind;
  placeholder?: string;
}

export interface SyncLogEntry {
  id: ID;
  at: string;
  result: SyncResult;
  records: number;
  durationSeconds: number;
  message: string;
}

export interface Connector {
  id: ID;
  name: string;
  vendor: string;
  /** Shown in the logo tile. */
  initials: string;
  category: ConnectorCategory;
  description: string;
  authMethod: AuthMethod;
  status: ConnectionStatus;
  /** What a synced record is, e.g. "punches" or "users". */
  recordLabel: string;
  recordsSynced: number;
  lastSyncAt?: string;
  syncStartedAt?: string;
  connectedBy?: string;
  connectedSince?: string;
  scopes: string[];
  syncFrequency: SyncFrequency;
  configFields: ConfigField[];
  /** Saved values of `configFields`, keyed by field key. */
  config: Record<string, string>;
  errorMessage?: string;
  /** Newest first. */
  syncLog: SyncLogEntry[];
}

export interface WebhookDelivery {
  at: string;
  httpStatus: number;
}

export interface WebhookEndpoint {
  id: ID;
  url: string;
  description?: string;
  events: WebhookEvent[];
  status: WebhookStatus;
  createdAt: string;
  createdBy: string;
  lastDelivery?: WebhookDelivery;
}

/** Only the prefix and last characters ever leave the server. */
export interface ApiKeySummary {
  id: ID;
  label: string;
  environment: ApiKeyEnvironment;
  prefix: string;
  last4: string;
  createdAt: string;
  lastUsedAt?: string;
}

export interface ApiUsage {
  callsToday: number;
  dailyQuota: number;
}

export interface IntegrationsOverview {
  connectors: Connector[];
  webhooks: WebhookEndpoint[];
  apiKeys: ApiKeySummary[];
  apiUsage: ApiUsage;
}

export interface ConnectPayload {
  syncFrequency: SyncFrequency;
  config: Record<string, string>;
}

export interface ConnectionSettingsPayload {
  syncFrequency: SyncFrequency;
}

export interface NewWebhookPayload {
  url: string;
  description?: string;
  events: WebhookEvent[];
}

export interface WebhookStatePayload {
  active: boolean;
}
