import { createElement } from 'react';
import { Navigate, type RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { EMS_ROUTES } from '../ems.routes.paths';

function redirect(to: string) {
  return createElement(Navigate, { to, replace: true });
}

const routes: RouteObject[] = [
  { path: 'ops/ems', element: redirect(EMS_ROUTES.dashboard) },
  {
    path: 'ops/ems/dashboard',
    handle: { breadcrumb: 'EMS Dashboard' } satisfies AppRouteHandle,
    lazy: async () => ({ Component: (await import('../pages/EmsDashboardPage')).EmsDashboardPage }),
  },
  {
    path: 'ops/ems/activity',
    handle: { breadcrumb: 'Employee Activity' } satisfies AppRouteHandle,
    lazy: async () => ({ Component: (await import('../pages/EmsActivityPage')).EmsActivityPage }),
  },
  {
    path: 'ops/ems/employee-access',
    handle: {
      breadcrumb: 'Employee Access',
      anyOf: [PERMISSIONS.EMS.CONFIGURE, PERMISSIONS.EMS.MANAGE_DEVICES, PERMISSIONS.EMS.VIEW_ORGANIZATION],
    } satisfies AppRouteHandle,
    lazy: async () => ({ Component: (await import('../pages/EmsEmployeeAccessPage')).EmsEmployeeAccessPage }),
  },
  { path: 'ops/ems/me', element: redirect(EMS_ROUTES.me) },
  { path: 'ops/ems/team', element: redirect(EMS_ROUTES.team) },
  { path: 'ops/ems/organization', element: redirect(EMS_ROUTES.organization) },
  {
    path: 'ops/ems/screenshots',
    handle: { breadcrumb: 'Screenshots' } satisfies AppRouteHandle,
    lazy: async () => ({ Component: (await import('../pages/EmsScreenshotsPage')).EmsScreenshotsPage }),
  },
  {
    path: 'ops/ems/devices',
    handle: { breadcrumb: 'Device Management' } satisfies AppRouteHandle,
    lazy: async () => ({ Component: (await import('../pages/EmsDevicesPage')).EmsDevicesPage }),
  },
  {
    path: 'ops/ems/usage',
    handle: { breadcrumb: 'Application & Website Usage' } satisfies AppRouteHandle,
    lazy: async () => ({ Component: (await import('../pages/EmsUsagePage')).EmsUsagePage }),
  },
  {
    path: 'ops/ems/reports',
    handle: { breadcrumb: 'Reports & Analytics' } satisfies AppRouteHandle,
    lazy: async () => ({ Component: (await import('../pages/EmsReportsPage')).EmsReportsPage }),
  },
  {
    path: 'ops/ems/settings',
    handle: { breadcrumb: 'EMS Settings' } satisfies AppRouteHandle,
    lazy: async () => ({ Component: (await import('../pages/EmsSettingsPage')).EmsSettingsPage }),
  },
];

export default routes;