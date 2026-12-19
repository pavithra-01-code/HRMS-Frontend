import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'analytics/studio',
    handle: {
      permission: PERMISSIONS.ANALYTICS.VIEW_ALL,
      breadcrumb: 'People analytics studio',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/PeopleAnalyticsStudioPage'),
        import('@/roles/super-admin/insights/PeopleAnalyticsStudio'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
  {
    path: 'analytics/forecasts',
    handle: {
      permission: PERMISSIONS.ANALYTICS.FORECAST,
      breadcrumb: 'Attrition & cost forecasts',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/AttritionForecastsPage'),
        import('@/roles/super-admin/insights/AttritionAndCostForecasts'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
];

export default routes;
