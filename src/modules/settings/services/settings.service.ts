import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { SETTINGS_ENDPOINTS } from '../constants/settings.constants';
import type {
  PaySchedule,
  PayrollConfig,
  PayrollConfigMeta,
  SalaryComponent,
  SalaryComponentPayload,
  SalaryStructure,
  SalaryStructurePayload,
  StatutoryPayload,
  StatutorySettings,
} from '../types/payroll.types';
import type {
  BackupPayload,
  BackupSettings,
  DataExport,
  GeneralSettings,
  NotificationSettings,
  NotificationsPayload,
  SecurityPayload,
  SecuritySettings,
  SettingsStamp,
  SystemSettings,
} from '../types/system.types';
import type {
  AttendanceRules,
  AttendanceRulesPayload,
  LeaveType,
  LeaveTypePayload,
  Shift,
  ShiftPayload,
  TimeMasters,
  WeeklyOffPayload,
  WeeklyOffSettings,
} from '../types/time.types';

export const settingsService = {
  time: () => apiClient.get<TimeMasters>(SETTINGS_ENDPOINTS.time).then((r) => r.data),

  createLeaveType: (payload: LeaveTypePayload) =>
    apiClient.post<LeaveType>(SETTINGS_ENDPOINTS.leaveTypes, payload).then((r) => r.data),

  updateLeaveType: (leaveTypeId: ID, payload: LeaveTypePayload) =>
    apiClient
      .patch<LeaveType>(SETTINGS_ENDPOINTS.leaveType(leaveTypeId), payload)
      .then((r) => r.data),

  updateAttendance: (payload: AttendanceRulesPayload) =>
    apiClient.put<AttendanceRules>(SETTINGS_ENDPOINTS.attendance, payload).then((r) => r.data),

  createShift: (payload: ShiftPayload) =>
    apiClient.post<Shift>(SETTINGS_ENDPOINTS.shifts, payload).then((r) => r.data),

  updateShift: (shiftId: ID, payload: ShiftPayload) =>
    apiClient.patch<Shift>(SETTINGS_ENDPOINTS.shift(shiftId), payload).then((r) => r.data),

  updateWeeklyOff: (payload: WeeklyOffPayload) =>
    apiClient.put<WeeklyOffSettings>(SETTINGS_ENDPOINTS.weeklyOff, payload).then((r) => r.data),

  payroll: () => apiClient.get<PayrollConfig>(SETTINGS_ENDPOINTS.payroll).then((r) => r.data),

  createComponent: (payload: SalaryComponentPayload) =>
    apiClient.post<SalaryComponent>(SETTINGS_ENDPOINTS.components, payload).then((r) => r.data),

  updateComponent: (componentId: ID, payload: SalaryComponentPayload) =>
    apiClient
      .patch<SalaryComponent>(SETTINGS_ENDPOINTS.component(componentId), payload)
      .then((r) => r.data),

  createStructure: (payload: SalaryStructurePayload) =>
    apiClient.post<SalaryStructure>(SETTINGS_ENDPOINTS.structures, payload).then((r) => r.data),

  updateStructure: (structureId: ID, payload: SalaryStructurePayload) =>
    apiClient
      .patch<SalaryStructure>(SETTINGS_ENDPOINTS.structure(structureId), payload)
      .then((r) => r.data),

  updateStatutory: (payload: StatutoryPayload) =>
    apiClient
      .put<StatutorySettings & PayrollConfigMeta>(SETTINGS_ENDPOINTS.statutory, payload)
      .then((r) => r.data),

  updateSchedule: (payload: PaySchedule) =>
    apiClient
      .put<PaySchedule & PayrollConfigMeta>(SETTINGS_ENDPOINTS.schedule, payload)
      .then((r) => r.data),

  system: () => apiClient.get<SystemSettings>(SETTINGS_ENDPOINTS.system).then((r) => r.data),

  updateGeneral: (payload: GeneralSettings) =>
    apiClient
      .put<GeneralSettings & SettingsStamp>(SETTINGS_ENDPOINTS.general, payload)
      .then((r) => r.data),

  updateSecurity: (payload: SecurityPayload) =>
    apiClient
      .put<SecuritySettings & SettingsStamp>(SETTINGS_ENDPOINTS.security, payload)
      .then((r) => r.data),

  updateNotifications: (payload: NotificationsPayload) =>
    apiClient
      .put<NotificationSettings & SettingsStamp>(SETTINGS_ENDPOINTS.notifications, payload)
      .then((r) => r.data),

  updateBackups: (payload: BackupPayload) =>
    apiClient
      .put<BackupSettings & SettingsStamp>(SETTINGS_ENDPOINTS.backups, payload)
      .then((r) => r.data),

  requestExport: () => apiClient.post<DataExport>(SETTINGS_ENDPOINTS.exports).then((r) => r.data),
};
