import { eachDayOfInterval, format, parseISO, subDays } from 'date-fns';

import { toISODate } from '@/utils/date/parseDate';

import {
  AUDIT_MODULES,
  DATE_PRESET_META,
  EGRESS_ACTIONS,
  MASKED_VALUE,
  type DatePreset,
} from '../constants/audit.constants';
import type {
  ActivityBucket,
  AuditChange,
  AuditEvent,
  AuditSummary,
  AuditSummaryParams,
} from '../types/audit.types';

const HOURS_PER_DAY = 24;

/** Narrows a URL value to one of the allowed values, or undefined. */
export const oneOf = <T extends string>(values: readonly T[], value: string | undefined) =>
  values.find((item) => item === value);

/** Inclusive calendar-date range ending today. */
export function rangeForPreset(preset: DatePreset, now = new Date()) {
  return {
    from: toISODate(subDays(now, DATE_PRESET_META[preset].days - 1)),
    to: toISODate(now),
  };
}

type Snapshot = Record<string, string | null | undefined>;

/** Changed fields between two snapshots; sensitive fields keep only the fact of the change. */
export function buildDiff(
  before: Snapshot,
  after: Snapshot,
  sensitiveFields: readonly string[] = [],
): AuditChange[] {
  const fields = [...new Set([...Object.keys(after), ...Object.keys(before)])];
  return fields.flatMap((field) => {
    const previous = before[field] ?? null;
    const next = after[field] ?? null;
    if (previous === next) return [];
    const sensitive = sensitiveFields.includes(field);
    const mask = (value: string | null) => (sensitive && value !== null ? MASKED_VALUE : value);
    return [{ field, before: mask(previous), after: mask(next), sensitive }];
  });
}

const eventDay = (event: Pick<AuditEvent, 'timestamp'>) => toISODate(parseISO(event.timestamp));

export function matchesAuditFilters(event: AuditEvent, filters: AuditSummaryParams): boolean {
  const day = eventDay(event);
  const needle = filters.search?.trim().toLowerCase();
  return (
    day >= filters.from &&
    day <= filters.to &&
    (!filters.module || event.module === filters.module) &&
    (!filters.action || event.action === filters.action) &&
    (!filters.severity || event.severity === filters.severity) &&
    (!filters.actorId || event.actor.id === filters.actorId) &&
    (!needle ||
      [event.summary, event.entityLabel, event.actor.name, event.ipAddress].some((value) =>
        value.toLowerCase().includes(needle),
      ))
  );
}

const emptyBucket = (label: string): ActivityBucket => ({
  label,
  info: 0,
  notice: 0,
  critical: 0,
});

const SEVERITY_KEY = { INFO: 'info', NOTICE: 'notice', CRITICAL: 'critical' } as const;

/** Events per hour for a single day, per day otherwise, split by severity. */
export function activityBuckets(
  events: readonly AuditEvent[],
  from: string,
  to: string,
): Pick<AuditSummary, 'granularity' | 'activity'> {
  const hourly = from === to;
  const labels = hourly
    ? Array.from({ length: HOURS_PER_DAY }, (_, hour) => `${String(hour).padStart(2, '0')}:00`)
    : eachDayOfInterval({ start: parseISO(from), end: parseISO(to) }).map(toISODate);
  const buckets = new Map(labels.map((label) => [label, emptyBucket(label)]));
  for (const event of events) {
    const label = hourly ? format(parseISO(event.timestamp), 'HH:00') : eventDay(event);
    const bucket = buckets.get(label);
    if (bucket) bucket[SEVERITY_KEY[event.severity]] += 1;
  }
  return { granularity: hourly ? 'HOUR' : 'DAY', activity: [...buckets.values()] };
}

export function summarizeAudit(
  events: readonly AuditEvent[],
  from: string,
  to: string,
): AuditSummary {
  const critical = events.filter((event) => event.severity === 'CRITICAL');
  return {
    total: events.length,
    critical: critical.length,
    criticalOpen: critical.filter((event) => !event.review).length,
    uniqueActors: new Set(events.map((event) => event.actor.id)).size,
    egress: events.filter((event) => EGRESS_ACTIONS.includes(event.action)).length,
    ...activityBuckets(events, from, to),
    byModule: AUDIT_MODULES.map((module) => ({
      module,
      count: events.filter((event) => event.module === module).length,
    }))
      .filter((row) => row.count > 0)
      .sort((a, b) => b.count - a.count),
  };
}

export const needsReview = (event: Pick<AuditEvent, 'severity' | 'review'>) =>
  event.severity === 'CRITICAL' && !event.review;
