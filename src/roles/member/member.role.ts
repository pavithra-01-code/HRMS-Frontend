import { ROLES } from '@/constants/role.constants';
import { PERMISSIONS } from '@/permissions/permissions';

import { DASHBOARD_WIDGETS as W } from '../dashboardWidgets';
import type { RoleDefinition } from '../role.types';

import { MEMBER_SIDEBAR_SCREENS, MEMBER_ZONES, OLD_HOME } from '../hrmsOldSidebar';

/** Member self-service sidebar — HRMS_OLD My Space only. */
export const MEMBER_SECTIONS: RoleDefinition['navigation']['sections'] = MEMBER_ZONES;

/** The signed-in person's own day; managers and team leads show it in the right-hand rail. */
export const MY_DAY_WIDGETS = [W.MY_ATTENDANCE, W.MY_SCHEDULE] as const;

/** L4 · self. Screens: E-1 → E-19 in docs/product/screen-map.md. */
export const memberRole: RoleDefinition = {
  id: ROLES.MEMBER,
  name: 'Member',
  level: 4,
  permissions: [PERMISSIONS.DASHBOARD.VIEW],
  screens: [...MEMBER_SIDEBAR_SCREENS],
  navigation: {
    home: OLD_HOME,
    sections: MEMBER_SECTIONS,
  },
  dashboard: MY_DAY_WIDGETS.map((widget) => ({ widget, colSpan: 6 })),
};
