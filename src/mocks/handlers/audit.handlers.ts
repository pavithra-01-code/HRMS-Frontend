import {
  AUDIT_ACTIONS,
  AUDIT_ENDPOINTS,
  AUDIT_EXPORT_LIMIT,
  AUDIT_MODULES,
  AUDIT_SEVERITIES,
} from '@/modules/audit/constants/audit.constants';
import type {
  AuditEvent,
  AuditSummaryParams,
  ReviewPayload,
} from '@/modules/audit/types/audit.types';
import { matchesAuditFilters, oneOf, summarizeAudit } from '@/modules/audit/utils/auditTrail';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Paginated } from '@/types/api/api.types';
import type { Option } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';

import { auditActorFor, createAuditEvents, ipFor, OFFICE_NETWORK } from '../data/audit';
import { createRandom } from '../data/random';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const DEFAULT_PAGE_SIZE = 20;
const SEVERITY_RANK = { INFO: 0, NOTICE: 1, CRITICAL: 2 } as const;

let events: AuditEvent[] = createAuditEvents();
const random = createRandom(708);

function filtersFrom(source: Record<string, unknown>): AuditSummaryParams {
  const text = (key: string) => {
    const value = source[key];
    return typeof value === 'string' && value !== '' ? value : undefined;
  };
  const today = toISODate(new Date());
  return {
    module: oneOf(AUDIT_MODULES, text('module')),
    action: oneOf(AUDIT_ACTIONS, text('action')),
    severity: oneOf(AUDIT_SEVERITIES, text('severity')),
    actorId: text('actorId'),
    from: text('from') ?? today,
    to: text('to') ?? today,
    search: text('search'),
  };
}

const filtered = (filters: AuditSummaryParams) =>
  events.filter((event) => matchesAuditFilters(event, filters));

function list({ query }: MockRequest): Paginated<AuditEvent> {
  const page = Math.max(Number(query.page) || 1, 1);
  const pageSize = Math.max(Number(query.pageSize) || DEFAULT_PAGE_SIZE, 1);
  let rows = filtered(filtersFrom(query));
  const direction = query.sortDir === 'asc' ? 1 : -1;
  if (query.sortBy === 'severity') {
    rows = [...rows].sort(
      (a, b) =>
        (SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]) * direction ||
        b.timestamp.localeCompare(a.timestamp),
    );
  } else if (query.sortBy === 'timestamp' && direction === 1) {
    rows = [...rows].reverse();
  }
  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    page,
    pageSize,
    total: rows.length,
    totalPages: Math.ceil(rows.length / pageSize),
  };
}

export const auditHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: AUDIT_ENDPOINTS.events,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.AUDIT.VIEW);
      return { data: list(request) };
    },
  },
  {
    method: 'GET',
    path: AUDIT_ENDPOINTS.summary,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.AUDIT.VIEW);
      const filters = filtersFrom(request.query);
      return { data: summarizeAudit(filtered(filters), filters.from, filters.to) };
    },
  },
  {
    method: 'GET',
    path: AUDIT_ENDPOINTS.actors,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.AUDIT.VIEW);
      const actors = new Map<string, Option>();
      for (const event of events) {
        actors.set(event.actor.id, { value: event.actor.id, label: event.actor.name });
      }
      return { data: [...actors.values()].sort((a, b) => a.label.localeCompare(b.label)) };
    },
  },
  {
    method: 'POST',
    path: AUDIT_ENDPOINTS.exports,
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.AUDIT.VIEW);
      const filters = filtersFrom((request.body ?? {}) as Record<string, unknown>);
      const rows = filtered(filters);
      const items = rows.slice(0, AUDIT_EXPORT_LIMIT);
      const logged: AuditEvent = {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString(),
        module: 'SETTINGS',
        action: 'EXPORT',
        severity: 'NOTICE',
        actor: auditActorFor(user),
        summary: `Exported the audit trail (${items.length} events)`,
        entityType: 'Audit trail',
        entityId: `${filters.from}_${filters.to}`,
        entityLabel: `Audit trail · ${filters.from} to ${filters.to}`,
        ipAddress: ipFor(random, OFFICE_NETWORK),
        location: OFFICE_NETWORK.location,
        device: 'Chrome 129 · Windows 11',
        requestId: `req_${Date.now()}`,
        changes: [],
      };
      events = [logged, ...events];
      return { status: 201, data: { items, truncated: rows.length > items.length } };
    },
  },
  {
    method: 'POST',
    path: AUDIT_ENDPOINTS.review(':eventId'),
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.AUDIT.VIEW);
      const event = events.find((item) => item.id === request.params.eventId);
      if (!event) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Event not found' });
      if (event.severity !== 'CRITICAL') {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Only critical events need a review',
        });
      }
      if (event.review) {
        throw new MockHttpError(409, { code: 'CONFLICT', message: 'Already reviewed' });
      }
      if (event.actor.id === user.id) {
        throw new MockHttpError(403, {
          code: 'FORBIDDEN',
          message: 'A second administrator must review your own critical actions.',
        });
      }
      const payload = request.body as ReviewPayload;
      const reviewed: AuditEvent = {
        ...event,
        review: { by: user.fullName, at: new Date().toISOString(), note: payload.note.trim() },
      };
      events = events.map((item) => (item === event ? reviewed : item));
      return { data: reviewed };
    },
  },
];
