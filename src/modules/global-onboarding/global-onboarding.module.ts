import { Globe2 } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { GLOBAL_ONBOARDING_ROUTES } from './constants/globalOnboarding.constants';

export const globalOnboardingModule = defineModule({
  key: 'global-onboarding',
  name: 'Global Onboarding',
  description:
    'Configurable multi-country candidate onboarding flow engine. Isolated from existing Onboarding.',
  basePath: GLOBAL_ONBOARDING_ROUTES.configuration,
  icon: Globe2,
  enabledByDefault: true,
  featureFlag: 'globalOnboarding',
  permissions: [PERMISSIONS.GLOBAL_ONBOARDING.VIEW, PERMISSIONS.GLOBAL_ONBOARDING.CONFIGURE],
  accessPermissions: [PERMISSIONS.GLOBAL_ONBOARDING.VIEW, PERMISSIONS.GLOBAL_ONBOARDING.CONFIGURE],
  navigation: [
    {
      key: 'global-onboarding.configuration',
      label: 'Candidate Flow Config',
      path: GLOBAL_ONBOARDING_ROUTES.configuration,
      permission: PERMISSIONS.GLOBAL_ONBOARDING.CONFIGURE,
    },
    {
      key: 'global-onboarding.packs',
      label: 'Onboarding Packs',
      path: GLOBAL_ONBOARDING_ROUTES.packs,
      permission: PERMISSIONS.GLOBAL_ONBOARDING.VIEW,
    },
    {
      key: 'global-onboarding.assignments',
      label: 'Candidate Pack Assignment',
      path: GLOBAL_ONBOARDING_ROUTES.assignments,
      permission: PERMISSIONS.GLOBAL_ONBOARDING.VIEW,
    },
    {
      key: 'global-onboarding.hr-review',
      label: 'HR Review',
      path: GLOBAL_ONBOARDING_ROUTES.hrReview,
      permission: PERMISSIONS.GLOBAL_ONBOARDING.VIEW,
    },
    {
      key: 'global-onboarding.tracker',
      label: 'Onboarding Tracker',
      path: GLOBAL_ONBOARDING_ROUTES.tracker,
      permission: PERMISSIONS.GLOBAL_ONBOARDING.VIEW,
    },
    {
      key: 'global-onboarding.assign-assets',
      label: 'Assign Assets',
      path: GLOBAL_ONBOARDING_ROUTES.assignAssets,
      permission: PERMISSIONS.GLOBAL_ONBOARDING.VIEW,
    },
  ],
  routes: () => import('./routes/globalOnboarding.routes'),
});
