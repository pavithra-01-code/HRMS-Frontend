import { Shield } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { PRIVACY_ROUTES } from './constants/privacy.constants';

/** SA-8 Data Retention & Privacy: data principal requests, retention schedules and consents. */
export const privacyModule = defineModule({
  key: 'privacy',
  name: 'Privacy',
  description: 'DPDP and GDPR requests, retention policies, legal holds and consents.',
  basePath: PRIVACY_ROUTES.home,
  icon: Shield,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.PRIVACY),
  accessPermissions: [PERMISSIONS.PRIVACY.MANAGE],
  navigation: [
    {
      key: 'privacy.home',
      label: 'Data Retention & Privacy',
      path: PRIVACY_ROUTES.home,
      permission: PERMISSIONS.PRIVACY.MANAGE,
    },
  ],
  routes: () => import('./routes/privacy.routes'),
});
