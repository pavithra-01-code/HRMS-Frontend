import type { StatusTone } from '@/components/common/StatusBadge';
import type { ID, Option } from '@/types/common/common.types';

export const PRIVACY_ENDPOINTS = {
  overview: '/privacy/overview',
  requestSteps: (requestId: ID) => `/privacy/requests/${requestId}/steps`,
  completeRequest: (requestId: ID) => `/privacy/requests/${requestId}/complete`,
  rejectRequest: (requestId: ID) => `/privacy/requests/${requestId}/reject`,
  policy: (policyId: ID) => `/privacy/policies/${policyId}`,
  legalHold: (policyId: ID) => `/privacy/policies/${policyId}/legal-hold`,
} as const;

export const PRIVACY_ROUTES = { home: '/admin/privacy' } as const;

export const PRIVACY_TABS = ['REQUESTS', 'RETENTION', 'CONSENTS'] as const;
export type PrivacyTab = (typeof PRIVACY_TABS)[number];

export const REQUEST_TYPES = [
  'ACCESS',
  'CORRECTION',
  'ERASURE',
  'PORTABILITY',
  'WITHDRAW_CONSENT',
] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];

export const REQUEST_TYPE_META: Record<
  RequestType,
  { label: string; tone: StatusTone; description: string }
> = {
  ACCESS: {
    label: 'Access',
    tone: 'info',
    description: 'A summary of the personal data we hold and how it is processed',
  },
  CORRECTION: {
    label: 'Correction',
    tone: 'primary',
    description: 'Correct or complete inaccurate personal data',
  },
  ERASURE: {
    label: 'Erasure',
    tone: 'danger',
    description: 'Erase personal data no longer needed, except records the law requires us to keep',
  },
  PORTABILITY: {
    label: 'Portability',
    tone: 'violet',
    description: 'A machine-readable copy of the data the person provided',
  },
  WITHDRAW_CONSENT: {
    label: 'Withdraw consent',
    tone: 'warning',
    description: 'Stop processing that relies on consent',
  },
};

export const REQUEST_TYPE_OPTIONS: Option[] = REQUEST_TYPES.map((type) => ({
  value: type,
  label: REQUEST_TYPE_META[type].label,
}));

