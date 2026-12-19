import {
  DEFAULT_ROLE_KEY,
  ROLES,
  type BuiltInRoleId,
  type RoleId,
} from '@/constants/role.constants';
import type { DashboardPlacement, NavigationLayout } from '@/types/client/client.types';

import { financeRole } from './finance/finance.role';
import { hrAdminRole } from './hr-admin/hr-admin.role';
import { managerRole } from './manager/manager.role';
import { memberRole } from './member/member.role';
import type { RoleDefinition, RoleScreen } from './role.types';
import { superAdminRole } from './super-admin/super-admin.role';
import { teamLeadRole } from './team-lead/team-lead.role';

/** Every built-in role, one folder each. Custom roles come from the backend at runtime. */
export const ROLE_REGISTRY: Readonly<Record<BuiltInRoleId, RoleDefinition>> = {
  [ROLES.SUPER_ADMIN]: superAdminRole,
  [ROLES.HR_ADMIN]: hrAdminRole,
  [ROLES.FINANCE]: financeRole,
  [ROLES.MANAGER]: managerRole,
  [ROLES.TEAM_LEAD]: teamLeadRole,
  [ROLES.MEMBER]: memberRole,
};

/** Product-default sidebars; custom roles without their own layout get the member layout. */
export const ROLE_NAVIGATION_LAYOUTS: Readonly<Record<string, NavigationLayout>> = {
  ...Object.fromEntries(Object.values(ROLE_REGISTRY).map((role) => [role.id, role.navigation])),
  [DEFAULT_ROLE_KEY]: memberRole.navigation,
};

/** Product-default home widgets; custom roles without their own layout get the member layout. */
export const ROLE_DASHBOARD_LAYOUTS: Readonly<Record<string, DashboardPlacement[]>> = {
  ...Object.fromEntries(Object.values(ROLE_REGISTRY).map((role) => [role.id, role.dashboard])),
  [DEFAULT_ROLE_KEY]: memberRole.dashboard,
};

export interface RoutedRoleScreen extends RoleScreen {
  /** Roles whose definition lists this screen. */
  roles: readonly BuiltInRoleId[];
}

/** Every designed-but-unbuilt screen once, with the roles that open it (My Space is shared). */
export const ROLE_SCREENS: readonly RoutedRoleScreen[] = Object.values(
  Object.values(ROLE_REGISTRY).reduce<Record<string, RoutedRoleScreen>>((byKey, role) => {
    for (const screen of role.screens) {
      const roles = byKey[screen.key]?.roles ?? [];
      byKey[screen.key] = { ...screen, roles: [...roles, role.id] };
    }
    return byKey;
  }, {}),
);

export const ROLE_SCREEN_KEYS: readonly string[] = ROLE_SCREENS.map((screen) => screen.key);

const isBuiltInRole = (role: RoleId): role is BuiltInRoleId => Object.hasOwn(ROLE_REGISTRY, role);

function levelOf(role: RoleId): number {
  return isBuiltInRole(role) ? ROLE_REGISTRY[role].level : Number.POSITIVE_INFINITY;
}

/** Roles ordered from widest (L0) to narrowest; custom roles come after built-in ones. */
export function sortRolesByLevel(roles: readonly RoleId[]): RoleId[] {
  return [...roles].sort((a, b) => levelOf(a) - levelOf(b));
}

const PROFILE_SCREEN_KEY = /\.(my-)?profile$/;

/** The user's own profile page, from their widest role that has one. */
export function profilePathFor(roles: readonly RoleId[]): string | undefined {
  for (const role of sortRolesByLevel(roles)) {
    if (!isBuiltInRole(role)) continue;
    const screen = ROLE_REGISTRY[role].screens.find((item) => PROFILE_SCREEN_KEY.test(item.key));
    if (screen) return screen.path;
  }
  return undefined;
}

/** Display name of the user's widest role, e.g. "HR Admin"; custom roles show their id. */
export function primaryRoleName(roles: readonly RoleId[]): string | undefined {
  const [primary] = sortRolesByLevel(roles);
  if (primary === undefined) return undefined;
  return isBuiltInRole(primary) ? ROLE_REGISTRY[primary].name : primary;
}

/**
 * Picks the entry of a role-keyed config map for a user: their widest role that has an entry,
 * else the "default" entry.
 */
export function pickForRoles<T>(
  byRole: Readonly<Record<string, T>>,
  roles: readonly RoleId[],
): T | undefined {
  const role = sortRolesByLevel(roles).find((candidate) => candidate in byRole);
  return byRole[role ?? DEFAULT_ROLE_KEY];
}
