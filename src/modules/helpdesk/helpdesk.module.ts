import { LifeBuoy } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { HELPDESK_ROUTES } from './constants/helpdesk.constants';

/** HR-21 Helpdesk Console: employee tickets to HR with SLAs, assignment and replies. */
export const helpdeskModule = defineModule({
  key: 'helpdesk',
  name: 'Helpdesk',
  description: 'HR tickets, conversations and service levels.',
  basePath: HELPDESK_ROUTES.console,
  icon: LifeBuoy,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.HELPDESK),
  accessPermissions: [PERMISSIONS.HELPDESK.RESOLVE],
  navigation: [
    {
      key: 'helpdesk.console',
      label: 'Helpdesk Console',
      path: HELPDESK_ROUTES.console,
      permission: PERMISSIONS.HELPDESK.RESOLVE,
    },
  ],
  routes: () => import('./routes/helpdesk.routes'),
});
