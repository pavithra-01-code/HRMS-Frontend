import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'attendance/console',
    handle: {
      permission: PERMISSIONS.ATTENDANCE.VIEW_ALL,
      breadcrumb: 'Attendance',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/AttendanceConsolePage'),
        import('@/roles/super-admin/people-and-pay/TimeAndLeave'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
];

export default routes;
