import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'admin/system-health',
    handle: {
      permission: PERMISSIONS.SYSTEM.VIEW,
      breadcrumb: 'System health & jobs',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/SystemHealthPage'),
        import('@/roles/super-admin/insights/SystemHealthAndJobs'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
];

export default routes;
