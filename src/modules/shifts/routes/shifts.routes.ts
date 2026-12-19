import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'shifts/planner',
    handle: {
      permission: PERMISSIONS.SHIFT.MANAGE,
      breadcrumb: 'Shift roster',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/ShiftPlannerPage')),
  },
];

export default routes;
