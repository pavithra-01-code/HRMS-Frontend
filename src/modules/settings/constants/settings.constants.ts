import type { Permission } from '@/permissions/permission.types';
import { PERMISSIONS } from '@/permissions/permissions';
import type { ID } from '@/types/common/common.types';

/** Any one of these opens the settings module; each page checks its own. */
export const SETTINGS_ACCESS_PERMISSIONS: Permission[] = [
  PERMISSIONS.TIME_CONFIG.MANAGE,
  PERMISSIONS.PAYROLL.CONFIGURE,
  PERMISSIONS.SYSTEM.MANAGE,
];

export const SETTINGS_ENDPOINTS = {
  time: '/settings/time',
  leaveTypes: '/settings/time/leave-types',
  leaveType: (leaveTypeId: ID) => `/settings/time/leave-types/${leaveTypeId}`,
  attendance: '/settings/time/attendance',
  shifts: '/settings/time/shifts',
  shift: (shiftId: ID) => `/settings/time/shifts/${shiftId}`,
  weeklyOff: '/settings/time/weekly-off',
  payroll: '/settings/payroll',
  components: '/settings/payroll/components',
  component: (componentId: ID) => `/settings/payroll/components/${componentId}`,
  structures: '/settings/payroll/structures',
  structure: (structureId: ID) => `/settings/payroll/structures/${structureId}`,
  statutory: '/settings/payroll/statutory',
  schedule: '/settings/payroll/schedule',
  system: '/settings/system',
  general: '/settings/system/general',
  security: '/settings/system/security',
  notifications: '/settings/system/notifications',
  backups: '/settings/system/backups',
  exports: '/settings/system/exports',
} as const;

export const SETTINGS_ROUTES = {
  time: '/settings/time',
  timeShifts: '/settings/time/shifts',
  timeHolidays: '/settings/time/holidays',
  timeBreakManagement: '/settings/time/break-management',
  timeLeaveTypes: '/settings/time/leave-types',
  timeLeavePolicies: '/settings/time/leave-policies',
  payroll: '/settings/payroll',
  /** Relocated under Workplace Settings. */
  system: '/settings/system/preferences',
} as const;
