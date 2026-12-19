import { UserMinus } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { OFFBOARDING_ROUTES } from './constants/offboarding.constants';

/** HR-12 Offboarding & F&F: notice, clearances and full and final settlement. */
export const offboardingModule = defineModule({
  key: 'offboarding',
  name: 'Offboarding',
  description: 'Exits, clearances and full and final settlement.',
  basePath: OFFBOARDING_ROUTES.list,
  icon: UserMinus,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.OFFBOARDING),
  accessPermissions: [PERMISSIONS.OFFBOARDING.MANAGE],
  navigation: [
    {
      key: 'offboarding.list',
      label: 'Offboarding & F&F',
      path: OFFBOARDING_ROUTES.list,
      permission: PERMISSIONS.OFFBOARDING.MANAGE,
    },
  ],
  routes: () => import('./routes/offboarding.routes'),
});
