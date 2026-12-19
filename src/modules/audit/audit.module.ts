import { ScrollText } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { AUDIT_ROUTES } from './constants/audit.constants';

/** SA-7 Audit Trail Explorer: who did what, when and from where, across every module. */
export const auditModule = defineModule({
  key: 'audit',
  name: 'Audit',
  description: 'Tamper-evident activity log with field-level changes and exports.',
  basePath: AUDIT_ROUTES.home,
  icon: ScrollText,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.AUDIT),
  accessPermissions: [PERMISSIONS.AUDIT.VIEW],
  navigation: [
    {
      key: 'audit.explorer',
      label: 'Audit Trail Explorer',
      path: AUDIT_ROUTES.home,
      permission: PERMISSIONS.AUDIT.VIEW,
    },
  ],
  routes: () => import('./routes/audit.routes'),
});
