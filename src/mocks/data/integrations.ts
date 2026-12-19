import { format, subDays, subMinutes } from 'date-fns';

import type {
  AuthMethod,
  ConnectorCategory,
  SyncFrequency,
} from '@/modules/integrations/constants/integrations.constants';
import type {
  ApiKeySummary,
  ConfigField,
  Connector,
  SyncLogEntry,
  WebhookEndpoint,
} from '@/modules/integrations/types/integrations.types';

import { HR_SIGNER_NAME } from './documents';
import { between, createRandom } from './random';

const LOG_SEED = 4410;
const LOG_ENTRIES = 8;
export const SYNC_LOG_LIMIT = 12;
/** A demo sync finishes this long after it starts. */
export const SYNC_DURATION_MS = 6000;
export const DAILY_API_QUOTA = 50_000;
/** Overnight batch jobs before the working day starts. */
const OVERNIGHT_CALLS = 1_800;
const DAYTIME_SHARE = 0.84;
const MINUTES_PER_DAY = 1440;

const IT_ADMIN = 'Vikram Rao';
const PAYROLL_ADMIN = 'Sneha Kulkarni';
const M365_TENANT = 'demohr.onmicrosoft.com';

const SYNC_INTERVAL_MINUTES: Record<SyncFrequency, number> = {
  REALTIME: 20,
  HOURLY: 60,
  EVERY_6_HOURS: 360,
  DAILY: MINUTES_PER_DAY,
  MANUAL: 30 * MINUTES_PER_DAY,
};

interface ConnectionTemplate {
  status: 'CONNECTED' | 'SYNCING' | 'ERROR';
  syncFrequency: SyncFrequency;
  config: Record<string, string>;
  connectedBy: string;
  connectedDaysAgo: number;
  recordsSynced: number;
  errorMessage?: string;
  /** Positions in the log, newest first, of failed and partial runs. */
  failedRuns?: number[];
  partialRuns?: number[];
  partialReason?: string;
}

interface ConnectorTemplate {
  id: string;
  name: string;
  vendor: string;
  initials: string;
  category: ConnectorCategory;
  description: string;
  authMethod: AuthMethod;
  recordLabel: string;
  recordsPerSync: [number, number];
  scopes: string[];
  configFields: ConfigField[];
  defaultFrequency: SyncFrequency;
  failureMessage: string;
  /** Omitted for connectors the company has not connected. */
  connection?: ConnectionTemplate;
}

const tenantField: ConfigField = {
  key: 'tenant',
  label: 'Microsoft 365 tenant domain',
  kind: 'DOMAIN',
  placeholder: 'yourcompany.onmicrosoft.com',
};

const bankFields: ConfigField[] = [
  { key: 'corporateId', label: 'Corporate ID', kind: 'TEXT', placeholder: 'e.g. ACME01' },
  { key: 'account', label: 'Debit account (last 4 digits)', kind: 'LAST4', placeholder: '1234' },
  { key: 'ifsc', label: 'Branch IFSC', kind: 'IFSC', placeholder: 'HDFC0000060' },
];

const certificateExpiry = (now: Date) => format(subDays(now, 3), 'd MMM yyyy');

