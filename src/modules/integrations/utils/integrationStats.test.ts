import { describe, expect, it } from 'vitest';

import { createConnectSchema, webhookSchema } from '../schemas/integrations.schema';
import type { Connector, SyncLogEntry } from '../types/integrations.types';

import {
  filterConnectors,
  groupByCategory,
  isConnected,
  matchesTab,
  quotaPercent,
  recentSyncFailures,
  syncSuccessRate,
  tabCounts,
} from './integrationStats';

const NOW = new Date('2026-10-08T14:00:00.000Z');

const log = (hoursAgo: number, result: SyncLogEntry['result']): SyncLogEntry => ({
  id: `log-${hoursAgo}-${result}`,
  at: new Date(NOW.getTime() - hoursAgo * 3_600_000).toISOString(),
  result,
  records: 10,
  durationSeconds: 4,
  message: '',
});

const connector = (overrides: Partial<Connector>): Connector => ({
  id: 'c',
  name: 'Microsoft Teams',
  vendor: 'Microsoft',
  initials: 'MT',
  category: 'COMMUNICATION',
  description: '',
  authMethod: 'OAUTH',
  status: 'CONNECTED',
  recordLabel: 'notifications',
  recordsSynced: 0,
  scopes: [],
  syncFrequency: 'REALTIME',
  configFields: [],
  config: {},
  syncLog: [],
  ...overrides,
});

const catalogue = [
  connector({ id: 'teams' }),
  connector({ id: 'essl', name: 'eSSL', vendor: 'eSSL', category: 'BIOMETRIC', status: 'SYNCING' }),
  connector({
    id: 'icici',
    name: 'ICICI Bank',
    vendor: 'ICICI',
    category: 'BANKING',
    status: 'ERROR',
  }),
  connector({ id: 'slack', name: 'Slack', vendor: 'Salesforce', status: 'NOT_CONNECTED' }),
];

describe('status tabs and filters', () => {
  it('treats syncing as connected and errors as needing attention', () => {
    expect(isConnected({ status: 'ERROR' })).toBe(true);
    expect(isConnected({ status: 'NOT_CONNECTED' })).toBe(false);
    expect(matchesTab({ status: 'SYNCING' }, 'CONNECTED')).toBe(true);
    expect(matchesTab({ status: 'ERROR' }, 'CONNECTED')).toBe(false);
    expect(tabCounts(catalogue)).toEqual({ ALL: 4, CONNECTED: 2, ERROR: 1, NOT_CONNECTED: 1 });
  });

  it('filters by tab, category and name or vendor', () => {
    const ids = (tab: Parameters<typeof filterConnectors>[1]) =>
      filterConnectors(catalogue, tab).map((item) => item.id);
    expect(ids({ tab: 'ALL', category: 'COMMUNICATION', search: '' })).toEqual(['teams', 'slack']);
    expect(ids({ tab: 'CONNECTED', category: 'COMMUNICATION', search: '' })).toEqual(['teams']);
    expect(ids({ tab: 'ALL', search: ' salesforce ' })).toEqual(['slack']);
  });

  it('groups in catalogue order and drops empty categories', () => {
    expect(groupByCategory(catalogue).map((group) => group.category)).toEqual([
      'COMMUNICATION',
      'BANKING',
      'BIOMETRIC',
    ]);
  });
});

describe('health', () => {
  it('counts failures inside the window only', () => {
    const connectors = [
      connector({ syncLog: [log(1, 'FAILED'), log(3, 'FAILED'), log(30, 'FAILED')] }),
      connector({ syncLog: [log(2, 'SUCCESS'), log(5, 'PARTIAL')] }),
      connector({ syncLog: [log(23, 'FAILED')] }),
    ];
    expect(recentSyncFailures(connectors, 24, NOW)).toEqual({ failures: 3, affected: 2 });
  });

  it('measures quota and success rate', () => {
    expect(quotaPercent({ callsToday: 37_500, dailyQuota: 50_000 })).toBe(75);
    expect(quotaPercent({ callsToday: 10, dailyQuota: 0 })).toBe(0);
    expect(
      syncSuccessRate({
        syncLog: [log(1, 'SUCCESS'), log(2, 'SUCCESS'), log(3, 'FAILED'), log(4, 'PARTIAL')],
      }),
    ).toBe(50);
    expect(syncSuccessRate({ syncLog: [] })).toBe(0);
  });
});

describe('schemas', () => {
  const schema = createConnectSchema([
    { key: 'domain', label: 'Domain', kind: 'DOMAIN' },
    { key: 'account', label: 'Account', kind: 'LAST4' },
    { key: 'ifsc', label: 'IFSC', kind: 'IFSC' },
  ]);

  it('validates each connector setting by its kind', () => {
    expect(
      schema.safeParse({
        syncFrequency: 'DAILY',
        config: { domain: 'demohr.onmicrosoft.com', account: '4417', ifsc: 'HDFC0000060' },
      }).success,
    ).toBe(true);
    const result = schema.safeParse({
      syncFrequency: 'DAILY',
      config: { domain: 'not a domain', account: '123456', ifsc: 'HDFC60' },
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path.join('.')).sort()).toEqual([
      'config.account',
      'config.domain',
      'config.ifsc',
    ]);
  });

  it('accepts only HTTPS webhook URLs with at least one event', () => {
    const valid = { url: 'https://hooks.example.in/hrms', events: ['employee.created'] };
    expect(webhookSchema.safeParse(valid).success).toBe(true);
    expect(webhookSchema.safeParse({ ...valid, url: 'http://hooks.example.in' }).success).toBe(
      false,
    );
    expect(webhookSchema.safeParse({ ...valid, url: 'not a url' }).success).toBe(false);
    expect(webhookSchema.safeParse({ ...valid, events: [] }).success).toBe(false);
  });
});
