import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'payroll/run',
    handle: {
      permission: PERMISSIONS.PAYROLL.PROCESS,
      breadcrumb: 'Payroll run',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/PayrollPage'),
        import('@/roles/super-admin/people-and-pay/Payroll'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
];

export default routes;