function templates(now: Date): ConnectorTemplate[] {
  return [
    {
      id: 'microsoft-teams',
      name: 'Microsoft Teams',
      vendor: 'Microsoft',
      initials: 'MT',
      category: 'COMMUNICATION',
      description: 'Approval cards, leave alerts and announcements in Teams chats and channels.',
      authMethod: 'OAUTH',
      recordLabel: 'notifications',
      recordsPerSync: [12, 60],
      scopes: ['ChannelMessage.Send', 'Chat.Create', 'TeamsActivity.Send', 'User.Read.All'],
      configFields: [tenantField],
      defaultFrequency: 'REALTIME',
      failureMessage: 'Microsoft Graph throttled the request (HTTP 429); retried on the next run',
      connection: {
        status: 'CONNECTED',
        syncFrequency: 'REALTIME',
        config: { tenant: M365_TENANT },
        connectedBy: IT_ADMIN,
        connectedDaysAgo: 410,
        recordsSynced: 18_420,
        failedRuns: [2],
      },
    },
    {
      id: 'slack',
      name: 'Slack',
      vendor: 'Salesforce',
      initials: 'SL',
      category: 'COMMUNICATION',
      description: 'Approvals and reminders as Slack messages, with one-click approve.',
      authMethod: 'OAUTH',
      recordLabel: 'messages',
      recordsPerSync: [10, 50],
      scopes: ['chat:write', 'im:write', 'users:read', 'users:read.email'],
      configFields: [
        {
          key: 'workspace',
          label: 'Slack workspace',
          kind: 'DOMAIN',
          placeholder: 'yourcompany.slack.com',
        },
      ],
      defaultFrequency: 'REALTIME',
      failureMessage: 'Slack rejected the token (invalid_auth)',
    },
    {
      id: 'google-workspace',
      name: 'Google Workspace',
      vendor: 'Google',
      initials: 'GW',
      category: 'COMMUNICATION',
      description: 'Create Google accounts for joiners, suspend leavers and sync calendars.',
      authMethod: 'OAUTH',
      recordLabel: 'users',
      recordsPerSync: [0, 6],
      scopes: ['admin.directory.user', 'calendar.events', 'gmail.send'],
      configFields: [
        {
          key: 'domain',
          label: 'Primary domain',
          kind: 'DOMAIN',
          placeholder: 'yourcompany.com',
        },
      ],
      defaultFrequency: 'HOURLY',
      failureMessage: 'Google Admin SDK returned 403: domain-wide delegation not granted',
    },
    {
      id: 'outlook-calendar',
      name: 'Outlook Calendar',
      vendor: 'Microsoft',
      initials: 'OC',
      category: 'COMMUNICATION',
      description: 'Puts approved leave and holidays on Outlook calendars and sets out-of-office.',
      authMethod: 'OAUTH',
      recordLabel: 'calendar events',
      recordsPerSync: [4, 30],
      scopes: ['Calendars.ReadWrite', 'MailboxSettings.ReadWrite'],
      configFields: [tenantField],
      defaultFrequency: 'HOURLY',
      failureMessage: 'Mailbox not found for 2 employees',
      connection: {
        status: 'CONNECTED',
        syncFrequency: 'HOURLY',
        config: { tenant: M365_TENANT },
        connectedBy: IT_ADMIN,
        connectedDaysAgo: 395,
        recordsSynced: 2_140,
      },
    },
    {
      id: 'entra-id',
      name: 'Microsoft Entra ID',
      vendor: 'Microsoft (Azure AD)',
      initials: 'AZ',
      category: 'IDENTITY',
      description:
        'Single sign-on plus SCIM provisioning: accounts are created, updated and disabled from HR records.',
      authMethod: 'OAUTH',
      recordLabel: 'user updates',
      recordsPerSync: [0, 6],
      scopes: ['openid', 'profile', 'User.ReadWrite.All', 'Group.Read.All'],
      configFields: [
        tenantField,
        {
          key: 'group',
          label: 'Default group for new joiners',
          kind: 'TEXT',
          placeholder: 'All Employees',
        },
      ],
      defaultFrequency: 'HOURLY',
      failureMessage: 'SCIM endpoint timed out',
      connection: {
        status: 'CONNECTED',
        syncFrequency: 'HOURLY',
        config: { tenant: M365_TENANT, group: 'All Employees' },
        connectedBy: IT_ADMIN,
        connectedDaysAgo: 520,
        recordsSynced: 1_186,
        partialRuns: [3],
        partialReason: 'manager not found in Entra ID',
      },
    },
    {
      id: 'okta',
      name: 'Okta',
      vendor: 'Okta',
      initials: 'OK',
      category: 'IDENTITY',
      description: 'SAML single sign-on and lifecycle provisioning through Okta.',
      authMethod: 'OAUTH',
      recordLabel: 'user updates',
      recordsPerSync: [0, 6],
      scopes: ['okta.users.manage', 'okta.groups.read'],
      configFields: [
        {
          key: 'org',
          label: 'Okta org domain',
          kind: 'DOMAIN',
          placeholder: 'yourcompany.okta.com',
        },
      ],
      defaultFrequency: 'HOURLY',
      failureMessage: 'Okta API token revoked',
    },
    {
      id: 'google-sso',
      name: 'Google SSO',
      vendor: 'Google',
      initials: 'GS',
      category: 'IDENTITY',
      description: 'Employees sign in with their Google Workspace account.',
      authMethod: 'OAUTH',
      recordLabel: 'sign-ins',
      recordsPerSync: [20, 120],
      scopes: ['openid', 'email', 'profile'],
      configFields: [
        { key: 'domain', label: 'Allowed domain', kind: 'DOMAIN', placeholder: 'yourcompany.com' },
      ],
      defaultFrequency: 'REALTIME',
      failureMessage: 'Redirect URI mismatch',
    },
    {
      id: 'hdfc-bank',
      name: 'HDFC Bank',
      vendor: 'HDFC Bank · ENet bulk upload',
      initials: 'HD',
      category: 'BANKING',
      description: 'Salary and reimbursement payouts as an encrypted bulk file, with status feed.',
      authMethod: 'HOST_TO_HOST',
      recordLabel: 'payouts',
      recordsPerSync: [58, 64],
      scopes: ['Bulk salary upload', 'Payment status reverse feed'],
      configFields: bankFields,
      defaultFrequency: 'MANUAL',
      failureMessage: 'Bank SFTP unreachable',
      connection: {
        status: 'CONNECTED',
        syncFrequency: 'MANUAL',
        config: { corporateId: 'DEMOHR01', account: '4417', ifsc: 'HDFC0000060' },
        connectedBy: PAYROLL_ADMIN,
        connectedDaysAgo: 640,
        recordsSynced: 1_412,
      },
    },
    {
      id: 'icici-bank',
      name: 'ICICI Bank',
      vendor: 'ICICI Bank · Corporate Internet Banking',
      initials: 'IC',
      category: 'BANKING',
      description: 'Bulk payouts for contractors and full-and-final settlements through CIB.',
      authMethod: 'HOST_TO_HOST',
      recordLabel: 'payouts',
      recordsPerSync: [8, 14],
      scopes: ['Bulk payment upload', 'Payment status reverse feed'],
      configFields: bankFields,
      defaultFrequency: 'MANUAL',
      failureMessage: 'Handshake refused by ICICI CIB: client certificate expired',
      connection: {
        status: 'ERROR',
        syncFrequency: 'MANUAL',
        config: { corporateId: 'DEMOHRCIB', account: '2290', ifsc: 'ICIC0000104' },
        connectedBy: PAYROLL_ADMIN,
        connectedDaysAgo: 300,
        recordsSynced: 286,
        errorMessage: `ICICI CIB rejected the upload: the host-to-host client certificate expired on ${certificateExpiry(now)}. Renew it with your bank; the new certificate is installed on the server.`,
        failedRuns: [0],
      },
    },
    {
      id: 'axis-bank',
      name: 'Axis Bank',
      vendor: 'Axis Bank · Power Access',
      initials: 'AX',
      category: 'BANKING',
      description: 'Bulk salary upload and payment status through Axis Power Access.',
      authMethod: 'HOST_TO_HOST',
      recordLabel: 'payouts',
      recordsPerSync: [58, 64],
      scopes: ['Bulk salary upload', 'Payment status reverse feed'],
      configFields: bankFields,
      defaultFrequency: 'MANUAL',
      failureMessage: 'Bank SFTP unreachable',
    },
    {
      id: 'tally-prime',
      name: 'Tally Prime',
      vendor: 'Tally Solutions',
      initials: 'TP',
      category: 'ACCOUNTING',
      description: 'Posts payroll journals by cost centre to Tally Prime after every pay run.',
      authMethod: 'DEVICE_AGENT',
      recordLabel: 'vouchers',
      recordsPerSync: [1, 4],
      scopes: ['Journal vouchers', 'Cost centres', 'Ledger masters (read)'],
      configFields: [
        { key: 'company', label: 'Tally company name', kind: 'TEXT' },
        { key: 'ledger', label: 'Salary ledger', kind: 'TEXT', placeholder: 'Salaries & Wages' },
      ],
      defaultFrequency: 'DAILY',
      failureMessage: 'Tally agent offline',
      connection: {
        status: 'CONNECTED',
        syncFrequency: 'DAILY',
        config: { company: 'Head Office FY 2026-27', ledger: 'Salaries & Wages' },
        connectedBy: PAYROLL_ADMIN,
        connectedDaysAgo: 610,
        recordsSynced: 312,
      },
    },
    {
      id: 'zoho-books',
      name: 'Zoho Books',
      vendor: 'Zoho',
      initials: 'ZB',
      category: 'ACCOUNTING',
      description: 'Payroll journals and reimbursements as Zoho Books journal entries.',
      authMethod: 'OAUTH',
      recordLabel: 'journals',
      recordsPerSync: [1, 4],
      scopes: ['ZohoBooks.accountants.CREATE', 'ZohoBooks.settings.READ'],
      configFields: [{ key: 'organisation', label: 'Organisation ID', kind: 'TEXT' }],
      defaultFrequency: 'DAILY',
      failureMessage: 'Zoho refresh token expired',
    },
    {
      id: 'sap-s4hana',
      name: 'SAP S/4HANA',
      vendor: 'SAP',
      initials: 'SAP',
      category: 'ACCOUNTING',
      description: 'Payroll postings to SAP FI and cost-centre master sync from CO.',
      authMethod: 'API_CREDENTIALS',
      recordLabel: 'postings',
      recordsPerSync: [1, 6],
      scopes: ['FI document posting', 'Cost centre master (read)'],
      configFields: [
        { key: 'companyCode', label: 'Company code', kind: 'TEXT', placeholder: '1000' },
        { key: 'host', label: 'API host', kind: 'DOMAIN', placeholder: 'sap.yourcompany.com' },
      ],
      defaultFrequency: 'DAILY',
      failureMessage: 'SAP gateway returned 503',
    },
    {
      id: 'epfo',
      name: 'EPFO Unified Portal',
      vendor: 'Employees’ Provident Fund Organisation',
      initials: 'PF',
      category: 'STATUTORY',
      description: 'Monthly ECR upload, UAN verification and challan status.',
      authMethod: 'API_CREDENTIALS',
      recordLabel: 'ECR members',
      recordsPerSync: [55, 64],
      scopes: ['ECR upload', 'UAN verification', 'Challan status'],
      configFields: [
        {
          key: 'establishment',
          label: 'Establishment code',
          kind: 'TEXT',
          placeholder: 'KNBNG0012345000',
        },
      ],
      defaultFrequency: 'MANUAL',
      failureMessage: 'EPFO portal under maintenance',
      connection: {
        status: 'CONNECTED',
        syncFrequency: 'MANUAL',
        config: { establishment: 'KNBNG0048213000' },
        connectedBy: PAYROLL_ADMIN,
        connectedDaysAgo: 700,
        recordsSynced: 3_620,
        partialRuns: [1],
        partialReason: 'UAN not seeded with Aadhaar',
      },
    },
    {
      id: 'traces',
      name: 'TRACES',
      vendor: 'Income Tax Department · TDS',
      initials: 'TR',
      category: 'STATUTORY',
      description: 'Downloads Form 16 Part A and checks TDS challan status for your TAN.',
      authMethod: 'API_CREDENTIALS',
      recordLabel: 'Form 16 certificates',
      recordsPerSync: [60, 64],
      scopes: ['Form 16 / 16A download', 'Challan status (OLTAS)', 'Justification reports'],
      configFields: [{ key: 'tan', label: 'TAN', kind: 'TAN', placeholder: 'BLRA12345B' }],
      defaultFrequency: 'MANUAL',
      failureMessage: 'TRACES login refused: invalid credentials',
      connection: {
        status: 'ERROR',
        syncFrequency: 'MANUAL',
        config: { tan: 'BLRD04821E' },
        connectedBy: PAYROLL_ADMIN,
        connectedDaysAgo: 540,
        recordsSynced: 128,
        errorMessage:
          'TRACES refused the login for TAN BLRD04821E because the portal password was changed. Update it with support; the credentials are stored on the server only.',
        failedRuns: [0, 1],
      },
    },
    {
      id: 'authbridge',
      name: 'AuthBridge',
      vendor: 'AuthBridge Research Services',
      initials: 'AB',
      category: 'BACKGROUND_VERIFICATION',
      description: 'Identity, address, education and employment checks started from onboarding.',
      authMethod: 'API_CREDENTIALS',
      recordLabel: 'checks',
      recordsPerSync: [0, 2],
      scopes: ['Create verification case', 'Case status updates', 'Report download'],
      configFields: [{ key: 'account', label: 'Client account ID', kind: 'TEXT' }],
      defaultFrequency: 'REALTIME',
      failureMessage: 'AuthBridge API timed out',
      connection: {
        status: 'CONNECTED',
        syncFrequency: 'REALTIME',
        config: { account: 'AB-DHT-2291' },
        connectedBy: HR_SIGNER_NAME,
        connectedDaysAgo: 380,
        recordsSynced: 37,
      },
    },
    {
      id: 'springverify',
      name: 'SpringVerify',
      vendor: 'SpringVerify India',
      initials: 'SV',
      category: 'BACKGROUND_VERIFICATION',
      description: 'Digital background checks with Aadhaar-based identity verification.',
      authMethod: 'API_CREDENTIALS',
      recordLabel: 'checks',
      recordsPerSync: [0, 2],
      scopes: ['Create verification', 'Verification status'],
      configFields: [{ key: 'company', label: 'Company ID', kind: 'TEXT' }],
      defaultFrequency: 'REALTIME',
      failureMessage: 'SpringVerify API timed out',
    },
    {
      id: 'essl',
      name: 'eSSL eTimeTrackLite',
      vendor: 'eSSL Security',
      initials: 'ES',
      category: 'BIOMETRIC',
      description: 'Pulls punches from face and fingerprint devices at every office.',
      authMethod: 'DEVICE_AGENT',
      recordLabel: 'punches',
      recordsPerSync: [40, 180],
      scopes: ['Attendance logs (read)', 'Device user enrolment'],
      configFields: [
        { key: 'sites', label: 'Sites covered', kind: 'TEXT', placeholder: 'Bengaluru, Pune' },
        { key: 'devices', label: 'Number of devices', kind: 'TEXT' },
      ],
      defaultFrequency: 'HOURLY',
      failureMessage: 'Sync agent could not reach the devices',
      connection: {
        status: 'SYNCING',
        syncFrequency: 'HOURLY',
        config: { sites: 'Bengaluru HQ, Pune, Mumbai', devices: '7' },
        connectedBy: IT_ADMIN,
        connectedDaysAgo: 900,
        recordsSynced: 48_210,
        partialRuns: [4],
        partialReason: 'device BLR-03 offline',
      },
    },
    {
      id: 'zkteco',
      name: 'ZKTeco BioTime',
      vendor: 'ZKTeco',
      initials: 'ZK',
      category: 'BIOMETRIC',
      description: 'Attendance punches from ZKTeco devices through a BioTime server.',
      authMethod: 'DEVICE_AGENT',
      recordLabel: 'punches',
      recordsPerSync: [40, 180],
      scopes: ['Transactions (read)', 'Employees (write)'],
      configFields: [
        {
          key: 'host',
          label: 'BioTime server',
          kind: 'DOMAIN',
          placeholder: 'biotime.yourcompany.in',
        },
      ],
      defaultFrequency: 'HOURLY',
      failureMessage: 'BioTime server unreachable',
    },
    {
      id: 'naukri',
      name: 'Naukri RMS',
      vendor: 'Info Edge',
      initials: 'NK',
      category: 'JOB_BOARDS',
      description: 'Publish openings to Naukri and pull applications into the pipeline.',
      authMethod: 'API_CREDENTIALS',
      recordLabel: 'applications',
      recordsPerSync: [8, 40],
      scopes: ['Publish jobs', 'Applications (read)', 'CV download'],
      configFields: [{ key: 'email', label: 'Recruiter account email', kind: 'EMAIL' }],
      defaultFrequency: 'DAILY',
      failureMessage: 'Naukri API quota exceeded',
      connection: {
        status: 'CONNECTED',
        syncFrequency: 'DAILY',
        config: { email: 'talent@demo.com' },
        connectedBy: HR_SIGNER_NAME,
        connectedDaysAgo: 260,
        recordsSynced: 1_284,
      },
    },
    {
      id: 'linkedin',
      name: 'LinkedIn Jobs',
      vendor: 'LinkedIn',
      initials: 'IN',
      category: 'JOB_BOARDS',
      description: 'Post jobs on LinkedIn and import Easy Apply applicants.',
      authMethod: 'OAUTH',
      recordLabel: 'applications',
      recordsPerSync: [2, 15],
      scopes: ['w_organization_jobs', 'r_job_applications'],
      configFields: [{ key: 'page', label: 'Company page ID', kind: 'TEXT' }],
      defaultFrequency: 'EVERY_6_HOURS',
      failureMessage: 'LinkedIn token expired',
      connection: {
        status: 'CONNECTED',
        syncFrequency: 'EVERY_6_HOURS',
        config: { page: '74521093' },
        connectedBy: HR_SIGNER_NAME,
        connectedDaysAgo: 150,
        recordsSynced: 642,
      },
    },
  ];
}

