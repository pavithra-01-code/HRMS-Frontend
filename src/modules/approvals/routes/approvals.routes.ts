import type { RouteObject } from 'react-router';

import { lazyPage } from '@/config/module.types';

const routes: RouteObject[] = [
  { path: 'inbox', lazy: lazyPage(() => import('../pages/InboxRoute')) },
];

export default routes;
