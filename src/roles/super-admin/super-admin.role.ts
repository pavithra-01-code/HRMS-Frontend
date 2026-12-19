import { ROLES } from '@/constants/role.constants';
import { WILDCARD_ALL } from '@/permissions/permissions';

import { ADDON_SCREENS } from '../hr-admin/addons/screens';
import { LETTER_SCREENS } from '../hr-admin/letters/screens';
import { ORGANISATION_DASHBOARD } from '../hr-admin/hr-admin.role';
import { HR_ZONES, MEMBER_SIDEBAR_SCREENS, OLD_HOME } from '../hrmsOldSidebar';
import type { RoleDefinition } from '../role.types';

import { ACCESS_SCREENS } from './access/screens';

/** L0 · whole tenant and platform settings. Screens: SA-1 → SA-16 in docs/product/screen-map.md. */
export const superAdminRole: RoleDefinition = {
  id: ROLES.SUPER_ADMIN,
  name: 'Super Admin',
  level: 0,
  permissions: [WILDCARD_ALL],
  screens: [
    ...Object.values(ADDON_SCREENS),
    ...Object.values(ACCESS_SCREENS),
    ...MEMBER_SIDEBAR_SCREENS,
    ...Object.values(LETTER_SCREENS),
  ],
  navigation: {
    home: OLD_HOME,
    sections: HR_ZONES,
  },
  dashboard: ORGANISATION_DASHBOARD,
};
