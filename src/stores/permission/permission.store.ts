import { create } from 'zustand';

import { PERMISSION_CONFIG } from '@/config/permissionConfig';
import { ROLES, type RoleId } from '@/constants/role.constants';
import { expandBackendPermissions } from '@/permissions/backendPermissionAliases';

interface SetPermissionsOptions {
  /** Backend system admins get full UI access even when role names differ. */
  isSystemAdmin?: boolean;
}

interface PermissionState {
  granted: ReadonlySet<string>;
  roles: readonly RoleId[];
  /** True for roles configured to bypass UI checks (e.g. SUPER_ADMIN). */
  bypass: boolean;
  setPermissions: (
    permissions: readonly string[],
    roles: readonly RoleId[],
    options?: SetPermissionsOptions,
  ) => void;
  reset: () => void;
}

/**
 * Maps HRMS_OLD / backend display names onto the five built-in shells.
 * Department Head is People + Settings in AccessRules (not the Team-only zone).
 */
export function normalizeRoleId(role: string): RoleId {
  const key = role.trim().toUpperCase().replace(/[\s-]+/g, '_');
  switch (key) {
    case 'SUPER_ADMIN':
    case 'SUPERADMIN':
    case 'SYSTEM_ADMIN':
    case 'SYSTEM_ADMINISTRATOR':
    case 'ADMINISTRATOR':
    case 'ADMIN':
    case 'LOCAL_ADMIN':
      return ROLES.SUPER_ADMIN;
    case 'HR_ADMIN':
    case 'HRADMIN':
    case 'HR_ADMINISTRATOR':
    case 'HR_EXECUTIVE':
    case 'DEPARTMENT_HEAD':
      return ROLES.HR_ADMIN;
    case 'FINANCE':
    case 'FINANCE_ADMIN':
    case 'FINANCE_APPROVER':
      // Own workspace label ("Finance"); shell/nav still mirrors HR Admin via financeRole.
      return ROLES.FINANCE;
    case 'MANAGER':
    case 'LINE_MANAGER':
    case 'REPORTING_MANAGER':
      return ROLES.MANAGER;
    case 'TEAM_LEAD':
    case 'TEAMLEAD':
      return ROLES.TEAM_LEAD;
    case 'MEMBER':
    case 'EMPLOYEE':
      return ROLES.MEMBER;
    default:
      return role;
  }
}

const initialState = { granted: new Set<string>(), roles: [] as RoleId[], bypass: false };

export const usePermissionStore = create<PermissionState>()((set) => ({
  ...initialState,
  setPermissions: (permissions, roles, options) => {
    const normalized = roles.map(normalizeRoleId);
    let effectiveRoles =
      options?.isSystemAdmin && !normalized.includes(ROLES.SUPER_ADMIN)
        ? [ROLES.SUPER_ADMIN, ...normalized]
        : normalized;
    // Avoid infinite "Loading workspace…" when auth succeeded but UserRoles is empty.
    if (effectiveRoles.length === 0 && !options?.isSystemAdmin) {
      effectiveRoles = [ROLES.MEMBER];
    }

    set({
      granted: expandBackendPermissions(permissions),
      roles: effectiveRoles,
      bypass:
        options?.isSystemAdmin === true ||
        effectiveRoles.some((role) => PERMISSION_CONFIG.bypassRoles.includes(role)),
    });
  },
  reset: () => set({ ...initialState, granted: new Set<string>() }),
}));
