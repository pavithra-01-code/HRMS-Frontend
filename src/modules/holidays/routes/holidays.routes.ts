import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'holidays/calendars',
    handle: {
      permission: PERMISSIONS.HOLIDAY.MANAGE,
      breadcrumb: 'Holiday calendars',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/HolidayCalendarsPage')),
  },
];

export default routes;
