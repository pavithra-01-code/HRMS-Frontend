import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'admin/access',
    handle: {
      anyOf: [PERMISSIONS.ACCESS.MANAGE_ROLES, PERMISSIONS.ACCESS.MANAGE_USERS],
      breadcrumb: 'Access control',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/AccessControlPage'),
        import('@/roles/super-admin/governance/AccessControl'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
  {
    path: 'admin/field-security',
    handle: {
      permission: PERMISSIONS.ACCESS.MANAGE_FIELD_SECURITY,
      breadcrumb: 'Field-level security',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/FieldSecurityPage'),
        import('@/roles/super-admin/governance/FieldLevelSecurity'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
  {
    path: 'admin/impersonate',
    handle: {
      permission: PERMISSIONS.ACCESS.IMPERSONATE,
      breadcrumb: 'Impersonate user',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/ImpersonatePage'),
        import('@/roles/super-admin/governance/ImpersonateUser'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
];

export default routes;
