import { PartyPopper } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { HOLIDAY_ROUTES } from './constants/holidays.constants';

/** HR-16 Holiday Calendars: holidays per location and year, published to employees. */
export const holidaysModule = defineModule({
  key: 'holidays',
  name: 'Holidays',
  description: 'Holiday calendars per location.',
  basePath: HOLIDAY_ROUTES.calendars,
  icon: PartyPopper,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.HOLIDAY),
  accessPermissions: [PERMISSIONS.HOLIDAY.MANAGE],
  navigation: [
    {
      key: 'holidays.calendars',
      label: 'Holiday Calendars',
      path: HOLIDAY_ROUTES.calendars,
      permission: PERMISSIONS.HOLIDAY.MANAGE,
    },
  ],
  routes: () => import('./routes/holidays.routes'),
});
