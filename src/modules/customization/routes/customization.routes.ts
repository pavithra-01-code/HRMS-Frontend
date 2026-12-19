import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'admin/branding',
    handle: {
      permission: PERMISSIONS.CUSTOMIZATION.MANAGE_BRANDING,
      breadcrumb: 'Theme & branding',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/ThemeBrandingPage'),
        import('@/roles/super-admin/platform/ThemeAndBranding'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
  {
    path: 'admin/add-ons',
    handle: {
      permission: PERMISSIONS.CUSTOMIZATION.MANAGE_ADDONS,
      breadcrumb: 'Add-ons & custom modules',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/AddOnsPage'),
        import('@/roles/super-admin/platform/AddOnsAndCustomModules'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
  {
    path: 'admin/workflows',
    handle: {
      permission: PERMISSIONS.CUSTOMIZATION.MANAGE_WORKFLOWS,
      breadcrumb: 'Workflow builder',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/WorkflowBuilderPage'),
        import('@/roles/super-admin/platform/WorkflowBuilder'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
];

export default routes;
