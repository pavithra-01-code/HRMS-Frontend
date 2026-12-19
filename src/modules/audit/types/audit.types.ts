import type { ListParams } from '@/types/api/api.types';
import type { ID } from '@/types/common/common.types';

import type { AuditAction, AuditModule, AuditSeverity } from '../constants/audit.constants';

export interface AuditActor {
  id: ID;
  name: string;
  avatarUrl?: string;
  /** Role or system identity, e.g. "HR admin" or "Scheduled job". */
  role: string;
}

export interface AuditChange {
  field: string;
  before: string | null;
  after: string | null;
  /** Values are masked by the backend; only the fact of the change is visible. */
  sensitive: boolean;
}

export interface AuditReview {
  by: string;
  at: string;
  note: string;
}

export interface AuditEvent {
  id: ID;
  timestamp: string;
  module: AuditModule;
  action: AuditAction;
  severity: AuditSeverity;
  actor: AuditActor;
  summary: string;
  entityType: string;
  entityId: string;
  entityLabel: string;
  ipAddress: string;
  location: string;
  device: string;
  requestId: string;
  changes: AuditChange[];
  review?: AuditReview;
}

export interface AuditFilters {
  module?: AuditModule;
  action?: AuditAction;
  severity?: AuditSeverity;
  actorId?: ID;
  /** Inclusive calendar dates (yyyy-MM-dd). */
  from: string;
  to: string;
}

export type AuditListParams = ListParams & AuditFilters;

export type AuditSummaryParams = AuditFilters & { search?: string };

export interface ActivityBucket {
  /** Day (yyyy-MM-dd) or hour of day ("09:00"). */
  label: string;
  info: number;
  notice: number;
  critical: number;
}

export interface AuditSummary {
  total: number;
  critical: number;
  criticalOpen: number;
  uniqueActors: number;
  egress: number;
  /** Hourly for a single day, daily otherwise. */
  granularity: 'HOUR' | 'DAY';
  activity: ActivityBucket[];
  byModule: Array<{ module: AuditModule; count: number }>;
}

export interface AuditExportResult {
  items: AuditEvent[];
  truncated: boolean;
}

export interface ReviewPayload {
  note: string;
}
