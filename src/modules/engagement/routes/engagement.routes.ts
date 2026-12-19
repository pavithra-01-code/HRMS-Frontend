import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'engagement/surveys',
    handle: {
      permission: PERMISSIONS.ENGAGEMENT.MANAGE_SURVEYS,
      breadcrumb: 'Surveys & eNPS',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/SurveysPage')),
  },
];

export default routes;
