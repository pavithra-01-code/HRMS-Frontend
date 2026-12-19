import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { ID } from '@/types/common/common.types';

export const SYSTEM_ENDPOINTS = {
  health: '/system/health',
  jobRun: (jobId: ID) => `/system/jobs/${jobId}/run`,
  jobRetry: (jobId: ID) => `/system/jobs/${jobId}/retry`,
  jobPause: (jobId: ID) => `/system/jobs/${jobId}/pause`,
} as const;

export const SYSTEM_ROUTES = { health: '/admin/system-health' } as const;

export const SERVICE_KEYS = [
  'api',
  'auth',
  'database',
  'storage',
  'messaging',
  'payroll',
  'ai',
  'biometric',
] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];
/** The service whose latency headlines the page and the response-time chart. */
export const LATENCY_SERVICE_KEY: ServiceKey = 'api';

export const SERVICE_STATUSES = ['OPERATIONAL', 'DEGRADED', 'OUTAGE'] as const;
export type ServiceStatus = (typeof SERVICE_STATUSES)[number];

export const SERVICE_STATUS_META: Record<
  ServiceStatus,
  { label: string; tone: StatusTone; summary: string }
> = {
  OPERATIONAL: { label: 'Operational', tone: 'success', summary: 'All systems operational' },
  DEGRADED: { label: 'Degraded', tone: 'warning', summary: 'Some services are degraded' },
  OUTAGE: { label: 'Outage', tone: 'danger', summary: 'A service is down' },
};

export const JOB_STATUSES = ['SUCCESS', 'FAILED', 'RUNNING', 'QUEUED'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_META: Record<JobStatus, { label: string; tone: StatusTone }> = {
  SUCCESS: { label: 'Succeeded', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
  RUNNING: { label: 'Running', tone: 'info' },
  QUEUED: { label: 'Queued', tone: 'neutral' },
};

export const JOB_STATUS_OPTIONS = JOB_STATUSES.map((status) => ({
  value: status,
  label: JOB_STATUS_META[status].label,
}));

export const LOG_LEVELS = ['INFO', 'WARN', 'ERROR'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export const TIMELINE_KINDS = ['INCIDENT', 'MAINTENANCE'] as const;
export type TimelineKind = (typeof TIMELINE_KINDS)[number];

export const TIMELINE_KIND_META: Record<TimelineKind, { label: string; tone: AccentTone }> = {
  INCIDENT: { label: 'Incident', tone: 'danger' },
  MAINTENANCE: { label: 'Maintenance', tone: 'info' },
};

export const TIMELINE_STATES = ['SCHEDULED', 'INVESTIGATING', 'MONITORING', 'RESOLVED'] as const;
export type TimelineState = (typeof TIMELINE_STATES)[number];

export const TIMELINE_STATE_META: Record<TimelineState, { label: string; tone: StatusTone }> = {
  SCHEDULED: { label: 'Scheduled', tone: 'info' },
  INVESTIGATING: { label: 'Investigating', tone: 'danger' },
  MONITORING: { label: 'Monitoring', tone: 'warning' },
  RESOLVED: { label: 'Resolved', tone: 'success' },
};

/** Uptime targets for colouring: at or above SLA is healthy, below WARN is a problem. */
export const UPTIME_SLA = 99.9;
export const UPTIME_WARN = 99.5;
/** p95 latency above this (ms) is called out. */
export const LATENCY_WARN_MS = 800;
/** Daily downtime (minutes) at or above this is shown as a bad day rather than a blip. */
export const DOWNTIME_BAD_DAY_MIN = 30;
/** Queue depth above this is called out. */
export const QUEUE_WARN_DEPTH = 100;
export const UPTIME_WINDOW_DAYS = 30;
export const FAILED_WINDOW_HOURS = 24;
/** How often the page polls while a job is running. */
export const JOB_POLL_MS = 2000;
