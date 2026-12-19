import { UserPlus } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { ONBOARDING_ROUTES } from './constants/onboarding.constants';

/** HR-9 Onboarding & Induction: joiner checklists and the induction calendar. */
export const onboardingModule = defineModule({
  key: 'onboarding',
  name: 'Onboarding',
  description: 'New joiner checklists and induction sessions.',
  basePath: ONBOARDING_ROUTES.list,
  icon: UserPlus,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.ONBOARDING),
  accessPermissions: [PERMISSIONS.ONBOARDING.MANAGE],
  navigation: [
    {
      key: 'onboarding.list',
      label: 'Onboarding & Induction',
      path: ONBOARDING_ROUTES.list,
      permission: PERMISSIONS.ONBOARDING.MANAGE,
    },
  ],
  routes: () => import('./routes/onboarding.routes'),
});
