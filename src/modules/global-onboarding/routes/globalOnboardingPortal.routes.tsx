import type { RouteObject } from 'react-router';

import { lazyPage } from '@/config/module.types';

/**
 * Isolated public Global Onboarding Candidate Portal route (token-authenticated).
 * Completely separate from the legacy `/onboard/:token` candidate portal.
 */
export const globalOnboardingPortalRoutes: RouteObject[] = [
  {
    path: 'global-onboarding/portal/:token',
    lazy: lazyPage(() => import('../pages/CandidateOnboardingPortalPage')),
  },
];
