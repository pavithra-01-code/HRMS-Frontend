import { Outlet, redirect, type RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const timePermission = PERMISSIONS.TIME_CONFIG.MANAGE;

const routes: RouteObject[] = [
  {
    path: 'settings/time',
    Component: Outlet,
    handle: { permission: timePermission, breadcrumb: 'Time Masters' } satisfies AppRouteHandle,
    children: [
      { index: true, loader: () => redirect('shifts') },
      {
        path: 'shifts',
        handle: { permission: timePermission, breadcrumb: 'Shifts' } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/time/TimeMasterScreens').then((module) => ({
            Component: module.TimeMastersShiftsPage,
          })),
      },
      {
        path: 'holidays',
        handle: { permission: timePermission, breadcrumb: 'Holidays' } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/time/TimeMasterScreens').then((module) => ({
            Component: module.TimeMastersHolidaysPage,
          })),
      },
      {
        path: 'break-management',
        handle: { permission: timePermission, breadcrumb: 'Break Management' } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/time/BreakManagementPage').then((module) => ({
            Component: module.BreakManagementPage,
          })),
      },
      {
        path: 'leave-types',
        handle: { permission: timePermission, breadcrumb: 'Leave Types' } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/time/TimeMasterScreens').then((module) => ({
            Component: module.TimeMastersLeaveTypesPage,
          })),
      },
      {
        path: 'leave-policies',
        handle: { permission: timePermission, breadcrumb: 'Leave Policies' } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/time/TimeMasterScreens').then((module) => ({
            Component: module.TimeMastersLeavePoliciesPage,
          })),
      },
    ],
  },
  {
    path: 'settings/payroll',
    handle: {
      permission: PERMISSIONS.PAYROLL.CONFIGURE,
      breadcrumb: 'Payroll configuration',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/PayrollConfigPage'),
        import('@/roles/super-admin/settings/PayrollConfig'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
  // System preferences moved to Workplace Settings at /settings/system/preferences.
  // Keep payroll + time masters here; do not remount /settings/system (owned by workplace-settings).
];

export default routes;
