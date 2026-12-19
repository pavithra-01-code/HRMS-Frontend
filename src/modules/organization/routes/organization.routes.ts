import type { RouteObject } from 'react-router';

import { lazyPage, type AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { ORGANIZATION_VIEW_PERMISSIONS } from '../constants/organization.constants';

const routes: RouteObject[] = [
  {
    path: 'organization/chart',
    handle: {
      anyOf: ORGANIZATION_VIEW_PERMISSIONS,
      breadcrumb: 'Org chart',
    } satisfies AppRouteHandle,
    lazy: lazyPage(() => import('../pages/OrgChartPage')),
  },
  {
    path: 'organization/entities',
    handle: {
      permission: PERMISSIONS.ORGANIZATION.MANAGE,
      breadcrumb: 'Entities & locations',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/EntitiesPage'),
        import('@/roles/super-admin/platform/EntitiesAndLocations'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
  // Organisation settings hub lives at Workplace Settings → /settings/organization.
];

export default routes;
