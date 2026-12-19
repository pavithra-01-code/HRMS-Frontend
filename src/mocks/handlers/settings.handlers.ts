import { toneAt } from '@/components/common/tones';
import { SETTINGS_ENDPOINTS } from '@/modules/settings/constants/settings.constants';
import { LEAVE_TYPE_TONES } from '@/modules/settings/constants/time.constants';
import type {
  PaySchedule,
  SalaryComponent,
  SalaryComponentPayload,
  SalaryStructure,
  SalaryStructurePayload,
  StatutoryPayload,
} from '@/modules/settings/types/payroll.types';
import type {
  BackupPayload,
  DataExport,
  GeneralSettings,
  NotificationsPayload,
  SecurityPayload,
} from '@/modules/settings/types/system.types';
import type {
  AttendanceRulesPayload,
  LeaveType,
  LeaveTypePayload,
  Shift,
  ShiftPayload,
  WeeklyOffPayload,
} from '@/modules/settings/types/time.types';
import { isValidIpOrCidr } from '@/modules/settings/utils/systemSettings';
import { crossesMidnight, shiftSpanMinutes } from '@/modules/settings/utils/timeMasters';
import type { Permission } from '@/permissions/permission.types';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  createAttendanceRules,
  createBackupSettings,
  createGeneralSettings,
  createLeaveTypes,
  createNotificationSettings,
  createPaySchedule,
  createSalaryComponents,
  createSalaryStructures,
  createSecuritySettings,
  createShiftMasters,
  createStatutorySettings,
  createWeeklyOff,
  employeesInGrades,
} from '../data/settings';
import { MockHttpError, type MockRoute, type MockRequest } from '../mockServer';

import { requirePermission } from './session';

const { TIME_CONFIG, PAYROLL, SYSTEM } = PERMISSIONS;

let leaveTypes = createLeaveTypes();
let attendance = createAttendanceRules();
let shifts = createShiftMasters();
let weeklyOff = createWeeklyOff();
let components = createSalaryComponents();
let structures = createSalaryStructures();
let statutory = createStatutorySettings();
let schedule = createPaySchedule();
let general = createGeneralSettings();
let security = createSecuritySettings();
let notifications = createNotificationSettings();
let backups = createBackupSettings();

/** Shifts longer than this are almost always a data-entry mistake. */
const MAX_SHIFT_MINUTES = 14 * 60;

function invalid(fieldErrors: Record<string, string>): never {
  throw new MockHttpError(422, { code: 'VALIDATION', message: 'Validation failed', fieldErrors });
}

function notFound(what: string): never {
  throw new MockHttpError(404, { code: 'NOT_FOUND', message: `${what} not found` });
}

const stampFor = (request: MockRequest, permission: Permission) => {
  const user = requirePermission(request, permission);
  return { updatedAt: new Date().toISOString(), updatedBy: user.fullName };
};

function uniqueCode<T extends { id: string; code: string }>(
  items: readonly T[],
  code: string,
  current?: T,
) {
  const normalized = code.toUpperCase();
  if (items.some((item) => item.code === normalized && item.id !== current?.id)) {
    invalid({ code: `${normalized} is already in use` });
  }
  return normalized;
}

function validateShift(payload: ShiftPayload) {
  const span = shiftSpanMinutes(payload.start, payload.end);
  if (span > MAX_SHIFT_MINUTES) {
    invalid({ end: `Shifts can be at most ${MAX_SHIFT_MINUTES / 60} hours long` });
  }
  if (span - payload.breakMinutes <= 0) invalid({ breakMinutes: 'Break is longer than the shift' });
}

/** Shifts that run past midnight earn the night allowance. */
const isNightShift = (payload: ShiftPayload) => crossesMidnight(payload.start, payload.end);

