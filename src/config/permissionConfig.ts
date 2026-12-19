import { ROLES, type RoleId } from '@/constants/role.constants';

export const PERMISSION_CONFIG = {
  /** Allow "payroll.*" and "*" grants from the backend. */
  wildcards: true,
  /** Roles that skip UI permission checks. The backend still authorises every request. */
  bypassRoles: [ROLES.SUPER_ADMIN] as readonly RoleId[],
} as const;
