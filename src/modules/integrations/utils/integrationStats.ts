import { parseISO, subHours } from 'date-fns';

import {
  CONNECTOR_CATEGORIES,
  STATUS_TABS,
  type ConnectorCategory,
  type StatusTab,
} from '../constants/integrations.constants';
import type { ApiUsage, Connector } from '../types/integrations.types';

/** Connected, syncing and failing connectors all hold a live connection. */
export const isConnected = (connector: Pick<Connector, 'status'>) =>
  connector.status !== 'NOT_CONNECTED';

export function matchesTab(connector: Pick<Connector, 'status'>, tab: StatusTab): boolean {
  switch (tab) {
    case 'ALL':
      return true;
    case 'CONNECTED':
      return connector.status === 'CONNECTED' || connector.status === 'SYNCING';
    case 'ERROR':
      return connector.status === 'ERROR';
    case 'NOT_CONNECTED':
      return connector.status === 'NOT_CONNECTED';
  }
}

export function tabCounts(connectors: readonly Connector[]): Record<StatusTab, number> {
  return Object.fromEntries(
    STATUS_TABS.map((tab) => [tab, connectors.filter((item) => matchesTab(item, tab)).length]),
  ) as Record<StatusTab, number>;
}

interface ConnectorFilters {
  tab: StatusTab;
  category?: string;
  search: string;
}

export function filterConnectors(
  connectors: readonly Connector[],
  { tab, category, search }: ConnectorFilters,
): Connector[] {
  const needle = search.trim().toLowerCase();
  return connectors.filter(
    (connector) =>
      matchesTab(connector, tab) &&
      (!category || connector.category === category) &&
      (!needle ||
        connector.name.toLowerCase().includes(needle) ||
        connector.vendor.toLowerCase().includes(needle)),
  );
}

/** Groups in catalogue order; categories without connectors are left out. */
export function groupByCategory(
  connectors: readonly Connector[],
): Array<{ category: ConnectorCategory; connectors: Connector[] }> {
  return CONNECTOR_CATEGORIES.map((category) => ({
    category,
    connectors: connectors.filter((connector) => connector.category === category),
  })).filter((group) => group.connectors.length > 0);
}

/** Failed syncs in the last `hours`, and how many connectors they hit. */
export function recentSyncFailures(connectors: readonly Connector[], hours: number, now: Date) {
  const since = subHours(now, hours);
  let failures = 0;
  let affected = 0;
  for (const connector of connectors) {
    const count = connector.syncLog.filter(
      (entry) => entry.result === 'FAILED' && parseISO(entry.at) >= since,
    ).length;
    failures += count;
    if (count) affected += 1;
  }
  return { failures, affected };
}

export const quotaPercent = ({ callsToday, dailyQuota }: ApiUsage) =>
  dailyQuota ? Math.round((callsToday / dailyQuota) * 100) : 0;

/** Share of syncs in the log that fully succeeded. */
export function syncSuccessRate(connector: Pick<Connector, 'syncLog'>): number {
  const total = connector.syncLog.length;
  if (!total) return 0;
  const ok = connector.syncLog.filter((entry) => entry.result === 'SUCCESS').length;
  return Math.round((ok / total) * 100);
}
