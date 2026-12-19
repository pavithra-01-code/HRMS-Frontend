import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'documents',
    handle: {
      permission: PERMISSIONS.DOCUMENT.MANAGE,
      breadcrumb: 'Documents',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/DocumentsPage')),
  },
];

export default routes;
