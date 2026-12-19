import type { RouteObject } from 'react-router';
import { lazyPage } from '@/config/module.types';

/** Public candidate portal routes — no authentication required. */
export const candidatePortalRoutes: RouteObject[] = [
  {
    path: 'onboard/:token',
    lazy: lazyPage(() => import('../pages/CandidatePortalPage')),
  },
  {
    path: 'OnboardingPortal/Wizard',
    lazy: async () => {
      const { OnboardingPortalRedirect } = await import('../pages/CandidatePortalPage');
      return { Component: OnboardingPortalRedirect };
    },
  },
];