const successMessage = (records: number, label: string) =>
  `${records.toLocaleString('en-IN')} ${label} synced`;

function syncLog(
  template: ConnectorTemplate,
  connection: ConnectionTemplate,
  now: Date,
  random: () => number,
): SyncLogEntry[] {
  const interval = SYNC_INTERVAL_MINUTES[connection.syncFrequency];
  const [min, max] = template.recordsPerSync;
  return Array.from({ length: LOG_ENTRIES }, (_, index): SyncLogEntry => {
    const at = subMinutes(now, interval * index + between(random, 3, 12));
    const id = `${template.id}-log-${index}`;
    const durationSeconds = between(random, 3, 40);
    if (connection.failedRuns?.includes(index)) {
      return {
        id,
        at: at.toISOString(),
        result: 'FAILED',
        records: 0,
        durationSeconds,
        message: template.failureMessage,
      };
    }
    const records = between(random, min, max);
    if (connection.partialRuns?.includes(index)) {
      const skipped = between(random, 1, 3);
      return {
        id,
        at: at.toISOString(),
        result: 'PARTIAL',
        records,
        durationSeconds,
        message: `${successMessage(records, template.recordLabel)}; ${skipped} skipped: ${connection.partialReason ?? 'rejected by the other system'}`,
      };
    }
    return {
      id,
      at: at.toISOString(),
      result: 'SUCCESS',
      records,
      durationSeconds,
      message: successMessage(records, template.recordLabel),
    };
  });
}

