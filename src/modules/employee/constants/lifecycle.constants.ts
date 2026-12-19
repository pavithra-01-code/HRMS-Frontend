import type { StatusTone } from '@/components/common/StatusBadge';
import type { ID } from '@/types/common/common.types';

/** Bulk import (HR-4), probation (HR-10) and movements (HR-11). */
export const LIFECYCLE_ENDPOINTS = {
  imports: '/employees/imports',
  probation: '/employees/probation',
  probationDecision: (id: ID) => `/employees/probation/${id}/decision`,
  movements: '/employees/movements',
} as const;

export const LIFECYCLE_ROUTES = {
  import: '/employees/import',
  probation: '/employees/probation',
  movements: '/employees/movements',
} as const;

/** Months of probation for a new joiner. */
export const PROBATION_MONTHS = 3;
/** Probations ending within this many days are flagged as due. */
export const PROBATION_DUE_SOON_DAYS = 30;
export const PROBATION_EXTENSION_MONTHS = [1, 2, 3] as const;

export const PROBATION_REVIEW_STATES = ['AWAITING_REVIEW', 'RECOMMENDED', 'AT_RISK'] as const;
export type ProbationReviewState = (typeof PROBATION_REVIEW_STATES)[number];

export const PROBATION_REVIEW_META: Record<
  ProbationReviewState,
  { label: string; tone: StatusTone }
> = {
  AWAITING_REVIEW: { label: 'Awaiting review', tone: 'neutral' },
  RECOMMENDED: { label: 'Recommended', tone: 'success' },
  AT_RISK: { label: 'At risk', tone: 'danger' },
};

export const PROBATION_DECISIONS = ['CONFIRM', 'EXTEND'] as const;
export type ProbationDecision = (typeof PROBATION_DECISIONS)[number];

export const MOVEMENT_TYPES = ['PROMOTION', 'TRANSFER', 'ROLE_CHANGE'] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

export const MOVEMENT_TYPE_META: Record<MovementType, { label: string; tone: StatusTone }> = {
  PROMOTION: { label: 'Promotion', tone: 'success' },
  TRANSFER: { label: 'Transfer', tone: 'info' },
  ROLE_CHANGE: { label: 'Role change', tone: 'violet' },
};

export const MOVEMENT_STATUSES = ['PENDING', 'APPROVED', 'EFFECTIVE', 'REJECTED'] as const;
export type MovementStatus = (typeof MOVEMENT_STATUSES)[number];

export const MOVEMENT_STATUS_META: Record<MovementStatus, { label: string; tone: StatusTone }> = {
  PENDING: { label: 'Pending approval', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'info' },
  EFFECTIVE: { label: 'Effective', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'neutral' },
};

/** Columns a bulk-import file is mapped onto, in template order. */
export const IMPORT_FIELDS = [
  { key: 'firstName', label: 'First name', required: true },
  { key: 'lastName', label: 'Last name', required: true },
  { key: 'workEmail', label: 'Work email', required: true },
  { key: 'department', label: 'Department', required: true },
  { key: 'designation', label: 'Designation', required: true },
  { key: 'employmentType', label: 'Employment type', required: true },
  { key: 'dateOfJoining', label: 'Date of joining', required: true },
  { key: 'phone', label: 'Phone', required: false },
] as const;
export type ImportFieldKey = (typeof IMPORT_FIELDS)[number]['key'];

export const IMPORT_TEMPLATE_FILENAME = 'employee-import-template.csv';
