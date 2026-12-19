import { Activity } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { SYSTEM_ROUTES } from './constants/system.constants';

/** SA-14 System Health & Jobs. */
export const systemModule = defineModule({
  key: 'system',
  name: 'System Health',
  description: 'Service status, API latency, background jobs and incidents.',
  basePath: SYSTEM_ROUTES.health,
  icon: Activity,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.SYSTEM),
  accessPermissions: [PERMISSIONS.SYSTEM.VIEW],
  navigation: [
    {
      key: 'system.health',
      label: 'System Health & Jobs',
      path: SYSTEM_ROUTES.health,
      permission: PERMISSIONS.SYSTEM.VIEW,
    },
  ],
  routes: () => import('./routes/system.routes'),
});
