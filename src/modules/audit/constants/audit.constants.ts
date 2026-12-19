import type { StatusTone } from '@/components/common/StatusBadge';
import type { ID, Option } from '@/types/common/common.types';

export const AUDIT_ENDPOINTS = {
  events: '/audit/events',
  summary: '/audit/summary',
  actors: '/audit/actors',
  exports: '/audit/exports',
  review: (eventId: ID) => `/audit/events/${eventId}/review`,
} as const;

export const AUDIT_ROUTES = { home: '/admin/audit' } as const;

export const AUDIT_MODULES = [
  'EMPLOYEE',
  'PAYROLL',
  'LEAVE',
  'ATTENDANCE',
  'ACCESS',
  'DOCUMENTS',
  'SETTINGS',
  'AUTH',
] as const;
export type AuditModule = (typeof AUDIT_MODULES)[number];

export const AUDIT_MODULE_LABELS: Record<AuditModule, string> = {
  EMPLOYEE: 'Employee',
  PAYROLL: 'Payroll',
  LEAVE: 'Leave',
  ATTENDANCE: 'Attendance',
  ACCESS: 'Access',
  DOCUMENTS: 'Documents',
  SETTINGS: 'Settings',
  AUTH: 'Sign-in',
};

export const AUDIT_MODULE_OPTIONS: Option[] = AUDIT_MODULES.map((module) => ({
  value: module,
  label: AUDIT_MODULE_LABELS[module],
}));

export const AUDIT_ACTIONS = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'LOGIN',
  'EXPORT',
  'APPROVE',
  'IMPERSONATE',
  'PERMISSION_CHANGE',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ACTION_META: Record<AuditAction, { label: string; tone: StatusTone }> = {
  CREATE: { label: 'Create', tone: 'success' },
  UPDATE: { label: 'Update', tone: 'info' },
  DELETE: { label: 'Delete', tone: 'danger' },
  LOGIN: { label: 'Sign-in', tone: 'neutral' },
  EXPORT: { label: 'Export / download', tone: 'warning' },
  APPROVE: { label: 'Approve', tone: 'primary' },
  IMPERSONATE: { label: 'Impersonate', tone: 'violet' },
  PERMISSION_CHANGE: { label: 'Permission change', tone: 'violet' },
};

export const AUDIT_ACTION_OPTIONS: Option[] = AUDIT_ACTIONS.map((action) => ({
  value: action,
  label: AUDIT_ACTION_META[action].label,
}));

/** Actions that move personal data out of the system. */
export const EGRESS_ACTIONS: readonly AuditAction[] = ['EXPORT'];

export const AUDIT_SEVERITIES = ['INFO', 'NOTICE', 'CRITICAL'] as const;
export type AuditSeverity = (typeof AUDIT_SEVERITIES)[number];

export const AUDIT_SEVERITY_META: Record<
  AuditSeverity,
  { label: string; tone: StatusTone; color: string }
> = {
  INFO: { label: 'Info', tone: 'info', color: 'var(--info)' },
  NOTICE: { label: 'Notice', tone: 'warning', color: 'var(--warning)' },
  CRITICAL: { label: 'Critical', tone: 'danger', color: 'var(--destructive)' },
};

export const AUDIT_SEVERITY_OPTIONS: Option[] = AUDIT_SEVERITIES.map((severity) => ({
  value: severity,
  label: AUDIT_SEVERITY_META[severity].label,
}));

export const DATE_PRESETS = ['TODAY', 'LAST_7_DAYS', 'LAST_30_DAYS'] as const;
export type DatePreset = (typeof DATE_PRESETS)[number];

export const DATE_PRESET_META: Record<DatePreset, { label: string; days: number }> = {
  TODAY: { label: 'Today', days: 1 },
  LAST_7_DAYS: { label: '7 days', days: 7 },
  LAST_30_DAYS: { label: '30 days', days: 30 },
};

export const DEFAULT_DATE_PRESET: DatePreset = 'LAST_30_DAYS';

export const AUDIT_FILTER_KEYS = ['module', 'action', 'severity', 'actorId'] as const;
export type AuditFilterKey = (typeof AUDIT_FILTER_KEYS)[number];

export const AUDIT_TABLE_KEY = 'audit.events';

/** Upper bound on rows in one CSV export, as enforced by the backend. */
export const AUDIT_EXPORT_LIMIT = 5000;

/** Stands in for sensitive values in diffs; the backend never sends the real value. */
export const MASKED_VALUE = '••••••';

export const REVIEW_NOTE_MAX = 500;
