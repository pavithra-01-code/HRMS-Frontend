import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'learning/admin',
    handle: {
      permission: PERMISSIONS.LEARNING.MANAGE,
      breadcrumb: 'Learning admin',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/LearningAdminPage')),
  },
];

export default routes;
