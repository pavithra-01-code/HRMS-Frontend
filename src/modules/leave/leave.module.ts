import { CalendarDays } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { LEAVE_ROUTES } from './constants/leave.constants';

/** HR-15 Leave Balances & Accruals: balances, monthly credits and adjustments. */
export const leaveModule = defineModule({
  key: 'leave',
  name: 'Leave',
  description: 'Leave balances, accruals and adjustments.',
  basePath: LEAVE_ROUTES.balances,
  icon: CalendarDays,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.LEAVE),
  accessPermissions: [PERMISSIONS.LEAVE.MANAGE_BALANCES],
  navigation: [
    {
      key: 'leave.balances',
      label: 'Leave Balances & Accruals',
      path: LEAVE_ROUTES.balances,
      permission: PERMISSIONS.LEAVE.MANAGE_BALANCES,
    },
  ],
  routes: () => import('./routes/leave.routes'),
});
