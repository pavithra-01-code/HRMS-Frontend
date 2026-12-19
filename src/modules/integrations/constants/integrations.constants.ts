import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { ID, Option } from '@/types/common/common.types';

export const INTEGRATIONS_ENDPOINTS = {
  overview: '/integrations/overview',
  connect: (connectorId: ID) => `/integrations/connectors/${connectorId}/connect`,
  /** PATCH changes settings, DELETE disconnects. */
  connection: (connectorId: ID) => `/integrations/connectors/${connectorId}/connection`,
  sync: (connectorId: ID) => `/integrations/connectors/${connectorId}/sync`,
  webhooks: '/integrations/webhooks',
  webhook: (webhookId: ID) => `/integrations/webhooks/${webhookId}`,
} as const;

export const INTEGRATIONS_ROUTES = { hub: '/admin/integrations' } as const;

export const CONNECTOR_CATEGORIES = [
  'COMMUNICATION',
  'IDENTITY',
  'BANKING',
  'ACCOUNTING',
  'STATUTORY',
  'BACKGROUND_VERIFICATION',
  'BIOMETRIC',
  'JOB_BOARDS',
] as const;
export type ConnectorCategory = (typeof CONNECTOR_CATEGORIES)[number];

export const CONNECTOR_CATEGORY_META: Record<
  ConnectorCategory,
  { label: string; description: string; tone: AccentTone }
> = {
  COMMUNICATION: {
    label: 'Communication',
    description: 'Notifications, approvals and calendars where people already work',
    tone: 'primary',
  },
  IDENTITY: {
    label: 'Identity & SSO',
    description: 'Single sign-on and user provisioning',
    tone: 'violet',
  },
  BANKING: {
    label: 'Banking',
    description: 'Bulk salary and reimbursement payouts',
    tone: 'success',
  },
  ACCOUNTING: {
    label: 'Accounting & ERP',
    description: 'Payroll journals and cost-centre postings',
    tone: 'info',
  },
  STATUTORY: {
    label: 'Statutory',
    description: 'PF returns and TDS certificates',
    tone: 'warning',
  },
  BACKGROUND_VERIFICATION: {
    label: 'Background verification',
    description: 'Identity, education and employment checks for new joiners',
    tone: 'violet',
  },
  BIOMETRIC: {
    label: 'Biometric devices',
    description: 'Attendance punches from office devices',
    tone: 'primary',
  },
  JOB_BOARDS: {
    label: 'Job boards',
    description: 'Publish openings and pull applications',
    tone: 'info',
  },
};

export const CONNECTOR_CATEGORY_OPTIONS: Option[] = CONNECTOR_CATEGORIES.map((category) => ({
  value: category,
  label: CONNECTOR_CATEGORY_META[category].label,
}));

export const CONNECTION_STATUSES = ['CONNECTED', 'SYNCING', 'ERROR', 'NOT_CONNECTED'] as const;
export type ConnectionStatus = (typeof CONNECTION_STATUSES)[number];

export const CONNECTION_STATUS_META: Record<ConnectionStatus, { label: string; tone: StatusTone }> =
  {
    CONNECTED: { label: 'Connected', tone: 'success' },
    SYNCING: { label: 'Syncing', tone: 'info' },
    ERROR: { label: 'Error', tone: 'danger' },
    NOT_CONNECTED: { label: 'Not connected', tone: 'neutral' },
  };

export const STATUS_TABS = ['ALL', 'CONNECTED', 'ERROR', 'NOT_CONNECTED'] as const;
export type StatusTab = (typeof STATUS_TABS)[number];

export const STATUS_TAB_LABELS: Record<StatusTab, string> = {
  ALL: 'All',
  CONNECTED: 'Connected',
  ERROR: 'Needs attention',
  NOT_CONNECTED: 'Available',
};

export const SYNC_FREQUENCIES = ['REALTIME', 'HOURLY', 'EVERY_6_HOURS', 'DAILY', 'MANUAL'] as const;
export type SyncFrequency = (typeof SYNC_FREQUENCIES)[number];

export const SYNC_FREQUENCY_LABELS: Record<SyncFrequency, string> = {
  REALTIME: 'Real time (events)',
  HOURLY: 'Every hour',
  EVERY_6_HOURS: 'Every 6 hours',
  DAILY: 'Daily at 02:00',
  MANUAL: 'Manual / on payroll release',
};

