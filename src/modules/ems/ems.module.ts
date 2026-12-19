import { BarChart3, Globe, LayoutDashboard, Monitor, Settings2, Smartphone, UserCog } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { EMS_ROUTES } from './ems.routes.paths';

/** Employee monitoring: dashboard, activity, devices, usage, and company policy. */
export const emsModule = defineModule({
  key: 'ems',
  name: 'EMS',
  description: 'Work activity, screenshots, and devices for company-owned computers.',
  basePath: EMS_ROUTES.dashboard,
  icon: Monitor,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.EMS),
  accessPermissions: [],
  navigation: [
    {
      key: 'ems.dashboard',
      label: 'EMS Dashboard',
      path: EMS_ROUTES.dashboard,
      icon: LayoutDashboard,
      anyOf: [PERMISSIONS.EMS.VIEW_DASHBOARD, PERMISSIONS.EMS.VIEW_ORGANIZATION],
    },
    {
      key: 'ems.activity',
      label: 'Employee Activity',
      path: EMS_ROUTES.activity,
      icon: Monitor,
      anyOf: [
        PERMISSIONS.EMS.VIEW_SELF,
        PERMISSIONS.EMS.VIEW_TEAM,
        PERMISSIONS.EMS.VIEW_ORGANIZATION,
        PERMISSIONS.EMS.VIEW_DASHBOARD,
      ],
    },
    {
      key: 'ems.employee-access',
      label: 'Employee Access',
      path: EMS_ROUTES.employeeAccess,
      icon: UserCog,
      anyOf: [PERMISSIONS.EMS.CONFIGURE, PERMISSIONS.EMS.MANAGE_DEVICES, PERMISSIONS.EMS.VIEW_ORGANIZATION],
    },
    {
      key: 'ems.devices',
      label: 'Device Management',
      path: EMS_ROUTES.devices,
      icon: Smartphone,
      anyOf: [PERMISSIONS.EMS.MANAGE_DEVICES, PERMISSIONS.EMS.VIEW_DASHBOARD],
    },
    {
      key: 'ems.screenshots',
      label: 'Screenshots',
      path: EMS_ROUTES.screenshots,
      anyOf: [PERMISSIONS.EMS.VIEW_SCREENSHOTS, PERMISSIONS.EMS.VIEW_ORGANIZATION],
    },
    {
      key: 'ems.usage',
      label: 'Application & Website Usage',
      path: EMS_ROUTES.usage,
      icon: Globe,
      anyOf: [
        PERMISSIONS.EMS.VIEW_TEAM,
        PERMISSIONS.EMS.VIEW_ORGANIZATION,
        PERMISSIONS.EMS.VIEW_DASHBOARD,
      ],
    },
    {
      key: 'ems.reports',
      label: 'Reports & Analytics',
      path: EMS_ROUTES.reports,
      icon: BarChart3,
      anyOf: [PERMISSIONS.EMS.VIEW_REPORTS, PERMISSIONS.EMS.VIEW_ORGANIZATION],
    },
    {
      key: 'ems.settings',
      label: 'Settings',
      path: EMS_ROUTES.settings,
      icon: Settings2,
      anyOf: [PERMISSIONS.EMS.CONFIGURE, PERMISSIONS.EMS.VIEW_DASHBOARD],
    },
  ],
  routes: () => import('./routes/ems.routes'),
});