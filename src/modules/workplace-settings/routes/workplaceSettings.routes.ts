import { Outlet, redirect, type RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { WorkplaceSettingsLayout } from '../components/WorkplaceSettingsLayout';
import { WORKPLACE_SETTINGS_ROUTES } from '../constants/workplaceSettings.constants';

const routes: RouteObject[] = [
  {
    path: 'settings',
    Component: WorkplaceSettingsLayout,
    handle: { breadcrumb: 'Workplace Settings' } satisfies AppRouteHandle,
    children: [
      {
        index: true,
        lazy: () =>
          import('../pages/WorkplaceSettingsOverview').then((module) => ({
            Component: module.default,
          })),
      },
      {
        path: 'general',
        handle: { breadcrumb: 'General' } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/GeneralSettingsPage').then((module) => ({
            Component: module.default,
          })),
      },
      {
        path: 'appearance',
        handle: { breadcrumb: 'Appearance' } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/AppearanceSettingsPage').then((module) => ({
            Component: module.default,
          })),
      },
      {
        path: 'notifications',
        handle: { breadcrumb: 'Notifications' } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/NotificationsSettingsPage').then((module) => ({
            Component: module.default,
          })),
      },
      {
        path: 'preferences',
        handle: { breadcrumb: 'Preferences' } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/PreferencesSettingsPage').then((module) => ({
            Component: module.default,
          })),
      },
      {
        path: 'account-security',
        handle: { breadcrumb: 'Account & Security' } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/AccountSecurityPage').then((module) => ({
            Component: module.default,
          })),
      },
      {
        path: 'organization',
        handle: {
          anyOf: [PERMISSIONS.ORGANIZATION.MANAGE, PERMISSIONS.ORGANIZATION.VIEW],
          breadcrumb: 'Organization',
        } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/OrganizationSettingsIndex').then((module) => ({
            Component: module.default,
          })),
      },
      {
        path: 'time-operations',
        handle: {
          permission: PERMISSIONS.TIME_CONFIG.MANAGE,
          breadcrumb: 'Time Operations',
        } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/TimeOperationsSettingsIndex').then((module) => ({
            Component: module.default,
          })),
      },
      {
        path: 'access-control',
        handle: {
          anyOf: [PERMISSIONS.ACCESS.MANAGE_USERS, PERMISSIONS.ACCESS.MANAGE_ROLES],
          breadcrumb: 'Access Control',
        } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/AccessControlSettingsIndex').then((module) => ({
            Component: module.default,
          })),
      },
      {
        path: 'system',
        Component: Outlet,
        handle: {
          anyOf: [
            PERMISSIONS.SYSTEM.MANAGE,
            PERMISSIONS.SYSTEM.VIEW,
            PERMISSIONS.AUDIT.VIEW,
          ],
          breadcrumb: 'System',
        } satisfies AppRouteHandle,
        children: [
          {
            index: true,
            lazy: () =>
              import('../pages/SystemSettingsIndex').then((module) => ({
                Component: module.default,
              })),
          },
          {
            path: 'preferences',
            handle: {
              permission: PERMISSIONS.SYSTEM.MANAGE,
              breadcrumb: 'System Preferences',
            } satisfies AppRouteHandle,
            lazy: () =>
              import('@/modules/settings/pages/SystemSettingsPage').then((module) => ({
                Component: module.default,
              })),
          },
        ],
      },
      {
        path: 'integrations',
        handle: {
          anyOf: [PERMISSIONS.INTEGRATION.MANAGE, PERMISSIONS.SYSTEM.MANAGE],
          breadcrumb: 'Integrations',
        } satisfies AppRouteHandle,
        lazy: () =>
          import('../pages/IntegrationsSettingsIndex').then((module) => ({
            Component: module.default,
          })),
      },
    ],
  },
  // Legacy bookmarks for the old System settings page.
  {
    path: 'settings/system-legacy',
    loader: () => redirect(WORKPLACE_SETTINGS_ROUTES.systemPreferences),
  },
];

export default routes;
