import type { RouteObject } from 'react-router';

import type { AppRouteHandle } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

const routes: RouteObject[] = [
  {
    path: 'onboarding',
    handle: {
      permission: PERMISSIONS.ONBOARDING.MANAGE,
      breadcrumb: 'Onboarding',
    } satisfies AppRouteHandle,
    lazy: async () => {
      const [{ superAdminEntry }, { default: Fallback }, { default: Screen }] = await Promise.all([
        import('@/roles/super-admin/components/useSuperAdmin'),
        import('../pages/OnboardingPage'),
        import('@/roles/super-admin/people-and-pay/OnboardingAndInduction'),
      ]);
      return { Component: superAdminEntry(Screen, Fallback) };
    },
  },
];

export default routes;