let templateIndex: Map<string, ConnectorTemplate> | undefined;

export function connectorTemplate(id: string): ConnectorTemplate | undefined {
  templateIndex ??= new Map(templates(new Date()).map((template) => [template.id, template]));
  return templateIndex.get(id);
}

export function createConnectors(now = new Date()): Connector[] {
  const random = createRandom(LOG_SEED);
  return templates(now).map((template): Connector => {
    const base = {
      id: template.id,
      name: template.name,
      vendor: template.vendor,
      initials: template.initials,
      category: template.category,
      description: template.description,
      authMethod: template.authMethod,
      recordLabel: template.recordLabel,
      scopes: template.scopes,
      configFields: template.configFields,
    };
    const connection = template.connection;
    if (!connection) {
      return {
        ...base,
        status: 'NOT_CONNECTED',
        recordsSynced: 0,
        syncFrequency: template.defaultFrequency,
        config: {},
        syncLog: [],
      };
    }
    const log = syncLog(template, connection, now, random);
    return {
      ...base,
      status: connection.status,
      recordsSynced: connection.recordsSynced,
      lastSyncAt: log[0]?.at,
      syncStartedAt: connection.status === 'SYNCING' ? now.toISOString() : undefined,
      connectedBy: connection.connectedBy,
      connectedSince: subDays(now, connection.connectedDaysAgo).toISOString(),
      syncFrequency: connection.syncFrequency,
      config: connection.config,
      errorMessage: connection.errorMessage,
      syncLog: log,
    };
  });
}