export const SYNC_FREQUENCY_OPTIONS: Option[] = SYNC_FREQUENCIES.map((frequency) => ({
  value: frequency,
  label: SYNC_FREQUENCY_LABELS[frequency],
}));

export const AUTH_METHODS = ['OAUTH', 'API_CREDENTIALS', 'HOST_TO_HOST', 'DEVICE_AGENT'] as const;
export type AuthMethod = (typeof AUTH_METHODS)[number];

export const AUTH_METHOD_LABELS: Record<AuthMethod, string> = {
  OAUTH: 'OAuth 2.0 consent',
  API_CREDENTIALS: 'API credentials held on the server',
  HOST_TO_HOST: 'Host-to-host (SFTP) with server-held keys',
  DEVICE_AGENT: 'On-premise sync agent',
};

export const SYNC_RESULTS = ['SUCCESS', 'PARTIAL', 'FAILED'] as const;
export type SyncResult = (typeof SYNC_RESULTS)[number];

export const SYNC_RESULT_META: Record<SyncResult, { label: string; tone: StatusTone }> = {
  SUCCESS: { label: 'Success', tone: 'success' },
  PARTIAL: { label: 'Partial', tone: 'warning' },
  FAILED: { label: 'Failed', tone: 'danger' },
};

/** Non-secret connection settings; each kind has its own validation. */
export const CONFIG_FIELD_KINDS = ['TEXT', 'DOMAIN', 'EMAIL', 'LAST4', 'IFSC', 'TAN'] as const;
export type ConfigFieldKind = (typeof CONFIG_FIELD_KINDS)[number];

export const CONFIG_FIELD_PATTERNS: Partial<
  Record<ConfigFieldKind, { pattern: RegExp; message: string }>
> = {
  DOMAIN: {
    pattern: /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/i,
    message: 'Enter a domain such as company.com',
  },
  LAST4: { pattern: /^\d{4}$/, message: 'Enter the last 4 digits only' },
  IFSC: { pattern: /^[A-Z]{4}0[A-Z0-9]{6}$/, message: 'Enter an 11-character IFSC' },
  TAN: { pattern: /^[A-Z]{4}\d{5}[A-Z]$/, message: 'Enter a 10-character TAN' },
};

export const WEBHOOK_EVENTS = [
  'employee.created',
  'employee.updated',
  'employee.exited',
  'leave.approved',
  'attendance.regularised',
  'payroll.finalised',
  'offer.accepted',
] as const;
export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

export const WEBHOOK_EVENT_LABELS: Record<WebhookEvent, string> = {
  'employee.created': 'Employee created',
  'employee.updated': 'Employee updated',
  'employee.exited': 'Employee exited',
  'leave.approved': 'Leave approved',
  'attendance.regularised': 'Attendance regularised',
  'payroll.finalised': 'Payroll finalised',
  'offer.accepted': 'Offer accepted',
};

export const WEBHOOK_STATUSES = ['ACTIVE', 'FAILING', 'PAUSED'] as const;
export type WebhookStatus = (typeof WEBHOOK_STATUSES)[number];

export const WEBHOOK_STATUS_META: Record<WebhookStatus, { label: string; tone: StatusTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  FAILING: { label: 'Failing', tone: 'danger' },
  PAUSED: { label: 'Paused', tone: 'neutral' },
};

export const API_KEY_ENVIRONMENTS = ['LIVE', 'SANDBOX'] as const;
export type ApiKeyEnvironment = (typeof API_KEY_ENVIRONMENTS)[number];

export const API_KEY_ENVIRONMENT_META: Record<
  ApiKeyEnvironment,
  { label: string; tone: StatusTone }
> = {
  LIVE: { label: 'Production', tone: 'primary' },
  SANDBOX: { label: 'Sandbox', tone: 'neutral' },
};

export const SYNC_ERROR_WINDOW_HOURS = 24;

/** API usage at or above this share of the daily quota is flagged (%). */
export const API_QUOTA_WARNING_PERCENT = 80;

/** How often the hub refreshes while a sync is running. */
export const SYNC_POLL_MS = 3000;

export const WEBHOOK_LIMITS = { urlMax: 500, descriptionMax: 120 } as const;
