import { z } from 'zod';

import { ROLES } from '@/constants/role.constants';
import { VALIDATION_LIMITS } from '@/constants/validation.constants';
import { zEmail, zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  BACKUP_FREQUENCIES,
  DATE_FORMATS,
  MFA_MODES,
  NUMBER_FORMATS,
  SECURITY_LIMITS,
  SSO_PROVIDERS,
  TIME_FORMATS,
  WEEK_START_DAYS,
} from '../constants/system.constants';
import { isValidTime } from '../utils/timeMasters';
import { isValidIpOrCidr } from '../utils/systemSettings';

const zWhole = (label: string, min: number, max: number) =>
  z
    .number({ error: `${label} is required` })
    .int('Use a whole number')
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max}`);

const ROLE_IDS = [
  ROLES.SUPER_ADMIN,
  ROLES.HR_ADMIN,
  ROLES.FINANCE,
  ROLES.MANAGER,
  ROLES.TEAM_LEAD,
  ROLES.MEMBER,
] as const;

export const generalSettingsSchema = z.object({
  language: zRequiredText('Language'),
  timezone: zRequiredText('Timezone'),
  dateFormat: zEnum(DATE_FORMATS, 'Date format'),
  timeFormat: zEnum(TIME_FORMATS, 'Time format'),
  numberFormat: zEnum(NUMBER_FORMATS, 'Number format'),
  weekStart: zEnum(WEEK_START_DAYS, 'Week starts on'),
});

export type GeneralSettingsInput = z.input<typeof generalSettingsSchema>;
export type GeneralSettingsValues = z.output<typeof generalSettingsSchema>;

export const securitySettingsSchema = z
  .object({
    passwordMinLength: zWhole(
      'Minimum length',
      SECURITY_LIMITS.passwordMin,
      SECURITY_LIMITS.passwordMax,
    ),
    requireUppercase: z.boolean(),
    requireNumber: z.boolean(),
    requireSymbol: z.boolean(),
    passwordExpiryDays: zWhole('Expiry', 0, SECURITY_LIMITS.expiryMax),
    passwordHistory: zWhole('Password history', 0, SECURITY_LIMITS.historyMax),
    mfa: z.array(z.object({ role: z.enum(ROLE_IDS), mode: zEnum(MFA_MODES, 'MFA') })),
    sessionIdleMinutes: zWhole('Idle timeout', SECURITY_LIMITS.idleMin, SECURITY_LIMITS.idleMax),
    ipRestriction: z.boolean(),
    ipAllowList: z
      .array(z.string().refine(isValidIpOrCidr, 'Enter an IPv4 address or CIDR range'))
      .max(SECURITY_LIMITS.allowListMax, `At most ${SECURITY_LIMITS.allowListMax} entries`),
    ssoProvider: zEnum(SSO_PROVIDERS, 'Identity provider'),
    ssoEnforced: z.boolean(),
  })
  .superRefine((values, context) => {
    if (values.ipRestriction && values.ipAllowList.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['ipAllowList'],
        message: 'Add at least one address, or nobody will be able to sign in',
      });
    }
    if (values.ssoEnforced && values.ssoProvider === 'NONE') {
      context.addIssue({
        code: 'custom',
        path: ['ssoProvider'],
        message: 'Connect an identity provider before enforcing SSO',
      });
    }
    const superAdmin = values.mfa.find((item) => item.role === ROLES.SUPER_ADMIN);
    if (superAdmin && superAdmin.mode !== 'REQUIRED') {
      const index = values.mfa.indexOf(superAdmin);
      context.addIssue({
        code: 'custom',
        path: ['mfa', index, 'mode'],
        message: 'Super admins must always use MFA',
      });
    }
  });

export type SecuritySettingsInput = z.input<typeof securitySettingsSchema>;
export type SecuritySettingsValues = z.output<typeof securitySettingsSchema>;

const zSwitches = z.object({
  email: z.boolean(),
  sms: z.boolean(),
  inApp: z.boolean(),
  whatsapp: z.boolean(),
});

export const notificationSettingsSchema = z.object({
  channels: zSwitches,
  events: z.array(zSwitches.extend({ key: z.string() })),
  senderName: zRequiredText('Sender name', VALIDATION_LIMITS.nameMaxLength),
  senderEmail: zEmail('Sender email'),
});

export type NotificationSettingsInput = z.input<typeof notificationSettingsSchema>;
export type NotificationSettingsValues = z.output<typeof notificationSettingsSchema>;

export const backupSettingsSchema = z.object({
  frequency: zEnum(BACKUP_FREQUENCIES, 'Frequency'),
  time: z.string({ error: 'Time is required' }).refine(isValidTime, 'Use a time like 02:00'),
  retentionDays: zRequiredText('Retention').transform(Number),
});

export type BackupSettingsInput = z.input<typeof backupSettingsSchema>;
export type BackupSettingsValues = z.output<typeof backupSettingsSchema>;
