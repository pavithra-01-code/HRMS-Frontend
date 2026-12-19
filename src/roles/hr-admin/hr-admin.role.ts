import { ROLES } from '@/constants/role.constants';
import { PERMISSIONS } from '@/permissions/permissions';

import { DASHBOARD_WIDGETS as W } from '../dashboardWidgets';
import type { RoleDefinition } from '../role.types';

import { HR_ZONES, MEMBER_SIDEBAR_SCREENS, OLD_HOME } from '../hrmsOldSidebar';
import { ACCESS_SCREENS } from '../super-admin/access/screens';
import { ADDON_SCREENS } from './addons/screens';
import { HR_EXTRA_SCREENS } from './checklists/screens';
import { LETTER_SCREENS } from './letters/screens';

const {
  ACCESS,
  APPROVAL,
  ATTENDANCE,
  AUDIT,
  COMMUNICATIONS,
  DASHBOARD,
  DOCUMENT,
  EMPLOYEE,
  HOLIDAY,
  LEAVE,
  OFFBOARDING,
  ONBOARDING,
  GLOBAL_ONBOARDING,
  ORGANIZATION,
  GLOBAL_PAYROLL,
  PAYROLL,
  RECRUITMENT,
  SHIFT,
  TIME_CONFIG,
} = PERMISSIONS;

/** Organisation overview: KPI row, charts and directory, with the HR's own day on the right. */
export const ORGANISATION_DASHBOARD: RoleDefinition['dashboard'] = [
  { widget: W.EMPLOYEE_TOTAL, area: 'top', colSpan: 3 },
  { widget: W.PRESENT_TODAY, area: 'top', colSpan: 3 },
  { widget: W.ON_LEAVE_ABSENT, area: 'top', colSpan: 3 },
  { widget: W.LEAVE_REQUESTS, area: 'top', colSpan: 3 },
  { widget: W.EMPLOYEE_GROWTH, colSpan: 12 },
  { widget: W.EMPLOYEE_WORKFORCE, colSpan: 5 },
  { widget: W.ATTENDANCE_OVERVIEW, colSpan: 7 },
  { widget: W.MY_SCHEDULE, area: 'aside' },
  { widget: W.MY_ATTENDANCE, area: 'aside' },
  { widget: W.EMPLOYEE_DIRECTORY, area: 'bottom', colSpan: 12 },
  { widget: W.RECENT_ACTIVITIES, area: 'bottom', colSpan: 6 },
  { widget: W.BIRTHDAYS, area: 'bottom', colSpan: 6 },
];

/** L1 · all employees. Screens: HR-1 → HR-23 in docs/product/screen-map.md. */
export const hrAdminRole: RoleDefinition = {
  id: ROLES.HR_ADMIN,
  name: 'HR Admin',
  level: 1,
  permissions: [
    DASHBOARD.VIEW,
    DASHBOARD.VIEW_ORGANISATION,
    EMPLOYEE.VIEW_ALL,
    EMPLOYEE.CREATE,
    EMPLOYEE.EDIT,
    EMPLOYEE.DELETE,
    EMPLOYEE.IMPORT,
    EMPLOYEE.EXPORT,
    EMPLOYEE.VIEW_SALARY,
    EMPLOYEE.CONFIRM,
    EMPLOYEE.TRANSFER,
    APPROVAL.VIEW_ALL,
    ORGANIZATION.VIEW,
    ORGANIZATION.MANAGE,
    DOCUMENT.MANAGE,
    RECRUITMENT.MANAGE,
    RECRUITMENT.MANAGE_OFFERS,
    ONBOARDING.MANAGE,
    GLOBAL_ONBOARDING.VIEW,
    OFFBOARDING.MANAGE,
    ATTENDANCE.VIEW_ALL,
    ATTENDANCE.MANAGE,
    SHIFT.MANAGE,
    LEAVE.MANAGE_BALANCES,
    HOLIDAY.MANAGE,
    PAYROLL.VIEW,
    PAYROLL.PROCESS,
    GLOBAL_PAYROLL.VIEW,
    GLOBAL_PAYROLL.CONFIGURE,
    GLOBAL_PAYROLL.HR_APPROVE,
    COMMUNICATIONS.MANAGE_ANNOUNCEMENTS,
    COMMUNICATIONS.MANAGE_POLICIES,
    TIME_CONFIG.MANAGE,
    ACCESS.MANAGE_USERS,
    ACCESS.MANAGE_ROLES,
    AUDIT.VIEW,
  ],
  screens: [
    ...Object.values(ADDON_SCREENS).filter((screen) => screen.key !== 'hr.global-onboarding-config'),
    ...Object.values(ACCESS_SCREENS),
    ...MEMBER_SIDEBAR_SCREENS,
    ...Object.values(HR_EXTRA_SCREENS),
    ...Object.values(LETTER_SCREENS),
  ],
  navigation: {
    home: OLD_HOME,
    sections: HR_ZONES,
  },
  dashboard: ORGANISATION_DASHBOARD,
};
