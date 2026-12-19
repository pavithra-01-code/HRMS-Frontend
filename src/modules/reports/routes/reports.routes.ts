import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'reports',
    handle: {
      permission: PERMISSIONS.REPORT.VIEW,
      breadcrumb: 'Reports & compliance',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/ReportsPage')),
  },
  {
    path: 'reports/builder',
    handle: {
      permission: PERMISSIONS.REPORT.BUILD,
      breadcrumb: 'Report builder',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/ReportBuilderPage'),
        import('@/roles/super-admin/insights/ReportBuilder'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
];

export default routes;
