import {
  Calculator,
  CalendarCheck,
  CalendarClock,
  ScrollText,
  Settings,
  Timer,
} from 'lucide-react';

import { defineModule } from '@/config/module.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { SETTINGS_ACCESS_PERMISSIONS, SETTINGS_ROUTES } from './constants/settings.constants';

/**
 * Time Masters 13.1–13.4 (leave, attendance, shifts, weekly off), Payroll Config 14.1–14.14
 * (components, structures, statutory, pay schedule) and System 16.1–16.3.
 */
export const settingsModule = defineModule({
  key: 'settings',
  name: 'Settings',
  description: 'Leave and attendance masters, payroll configuration, security and system defaults.',
  basePath: SETTINGS_ROUTES.timeShifts,
  icon: Settings,
  enabledByDefault: true,
  permissions: SETTINGS_ACCESS_PERMISSIONS,
  accessPermissions: SETTINGS_ACCESS_PERMISSIONS,
  navigation: [
    {
      key: 'settings.time.shifts',
      label: 'Shifts',
      path: SETTINGS_ROUTES.timeShifts,
      icon: Timer,
      permission: PERMISSIONS.TIME_CONFIG.MANAGE,
    },
    {
      key: 'settings.time.holidays',
      label: 'Holidays',
      path: SETTINGS_ROUTES.timeHolidays,
      icon: CalendarClock,
      permission: PERMISSIONS.TIME_CONFIG.MANAGE,
    },
    {
      key: 'settings.time.leave-types',
      label: 'Leave Types',
      path: SETTINGS_ROUTES.timeLeaveTypes,
      icon: CalendarCheck,
      permission: PERMISSIONS.TIME_CONFIG.MANAGE,
    },
    {
      key: 'settings.time.leave-policies',
      label: 'Leave Policies',
      path: SETTINGS_ROUTES.timeLeavePolicies,
      icon: ScrollText,
      permission: PERMISSIONS.TIME_CONFIG.MANAGE,
    },
    {
      key: 'settings.payroll',
      label: 'Payroll Config',
      path: SETTINGS_ROUTES.payroll,
      icon: Calculator,
      permission: PERMISSIONS.PAYROLL.CONFIGURE,
    },
    {
      key: 'settings.system',
      label: 'System Preferences',
      path: SETTINGS_ROUTES.system,
      icon: Settings,
      permission: PERMISSIONS.SYSTEM.MANAGE,
    },
  ],
  routes: () => import('./routes/settings.routes'),
});
