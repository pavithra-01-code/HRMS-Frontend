import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'communications',
    handle: {
      permission: PERMISSIONS.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS,
      breadcrumb: 'Announcements & policies',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/CommunicationsPage')),
  },
];

export default routes;
