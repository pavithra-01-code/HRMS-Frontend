import type { StatusTone } from '@/components/common/StatusBadge';
import { ROLES, type BuiltInRoleId } from '@/constants/role.constants';
import type { Option } from '@/types/common/common.types';

export const SYSTEM_TABS = ['GENERAL', 'SECURITY', 'NOTIFICATIONS', 'DATA'] as const;
export type SystemTab = (typeof SYSTEM_TABS)[number];

export const SYSTEM_TAB_LABELS: Record<SystemTab, string> = {
  GENERAL: 'General',
  SECURITY: 'Security',
  NOTIFICATIONS: 'Notifications',
  DATA: 'Data & backups',
};

export const LANGUAGE_OPTIONS: Option[] = [
  { value: 'en-IN', label: 'English (India)' },
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'hi-IN', label: 'हिन्दी · Hindi' },
  { value: 'kn-IN', label: 'ಕನ್ನಡ · Kannada' },
  { value: 'ta-IN', label: 'தமிழ் · Tamil' },
  { value: 'mr-IN', label: 'मराठी · Marathi' },
];

export const SYSTEM_TIMEZONE_OPTIONS: Option[] = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+5:30)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (UTC+4)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (UTC+8)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'America/New_York', label: 'America/New_York (ET)' },
  { value: 'UTC', label: 'UTC' },
];

/** date-fns patterns. */
export const DATE_FORMATS = ['dd MMM yyyy', 'dd/MM/yyyy', 'MM/dd/yyyy', 'yyyy-MM-dd'] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];

export const TIME_FORMATS = ['HH:mm', 'hh:mm a'] as const;
export type TimeFormat = (typeof TIME_FORMATS)[number];

export const TIME_FORMAT_LABELS: Record<TimeFormat, string> = {
  'HH:mm': '24-hour (18:30)',
  'hh:mm a': '12-hour (06:30 PM)',
};

export const NUMBER_FORMATS = ['en-IN', 'en-US', 'de-DE'] as const;
export type NumberFormat = (typeof NUMBER_FORMATS)[number];

export const NUMBER_FORMAT_LABELS: Record<NumberFormat, string> = {
  'en-IN': 'Indian (lakh, crore)',
  'en-US': 'International (million)',
  'de-DE': 'European (1.234,5)',
};

export const WEEK_START_DAYS = ['MONDAY', 'SUNDAY', 'SATURDAY'] as const;
export type WeekStartDay = (typeof WEEK_START_DAYS)[number];

/** date-fns `weekStartsOn` index for each choice, as in the client locale config. */
export const WEEK_START_INDEX: Record<WeekStartDay, number> = {
  SUNDAY: 0,
  MONDAY: 1,
  SATURDAY: 6,
};

export const WEEK_START_OPTIONS: Option[] = WEEK_START_DAYS.map((day) => ({
  value: day,
  label: day.charAt(0) + day.slice(1).toLowerCase(),
}));

export const MFA_MODES = ['REQUIRED', 'OPTIONAL', 'OFF'] as const;
export type MfaMode = (typeof MFA_MODES)[number];

export const MFA_MODE_META: Record<MfaMode, { label: string; tone: StatusTone }> = {
  REQUIRED: { label: 'Required', tone: 'success' },
  OPTIONAL: { label: 'Optional', tone: 'warning' },
  OFF: { label: 'Off', tone: 'neutral' },
};

export const MFA_MODE_OPTIONS: Option[] = MFA_MODES.map((mode) => ({
  value: mode,
  label: MFA_MODE_META[mode].label,
}));

export const ROLE_LABELS: Record<BuiltInRoleId, string> = {
  [ROLES.SUPER_ADMIN]: 'Super admin',
  [ROLES.HR_ADMIN]: 'HR admin',
  [ROLES.FINANCE]: 'Finance',
  [ROLES.MANAGER]: 'Manager',
  [ROLES.TEAM_LEAD]: 'Team lead',
  [ROLES.MEMBER]: 'Employee',
};

export const SSO_PROVIDERS = ['NONE', 'GOOGLE', 'MICROSOFT', 'OKTA'] as const;
export type SsoProvider = (typeof SSO_PROVIDERS)[number];

export const SSO_PROVIDER_OPTIONS: Option[] = [
  { value: 'NONE', label: 'Not connected' },
  { value: 'GOOGLE', label: 'Google Workspace' },
  { value: 'MICROSOFT', label: 'Microsoft Entra ID' },
  { value: 'OKTA', label: 'Okta' },
];

export const SECURITY_LIMITS = {
  passwordMin: 8,
  passwordMax: 64,
  expiryMax: 365,
  historyMax: 24,
  idleMin: 5,
  idleMax: 240,
  allowListMax: 50,
} as const;

export const CHANNELS = ['email', 'sms', 'inApp', 'whatsapp'] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_LABELS: Record<Channel, string> = {
  email: 'Email',
  sms: 'SMS',
  inApp: 'In-app',
  whatsapp: 'WhatsApp',
};

export const NOTIFICATION_CATEGORIES = [
  'TIME',
  'PAY',
  'LIFECYCLE',
  'SECURITY',
  'ENGAGEMENT',
] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> = {
  TIME: 'Leave & attendance',
  PAY: 'Payroll',
  LIFECYCLE: 'Joining & exit',
  SECURITY: 'Account & security',
  ENGAGEMENT: 'Engagement',
};

export const DOMAIN_STATUSES = ['VERIFIED', 'PENDING', 'FAILED'] as const;
export type DomainStatus = (typeof DOMAIN_STATUSES)[number];

export const DOMAIN_STATUS_META: Record<DomainStatus, { label: string; tone: StatusTone }> = {
  VERIFIED: { label: 'Verified', tone: 'success' },
  PENDING: { label: 'Pending DNS', tone: 'warning' },
  FAILED: { label: 'Failed', tone: 'danger' },
};

export const BACKUP_FREQUENCIES = ['HOURLY', 'EVERY_6_HOURS', 'DAILY', 'WEEKLY'] as const;
export type BackupFrequency = (typeof BACKUP_FREQUENCIES)[number];

export const BACKUP_FREQUENCY_LABELS: Record<BackupFrequency, string> = {
  HOURLY: 'Every hour',
  EVERY_6_HOURS: 'Every 6 hours',
  DAILY: 'Daily',
  WEEKLY: 'Weekly (Sunday)',
};

export const BACKUP_FREQUENCY_OPTIONS: Option[] = BACKUP_FREQUENCIES.map((frequency) => ({
  value: frequency,
  label: BACKUP_FREQUENCY_LABELS[frequency],
}));

export const BACKUP_RETENTION_OPTIONS: Option[] = [7, 14, 35, 90, 365].map((days) => ({
  value: String(days),
  label: `${days} days`,
}));

export const EXPORT_STATUSES = ['PROCESSING', 'READY', 'EXPIRED'] as const;
export type ExportStatus = (typeof EXPORT_STATUSES)[number];

export const EXPORT_STATUS_META: Record<ExportStatus, { label: string; tone: StatusTone }> = {
  PROCESSING: { label: 'Preparing', tone: 'info' },
  READY: { label: 'Ready to download', tone: 'success' },
  EXPIRED: { label: 'Link expired', tone: 'neutral' },
};
