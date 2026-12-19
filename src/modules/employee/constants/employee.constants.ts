import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import { PERMISSIONS } from '@/permissions/permissions';
import type { ID } from '@/types/common/common.types';

/** Any read scope (all / department / team) opens the directory; the backend filters rows. */
export const EMPLOYEE_VIEW_PERMISSIONS = [
  PERMISSIONS.EMPLOYEE.VIEW_ALL,
  PERMISSIONS.EMPLOYEE.VIEW_DEPARTMENT,
  PERMISSIONS.EMPLOYEE.VIEW_TEAM,
] as const;

export const EMPLOYEE_ENDPOINTS = {
  list: '/employees',
  detail: (id: ID) => `/employees/${id}`,
  stats: '/employees/stats',
  departments: '/lookups/departments',
} as const;

export const EMPLOYEE_ROUTES = {
  list: '/employees',
  create: '/employees/new',
  detail: (id: ID) => `/employees/${id}`,
  edit: (id: ID) => `/employees/${id}/edit`,
} as const;

/** Entity key for client field rules / custom fields, and table key for column config. */
export const EMPLOYEE_ENTITY = 'employee';
export const EMPLOYEE_TABLE_KEY = 'employee.list';

export const EMPLOYEE_FILTER_KEYS = ['status', 'departmentId'] as const;

export const EMPLOYEE_STATUSES = ['ACTIVE', 'PROBATION', 'ON_LEAVE', 'INACTIVE'] as const;
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

export const EMPLOYEE_STATUS_META: Record<EmployeeStatus, { label: string; tone: StatusTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  PROBATION: { label: 'Probation', tone: 'info' },
  ON_LEAVE: { label: 'On leave', tone: 'warning' },
  INACTIVE: { label: 'Inactive', tone: 'neutral' },
};

export const EMPLOYMENT_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN'] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  CONTRACT: 'Contract',
  INTERN: 'Intern',
};

export const WORK_MODES = ['ONSITE', 'REMOTE', 'HYBRID'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const WORK_MODE_META: Record<WorkMode, { label: string; tone: AccentTone }> = {
  ONSITE: { label: 'Onsite Work', tone: 'primary' },
  REMOTE: { label: 'Remote Work', tone: 'warning' },
  HYBRID: { label: 'Hybrid', tone: 'success' },
};

/** A full working week; the directory's work-hours bar fills up to this. */
export const WEEKLY_TARGET_MINUTES = 40 * 60;

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Other'] as const;
