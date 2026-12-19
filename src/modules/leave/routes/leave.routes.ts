import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'leave/balances',
    handle: {
      permission: PERMISSIONS.LEAVE.MANAGE_BALANCES,
      breadcrumb: 'Leave balances',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/LeaveBalancesPage')),
  },
];

export default routes;