export const settingsHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: SETTINGS_ENDPOINTS.time,
    handler: (request) => {
      requirePermission(request, TIME_CONFIG.MANAGE);
      return { data: { leaveTypes, attendance, shifts, weeklyOff } };
    },
  },
  {
    method: 'POST',
    path: SETTINGS_ENDPOINTS.leaveTypes,
    handler: (request) => {
      requirePermission(request, TIME_CONFIG.MANAGE);
      const payload = request.body as LeaveTypePayload;
      const code = uniqueCode(leaveTypes, payload.code);
      const leave: LeaveType = {
        ...payload,
        id: `lt-${Date.now()}`,
        code,
        name: payload.name.trim(),
        tone: LEAVE_TYPE_TONES[leaveTypes.length % LEAVE_TYPE_TONES.length] ?? 'primary',
      };
      leaveTypes = [...leaveTypes, leave];
      return { status: 201, data: leave };
    },
  },
  {
    method: 'PATCH',
    path: SETTINGS_ENDPOINTS.leaveType(':leaveTypeId'),
    handler: (request) => {
      requirePermission(request, TIME_CONFIG.MANAGE);
      const current =
        leaveTypes.find((item) => item.id === request.params.leaveTypeId) ?? notFound('Leave type');
      const payload = request.body as LeaveTypePayload;
      const code = uniqueCode(leaveTypes, payload.code, current);
      if (current.code === 'LOP' && payload.paid) {
        invalid({ paid: 'Loss of pay is always unpaid' });
      }
      const updated: LeaveType = { ...current, ...payload, code, name: payload.name.trim() };
      leaveTypes = leaveTypes.map((item) => (item === current ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'PUT',
    path: SETTINGS_ENDPOINTS.attendance,
    handler: (request) => {
      const updatedStamp = stampFor(request, TIME_CONFIG.MANAGE);
      const payload = request.body as AttendanceRulesPayload;
      if (payload.halfDayHours >= payload.fullDayHours) {
        invalid({ halfDayHours: 'Must be less than the full-day hours' });
      }
      attendance = { ...payload, ...updatedStamp };
      return { data: attendance };
    },
  },
  {
    method: 'POST',
    path: SETTINGS_ENDPOINTS.shifts,
    handler: (request) => {
      requirePermission(request, TIME_CONFIG.MANAGE);
      const payload = request.body as ShiftPayload;
      const code = uniqueCode(shifts, payload.code);
      validateShift(payload);
      const shift: Shift = {
        ...payload,
        id: `shift-${Date.now()}`,
        code,
        name: payload.name.trim(),
        nightAllowance: payload.nightAllowance || isNightShift(payload),
        tone: toneAt(shifts.length),
      };
      shifts = [...shifts, shift];
      return { status: 201, data: shift };
    },
  },
  {
    method: 'PATCH',
    path: SETTINGS_ENDPOINTS.shift(':shiftId'),
    handler: (request) => {
      requirePermission(request, TIME_CONFIG.MANAGE);
      const current =
        shifts.find((item) => item.id === request.params.shiftId) ?? notFound('Shift');
      const payload = request.body as ShiftPayload;
      const code = uniqueCode(shifts, payload.code, current);
      validateShift(payload);
      const updated: Shift = { ...current, ...payload, code, name: payload.name.trim() };
      shifts = shifts.map((item) => (item === current ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'PUT',
    path: SETTINGS_ENDPOINTS.weeklyOff,
    handler: (request) => {
      const updatedStamp = stampFor(request, TIME_CONFIG.MANAGE);
      const payload = request.body as WeeklyOffPayload;
      const byLocation = new Map(payload.policies.map((policy) => [policy.locationId, policy]));
      const unknown = payload.policies.find(
        (policy) => !weeklyOff.policies.some((item) => item.locationId === policy.locationId),
      );
      if (unknown) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Locations changed since you opened this page. Reload and try again.',
        });
      }
      weeklyOff = {
        ...weeklyOff,
        ...updatedStamp,
        policies: weeklyOff.policies.map((policy) => {
          const next = byLocation.get(policy.locationId);
          return next ? { ...policy, ...next } : policy;
        }),
      };
      return { data: weeklyOff };
    },
  },
  {
    method: 'GET',
    path: SETTINGS_ENDPOINTS.payroll,
    handler: (request) => {
      requirePermission(request, PAYROLL.CONFIGURE);
      return { data: { components, structures, statutory, schedule } };
    },
  },
  {
    method: 'POST',
    path: SETTINGS_ENDPOINTS.components,
    handler: (request) => {
      requirePermission(request, PAYROLL.CONFIGURE);
      const payload = request.body as SalaryComponentPayload;
      const code = uniqueCode(components, payload.code);
      const component: SalaryComponent = {
        ...payload,
        id: `sc-${Date.now()}`,
        code,
        name: payload.name.trim(),
        statutory: false,
      };
      components = [...components, component];
      return { status: 201, data: component };
    },
  },
  {
    method: 'PATCH',
    path: SETTINGS_ENDPOINTS.component(':componentId'),
    handler: (request) => {
      requirePermission(request, PAYROLL.CONFIGURE);
      const current =
        components.find((item) => item.id === request.params.componentId) ??
        notFound('Salary component');
      const payload = request.body as SalaryComponentPayload;
      const code = uniqueCode(components, payload.code, current);
      if (current.statutory && (payload.code !== current.code || payload.type !== current.type)) {
        invalid({ code: 'Statutory components keep their code and type' });
      }
      if (current.statutory && !payload.active) {
        invalid({ active: 'Switch statutory deductions off on the Statutory tab instead' });
      }
      const updated: SalaryComponent = { ...current, ...payload, code, name: payload.name.trim() };
      components = components.map((item) => (item === current ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'POST',
    path: SETTINGS_ENDPOINTS.structures,
    handler: (request) => {
      requirePermission(request, PAYROLL.CONFIGURE);
      const payload = request.body as SalaryStructurePayload;
      const structure: SalaryStructure = {
        ...payload,
        id: `ss-${Date.now()}`,
        name: payload.name.trim(),
        employees: 0,
      };
      structures = [...structures, structure];
      return { status: 201, data: structure };
    },
  },
  {
    method: 'PATCH',
    path: SETTINGS_ENDPOINTS.structure(':structureId'),
    handler: (request) => {
      requirePermission(request, PAYROLL.CONFIGURE);
      const current =
        structures.find((item) => item.id === request.params.structureId) ??
        notFound('Salary structure');
      const payload = request.body as SalaryStructurePayload;
      const updated: SalaryStructure = {
        ...current,
        ...payload,
        name: payload.name.trim(),
        employees: employeesInGrades(payload.gradeFrom, payload.gradeTo),
      };
      structures = structures.map((item) => (item === current ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'PUT',
    path: SETTINGS_ENDPOINTS.statutory,
    handler: (request) => {
      const updatedStamp = stampFor(request, PAYROLL.CONFIGURE);
      const payload = request.body as StatutoryPayload;
      statutory = {
        ...payload,
        pt: { ...statutory.pt, enabled: payload.pt.enabled },
        ...updatedStamp,
      };
      return { data: statutory };
    },
  },
  {
    method: 'PUT',
    path: SETTINGS_ENDPOINTS.schedule,
    handler: (request) => {
      const updatedStamp = stampFor(request, PAYROLL.CONFIGURE);
      schedule = { ...(request.body as PaySchedule), ...updatedStamp };
      return { data: schedule };
    },
  },
  {
    method: 'GET',
    path: SETTINGS_ENDPOINTS.system,
    handler: (request) => {
      requirePermission(request, SYSTEM.MANAGE);
      return { data: { general, security, notifications, backups } };
    },
  },
  {
    method: 'PUT',
    path: SETTINGS_ENDPOINTS.general,
    handler: (request) => {
      const updatedStamp = stampFor(request, SYSTEM.MANAGE);
      general = { ...(request.body as GeneralSettings), ...updatedStamp };
      return { data: general };
    },
  },
  {
    method: 'PUT',
    path: SETTINGS_ENDPOINTS.security,
    handler: (request) => {
      const updatedStamp = stampFor(request, SYSTEM.MANAGE);
      const payload = request.body as SecurityPayload;
      const badIp = payload.ipAllowList.find((entry) => !isValidIpOrCidr(entry));
      if (badIp) invalid({ ipAllowList: `${badIp} is not a valid IPv4 address or range` });
      if (payload.ssoEnforced && payload.ssoProvider === 'NONE') {
        invalid({ ssoProvider: 'Connect an identity provider before enforcing SSO' });
      }
      const modes = new Map(payload.mfa.map((item) => [item.role, item.mode]));
      security = {
        ...payload,
        mfa: security.mfa.map((item) => ({ ...item, mode: modes.get(item.role) ?? item.mode })),
        ...updatedStamp,
      };
      return { data: security };
    },
  },
  {
    method: 'PUT',
    path: SETTINGS_ENDPOINTS.notifications,
    handler: (request) => {
      const updatedStamp = stampFor(request, SYSTEM.MANAGE);
      const payload = request.body as NotificationsPayload;
      const byKey = new Map(payload.events.map((event) => [event.key, event]));
      notifications = {
        ...notifications,
        ...updatedStamp,
        channels: payload.channels,
        senderName: payload.senderName.trim(),
        senderEmail: payload.senderEmail.trim(),
        events: notifications.events.map((event) => {
          const next = byKey.get(event.key);
          if (!next) return event;
          const locked = Object.fromEntries(event.locked.map((channel) => [channel, true]));
          return {
            ...event,
            email: next.email,
            sms: next.sms,
            inApp: next.inApp,
            whatsapp: next.whatsapp,
            ...locked,
          };
        }),
      };
      return { data: notifications };
    },
  },
  {
    method: 'PUT',
    path: SETTINGS_ENDPOINTS.backups,
    handler: (request) => {
      const updatedStamp = stampFor(request, SYSTEM.MANAGE);
      const payload = request.body as BackupPayload;
      backups = { ...backups, ...payload, ...updatedStamp };
      return { data: backups };
    },
  },
  {
    method: 'POST',
    path: SETTINGS_ENDPOINTS.exports,
    handler: (request) => {
      const user = requirePermission(request, SYSTEM.MANAGE);
      if (backups.exports.some((item) => item.status === 'PROCESSING')) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'An export is already being prepared. You will get an email when it is ready.',
        });
      }
      const created: DataExport = {
        id: `export-${Date.now()}`,
        requestedBy: user.fullName,
        requestedAt: new Date().toISOString(),
        status: 'PROCESSING',
      };
      backups = { ...backups, exports: [created, ...backups.exports] };
      return { status: 201, data: created };
    },
  },
];