/** Finishes a running sync: it fails again while the connection has an unresolved error. */
export function completeSync(connector: Connector, now: Date, random: () => number): Connector {
  const template = connectorTemplate(connector.id);
  const [min, max] = template?.recordsPerSync ?? [0, 0];
  const failed = connector.errorMessage !== undefined;
  const records = failed ? 0 : between(random, min, max);
  const started = connector.syncStartedAt ? new Date(connector.syncStartedAt) : now;
  const entry: SyncLogEntry = {
    id: `${connector.id}-log-${now.getTime()}`,
    at: now.toISOString(),
    result: failed ? 'FAILED' : 'SUCCESS',
    records,
    durationSeconds: Math.max(1, Math.round((now.getTime() - started.getTime()) / 1000)),
    message: failed
      ? (template?.failureMessage ?? 'Sync failed')
      : successMessage(records, connector.recordLabel),
  };
  return {
    ...connector,
    status: failed ? 'ERROR' : 'CONNECTED',
    syncStartedAt: undefined,
    lastSyncAt: entry.at,
    recordsSynced: connector.recordsSynced + records,
    syncLog: [entry, ...connector.syncLog].slice(0, SYNC_LOG_LIMIT),
  };
}

export function createWebhooks(now = new Date()): WebhookEndpoint[] {
  return [
    {
      id: 'webhook-1',
      url: 'https://erp.demo-internal.in/hrms/events/employees',
      description: 'Keeps the ERP employee master in step with HR',
      events: ['employee.created', 'employee.updated', 'employee.exited'],
      status: 'ACTIVE',
      createdAt: subDays(now, 290).toISOString(),
      createdBy: IT_ADMIN,
      lastDelivery: { at: subMinutes(now, 12).toISOString(), httpStatus: 200 },
    },
    {
      id: 'webhook-2',
      url: 'https://finance.demo-internal.in/api/v2/payroll-hooks',
      description: 'Starts the treasury funding request',
      events: ['payroll.finalised'],
      status: 'ACTIVE',
      createdAt: subDays(now, 210).toISOString(),
      createdBy: PAYROLL_ADMIN,
      lastDelivery: { at: subDays(now, 3).toISOString(), httpStatus: 202 },
    },
    {
      id: 'webhook-3',
      url: 'https://it-automation.demo-internal.in/onboarding/laptops',
      description: 'Orders laptops and access cards for joiners',
      events: ['offer.accepted', 'employee.created'],
      status: 'FAILING',
      createdAt: subDays(now, 95).toISOString(),
      createdBy: IT_ADMIN,
      lastDelivery: { at: subMinutes(now, 125).toISOString(), httpStatus: 503 },
    },
    {
      id: 'webhook-4',
      url: 'https://analytics.demo-internal.in/ingest/leave',
      events: ['leave.approved', 'attendance.regularised'],
      status: 'PAUSED',
      createdAt: subDays(now, 160).toISOString(),
      createdBy: HR_SIGNER_NAME,
      lastDelivery: { at: subDays(now, 18).toISOString(), httpStatus: 200 },
    },
  ];
}

export function createApiKeys(now = new Date()): ApiKeySummary[] {
  return [
    {
      id: 'key-live',
      label: 'ERP integration',
      environment: 'LIVE',
      prefix: 'hrms_live_',
      last4: '7f3a',
      createdAt: subDays(now, 210).toISOString(),
      lastUsedAt: subMinutes(now, 4).toISOString(),
    },
    {
      id: 'key-sandbox',
      label: 'Developer sandbox',
      environment: 'SANDBOX',
      prefix: 'hrms_test_',
      last4: '91c2',
      createdAt: subDays(now, 45).toISOString(),
      lastUsedAt: subDays(now, 2).toISOString(),
    },
  ];
}

/** Calls build up through the day on top of the overnight batch jobs. */
export function apiCallsToday(now = new Date()): number {
  const minutes = now.getHours() * 60 + now.getMinutes();
  return (
    OVERNIGHT_CALLS + Math.round(DAILY_API_QUOTA * DAYTIME_SHARE * (minutes / MINUTES_PER_DAY))
  );
}
