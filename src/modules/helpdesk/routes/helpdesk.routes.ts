import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'helpdesk/console',
    handle: {
      permission: PERMISSIONS.HELPDESK.RESOLVE,
      breadcrumb: 'Helpdesk console',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/HelpdeskConsolePage')),
  },
];

export default routes;
