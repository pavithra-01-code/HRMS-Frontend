import { Megaphone } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { COMMUNICATIONS_ROUTES } from './constants/communications.constants';

/** HR-22 Announcements & Policies: the company feed and the policy library with sign-offs. */
export const communicationsModule = defineModule({
  key: 'communications',
  name: 'Communications',
  description: 'Announcements, policies and acknowledgements.',
  basePath: COMMUNICATIONS_ROUTES.home,
  icon: Megaphone,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.COMMUNICATIONS),
  accessPermissions: [PERMISSIONS.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS],
  navigation: [
    {
      key: 'communications.home',
      label: 'Announcements & Policies',
      path: COMMUNICATIONS_ROUTES.home,
      permission: PERMISSIONS.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS,
    },
  ],
  routes: () => import('./routes/communications.routes'),
});
