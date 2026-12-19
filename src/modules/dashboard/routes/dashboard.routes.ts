import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';

const routes: RouteObject[] = [
  {
    path: 'home',
    handle: { breadcrumb: 'Home' } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/HomeRoute')),
  },
];

export default routes;
