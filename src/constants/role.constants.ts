export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  HR_ADMIN: 'HR_ADMIN',
  FINANCE: 'FINANCE',
  MANAGER: 'MANAGER',
  TEAM_LEAD: 'TEAM_LEAD',
  MEMBER: 'MEMBER',
} as const;

export type BuiltInRoleId = (typeof ROLES)[keyof typeof ROLES];

/** Clients may define custom roles in the backend, so role IDs are open-ended strings. */
export type RoleId = BuiltInRoleId | (string & {});

/** Config maps keyed by role (navigation, dashboards) fall back to this key. */
export const DEFAULT_ROLE_KEY = 'default';
