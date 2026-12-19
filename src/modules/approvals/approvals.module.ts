import { Inbox } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { APPROVAL_ROUTES, APPROVAL_VIEW_PERMISSIONS } from './constants/approvals.constants';

/**
 * One inbox for every approver: HR-2 Tasks Inbox (all requests), M-2 and TL-2 Approvals Inbox
 * (requests routed to the user). The backend decides which requests each user sees.
 */
export const approvalsModule = defineModule({
  key: 'approvals',
  name: 'Approvals',
  description: 'Unified inbox of requests waiting on the user.',
  basePath: APPROVAL_ROUTES.inbox,
  icon: Inbox,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.APPROVAL),
  accessPermissions: APPROVAL_VIEW_PERMISSIONS,
  navigation: [
    {
      key: 'approvals.inbox',
      label: 'Approvals Inbox',
      path: APPROVAL_ROUTES.inbox,
      anyOf: APPROVAL_VIEW_PERMISSIONS,
    },
  ],
  routes: () => import('./routes/approvals.routes'),
});
