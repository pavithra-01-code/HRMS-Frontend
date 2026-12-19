import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'performance/cycles',
    handle: {
      permission: PERMISSIONS.PERFORMANCE.MANAGE_CYCLES,
      breadcrumb: 'Performance cycles',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/PerformanceCyclesPage')),
  },
];

export default routes;