export const REQUEST_STATUSES = ['NEW', 'IN_PROGRESS', 'COMPLETED', 'REJECTED'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const REQUEST_STATUS_META: Record<RequestStatus, { label: string; tone: StatusTone }> = {
  NEW: { label: 'New', tone: 'info' },
  IN_PROGRESS: { label: 'In progress', tone: 'primary' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'neutral' },
};

export const REQUEST_STATUS_OPTIONS: Option[] = REQUEST_STATUSES.map((status) => ({
  value: status,
  label: REQUEST_STATUS_META[status].label,
}));

export const OPEN_REQUEST_STATUSES: readonly RequestStatus[] = ['NEW', 'IN_PROGRESS'];

export const REQUESTER_KINDS = ['EMPLOYEE', 'EX_EMPLOYEE', 'CANDIDATE'] as const;
export type RequesterKind = (typeof REQUESTER_KINDS)[number];

export const REQUESTER_KIND_LABELS: Record<RequesterKind, string> = {
  EMPLOYEE: 'Employee',
  EX_EMPLOYEE: 'Former employee',
  CANDIDATE: 'Candidate',
};

export const REQUEST_STEPS = [
  'VERIFY_IDENTITY',
  'LOCATE_DATA',
  'REVIEW_LEGAL_HOLD',
  'FULFIL',
  'NOTIFY',
] as const;
export type RequestStep = (typeof REQUEST_STEPS)[number];

export const REQUEST_STEP_META: Record<RequestStep, { label: string; description: string }> = {
  VERIFY_IDENTITY: {
    label: 'Verify identity',
    description: 'Match the requester to the record with a registered email or OTP',
  },
  LOCATE_DATA: {
    label: 'Locate data',
    description: 'Search HRMS, payroll, documents, recruitment and backups',
  },
  REVIEW_LEGAL_HOLD: {
    label: 'Review legal hold',
    description: 'Exclude records under hold or a statutory retention period',
  },
  FULFIL: { label: 'Fulfil', description: 'Share, correct, erase or stop processing' },
  NOTIFY: { label: 'Notify requester', description: 'Confirm the outcome in writing' },
};

/** Statutory response window, counted in calendar days from receipt. */
export const STATUTORY_RESPONSE_DAYS = 30;
export const DUE_SOON_DAYS = 7;

export const SLA_STATES = [
  'OVERDUE',
  'DUE_SOON',
  'ON_TRACK',
  'CLOSED_ON_TIME',
  'CLOSED_LATE',
] as const;
export type SlaState = (typeof SLA_STATES)[number];

export const SLA_STATE_META: Record<SlaState, { label: string; tone: StatusTone }> = {
  OVERDUE: { label: 'Overdue', tone: 'danger' },
  DUE_SOON: { label: 'Due soon', tone: 'warning' },
  ON_TRACK: { label: 'On track', tone: 'neutral' },
  CLOSED_ON_TIME: { label: 'Closed on time', tone: 'success' },
  CLOSED_LATE: { label: 'Closed late', tone: 'danger' },
};

export const REJECT_REASONS = [
  'IDENTITY_NOT_VERIFIED',
  'STATUTORY_RETENTION',
  'LEGAL_HOLD',
  'DUPLICATE',
  'MANIFESTLY_UNFOUNDED',
] as const;
export type RejectReason = (typeof REJECT_REASONS)[number];

export const REJECT_REASON_LABELS: Record<RejectReason, string> = {
  IDENTITY_NOT_VERIFIED: 'Identity could not be verified',
  STATUTORY_RETENTION: 'Records must be kept by law',
  LEGAL_HOLD: 'Data is under legal hold',
  DUPLICATE: 'Duplicate of an earlier request',
  MANIFESTLY_UNFOUNDED: 'Manifestly unfounded or excessive',
};

export const REJECT_REASON_OPTIONS: Option[] = REJECT_REASONS.map((reason) => ({
  value: reason,
  label: REJECT_REASON_LABELS[reason],
}));

export const DATA_CATEGORIES = [
  'EX_EMPLOYEE_RECORDS',
  'PAYROLL_RECORDS',
  'ATTENDANCE_LOGS',
  'REJECTED_CANDIDATES',
  'DOCUMENTS',
  'AUDIT_LOGS',
  'EXIT_INTERVIEWS',
] as const;
export type DataCategory = (typeof DATA_CATEGORIES)[number];

export const DATA_CATEGORY_META: Record<DataCategory, { label: string; trigger: string }> = {
  EX_EMPLOYEE_RECORDS: { label: 'Ex-employee records', trigger: 'after the last working day' },
  PAYROLL_RECORDS: { label: 'Payroll records', trigger: 'after the pay period' },
  ATTENDANCE_LOGS: { label: 'Attendance logs', trigger: 'after the punch date' },
  REJECTED_CANDIDATES: {
    label: 'Recruitment candidates (rejected)',
    trigger: 'after the application closes',
  },
  DOCUMENTS: { label: 'Employee documents', trigger: 'after the employee exits' },
  AUDIT_LOGS: { label: 'Audit logs', trigger: 'after the event' },
  EXIT_INTERVIEWS: { label: 'Exit interview responses', trigger: 'after the interview' },
};

/** The retention category that holds most of a requester's personal data. */
export const REQUESTER_DATA_CATEGORY: Partial<Record<RequesterKind, DataCategory>> = {
  EX_EMPLOYEE: 'EX_EMPLOYEE_RECORDS',
  CANDIDATE: 'REJECTED_CANDIDATES',
};

export const RETENTION_ACTIONS = ['DELETE', 'ANONYMISE', 'ARCHIVE'] as const;
export type RetentionAction = (typeof RETENTION_ACTIONS)[number];

export const RETENTION_ACTION_META: Record<RetentionAction, { label: string; tone: StatusTone }> = {
  DELETE: { label: 'Delete', tone: 'danger' },
  ANONYMISE: { label: 'Anonymise', tone: 'violet' },
  ARCHIVE: { label: 'Archive', tone: 'info' },
};

export const RETENTION_ACTION_OPTIONS: Option[] = RETENTION_ACTIONS.map((action) => ({
  value: action,
  label: RETENTION_ACTION_META[action].label,
}));

export const RETENTION_LIMITS = { minMonths: 1, maxMonths: 240 } as const;

/** Records whose purge date falls within this many days count as scheduled. */
export const PURGE_WINDOW_DAYS = 30;

/** Consent rates at or above this share are shown as healthy (%). */
export const CONSENT_HEALTHY_PERCENT = 80;

export const PRIVACY_TEXT_LIMITS = { reasonMax: 500, legalBasisMax: 200 } as const;
