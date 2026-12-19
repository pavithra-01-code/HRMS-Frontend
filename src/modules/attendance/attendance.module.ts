import { Clock } from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { ATTENDANCE_ROUTES } from './constants/attendance.constants';

/** HR-13 Attendance Console: organisation-wide check-ins, exceptions and corrections. */
export const attendanceModule = defineModule({
  key: 'attendance',
  name: 'Attendance',
  description: 'Daily attendance, late arrivals, absences and corrections.',
  basePath: ATTENDANCE_ROUTES.console,
  icon: Clock,
  enabledByDefault: true,
  permissions: Object.values(PERMISSIONS.ATTENDANCE),
  accessPermissions: [PERMISSIONS.ATTENDANCE.VIEW_ALL],
  navigation: [
    {
      key: 'attendance.console',
      label: 'Attendance Console',
      path: ATTENDANCE_ROUTES.console,
      permission: PERMISSIONS.ATTENDANCE.VIEW_ALL,
    },
  ],
  routes: () => import('./routes/attendance.routes'),
});
