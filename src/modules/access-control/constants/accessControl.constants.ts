import type { StatusTone } from '@/components/common/StatusBadge';
import type { PERMISSIONS } from '@/permissions/permissions';
import type { ID, Option } from '@/types/common/common.types';

export const ACCESS_CONTROL_ENDPOINTS = {
  overview: '/access/overview',
  roles: '/access/roles',
  rolePermissions: (roleId: ID) => `/access/roles/${roleId}/permissions`,
  invites: '/access/users/invites',
  userRoles: (userId: ID) => `/access/users/${userId}/roles`,
  userMfaReset: (userId: ID) => `/access/users/${userId}/mfa/reset`,
  userStatus: (userId: ID) => `/access/users/${userId}/status`,
  fieldSecurity: '/access/field-security',
  impersonation: '/access/impersonation',
  impersonationSessions: '/access/impersonation/sessions',
  impersonationEnd: (sessionId: ID) => `/access/impersonation/sessions/${sessionId}/end`,
} as const;

export const ACCESS_CONTROL_ROUTES = {
  roles: '/admin/access',
  fieldSecurity: '/admin/field-security',
  impersonate: '/admin/impersonate',
} as const;

export const ACCESS_TABS = ['ROLES', 'USERS'] as const;
export type AccessTab = (typeof ACCESS_TABS)[number];

export const USER_STATUSES = ['ACTIVE', 'INVITED', 'SUSPENDED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const USER_STATUS_META: Record<UserStatus, { label: string; tone: StatusTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  INVITED: { label: 'Invited', tone: 'info' },
  SUSPENDED: { label: 'Suspended', tone: 'danger' },
};

export const USER_STATUS_OPTIONS: Option[] = USER_STATUSES.map((status) => ({
  value: status,
  label: USER_STATUS_META[status].label,
}));

export const USER_ACTIONS = ['VIEW', 'CHANGE_ROLES', 'RESET_MFA', 'SUSPEND', 'REACTIVATE'] as const;
export type UserAction = (typeof USER_ACTIONS)[number];

export const ROLE_KINDS = ['BUILT_IN', 'CUSTOM'] as const;
export type RoleKind = (typeof ROLE_KINDS)[number];

export const ROLE_KIND_META: Record<RoleKind, { label: string; tone: StatusTone }> = {
  BUILT_IN: { label: 'Built-in', tone: 'neutral' },
  CUSTOM: { label: 'Custom', tone: 'violet' },
};

export type PermissionResource = keyof typeof PERMISSIONS;

export const PERMISSION_RESOURCE_LABELS: Record<PermissionResource, string> = {
  DASHBOARD: 'Dashboard',
  EMPLOYEE: 'Employees',
  APPROVAL: 'Approvals',
  ORGANIZATION: 'Organisation',
  DOCUMENT: 'Documents',
  RECRUITMENT: 'Recruitment',
  ONBOARDING: 'Onboarding',
  OFFBOARDING: 'Offboarding',
  ATTENDANCE: 'Attendance',
  SHIFT: 'Shifts',
  LEAVE: 'Leave',
  SPL: 'Special Permission Leave',
  HOLIDAY: 'Holidays',
  PAYROLL: 'Payroll',
  PERFORMANCE: 'Performance',
  LEARNING: 'Learning',
  ENGAGEMENT: 'Engagement',
  HELPDESK: 'Helpdesk',
  COMMUNICATIONS: 'Communications',
  REPORT: 'Reports',
  BILLING: 'Licences & billing',
  INTEGRATION: 'Integrations',
  CUSTOMIZATION: 'Customisation',
  ACCESS: 'Access control',
  AUDIT: 'Audit trail',
  PRIVACY: 'Data privacy',
  AI: 'AI agents',
  ANALYTICS: 'Analytics',
  SYSTEM: 'System',
  TIME_CONFIG: 'Time configuration',
  GLOBAL_PAYROLL: 'Global Payroll',
  LOAN: 'Loans & Advances',
  EMS: 'Employee Management',
};

export const ROLE_LIMITS = { nameMax: 60, descriptionMax: 240 } as const;

/** "Copy permissions from" choice that starts the new role with no permissions. */
export const START_BLANK = 'NONE';
