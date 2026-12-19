import { CalendarClock } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { SHIFT_ROUTES } from './constants/shifts.constants';

/** HR-14 Shift Roster Planner: weekly shifts for every team, coverage and publishing. */
export const shiftsModule = defineModule({
  key: 'shifts',
  name: 'Shifts',
  description: 'Weekly shift rosters, coverage and weekly offs.',
  basePath: SHIFT_ROUTES.planner,
  icon: CalendarClock,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.SHIFT),
  accessPermissions: [PERMISSIONS.SHIFT.MANAGE],
  navigation: [
    {
      key: 'shifts.planner',
      label: 'Shift Roster Planner',
      path: SHIFT_ROUTES.planner,
      permission: PERMISSIONS.SHIFT.MANAGE,
    },
  ],
  routes: () => import('./routes/shifts.routes'),
});
