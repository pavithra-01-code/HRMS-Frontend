import { createElement, type ComponentType } from 'react';

import { ROLES } from '@/constants/role.constants';
import { sortRolesByLevel } from '@/roles/roleRegistry';
import { usePermissionStore } from '@/stores/permission/permission.store';

/** True when the signed-in user's widest role is Super Admin. */
export function useIsSuperAdmin() {
  const roles = usePermissionStore((state) => state.roles);
  return sortRolesByLevel(roles)[0] === ROLES.SUPER_ADMIN;
}

/**
 * Prefer the real module page (Fallback) so Super Admin exercises the same HRMS_OLD
 * workflows/APIs as every other elevated role. Design demo screens remain importable
 * for visual reference but are no longer the default route target.
 */
export function superAdminEntry(_Screen: ComponentType, Fallback: ComponentType) {
  return function SuperAdminEntry() {
    return createElement(Fallback);
  };
}
