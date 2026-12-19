import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const viewHandle = {
  permission: PERMISSIONS.GLOBAL_ONBOARDING.VIEW,
} satisfies AppRouteHandle;

const configureHandle = {
  permission: PERMISSIONS.GLOBAL_ONBOARDING.CONFIGURE,
} satisfies AppRouteHandle;

const routes: RouteObject[] = [
  {
    path: 'global-onboarding',
    handle: { breadcrumb: 'Global Onboarding' } satisfies AppRouteHandle,
    children: [
      {
        index: true,
        handle: { ...configureHandle, breadcrumb: 'Candidate Flow Configuration' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/CandidateFlowConfigurationPage');
          return { Component };
        },
      },
      {
        path: 'configuration',
        handle: { ...configureHandle, breadcrumb: 'Candidate Flow Configuration' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/CandidateFlowConfigurationPage');
          return { Component };
        },
      },
      {
        path: 'packs',
        handle: { ...viewHandle, breadcrumb: 'Onboarding Packs' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/OnboardingPacksPage');
          return { Component };
        },
      },
      {
        path: 'packs/:configurationId/configure',
        handle: { ...configureHandle, breadcrumb: 'Create / Configure Pack' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/ConfigurePackPage');
          return { Component };
        },
      },
      {
        path: 'assignments',
        handle: { ...viewHandle, breadcrumb: 'Candidate Pack Assignment' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/CandidatePackAssignmentPage');
          return { Component };
        },
      },
      {
        path: 'hr-review',
        handle: { ...viewHandle, breadcrumb: 'HR Review' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/HrReviewPage');
          return { Component };
        },
      },
      {
        path: 'tracker',
        handle: { ...viewHandle, breadcrumb: 'Onboarding Tracker' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/OnboardingTrackerPage');
          return { Component };
        },
      },
      {
        path: 'assign-assets',
        handle: { ...viewHandle, breadcrumb: 'Assign Assets' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/GobAssignAssetsPage');
          return { Component };
        },
      },
      {
        path: 'create',
        handle: { ...configureHandle, breadcrumb: 'Create Onboarding Pack' } satisfies AppRouteHandle,
        lazy: async () => {
          const { default: Component } = await import('../pages/OnboardingPacksPage');
          return { Component };
        },
      },
    ],
  },
];

export default routes;
