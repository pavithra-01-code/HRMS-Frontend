import { ChartColumn } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { REPORTS_ROUTES } from './constants/reports.constants';

/**
 * HR-23 Reports & Compliance: workforce analytics, statutory filings and the report library.
 * SA-13 Report Builder: custom reports with filters, grouping, sharing and schedules.
 */
export const reportsModule = defineModule({
  key: 'reports',
  name: 'Reports',
  description: 'Workforce analytics, statutory compliance, standard and custom reports.',
  basePath: REPORTS_ROUTES.home,
  icon: ChartColumn,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.REPORT),
  accessPermissions: [PERMISSIONS.REPORT.VIEW, PERMISSIONS.REPORT.BUILD],
  navigation: [
    {
      key: 'reports.home',
      label: 'Reports & Compliance',
      path: REPORTS_ROUTES.home,
      permission: PERMISSIONS.REPORT.VIEW,
    },
    {
      key: 'reports.builder',
      label: 'Report Builder',
      path: REPORTS_ROUTES.builder,
      icon: ChartColumn,
      permission: PERMISSIONS.REPORT.BUILD,
    },
  ],
  routes: () => import('./routes/reports.routes'),
});
