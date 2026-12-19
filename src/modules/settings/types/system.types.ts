import type { BuiltInRoleId } from '@/constants/role.constants';
import type { ID } from '@/types/common/common.types';

import type {
  BackupFrequency,
  Channel,
  DateFormat,
  DomainStatus,
  ExportStatus,
  MfaMode,
  NotificationCategory,
  NumberFormat,
  SsoProvider,
  TimeFormat,
  WeekStartDay,
} from '../constants/system.constants';

export interface SettingsStamp {
  updatedAt: string;
  updatedBy: string;
}

export interface GeneralSettings {
  language: string;
  timezone: string;
  dateFormat: DateFormat;
  timeFormat: TimeFormat;
  numberFormat: NumberFormat;
  weekStart: WeekStartDay;
}

export interface RoleMfa {
  role: BuiltInRoleId;
  mode: MfaMode;
  /** People with the role, to show how many are affected. */
  users: number;
}

export interface SecuritySettings {
  passwordMinLength: number;
  requireUppercase: boolean;
  requireNumber: boolean;
  requireSymbol: boolean;
  /** 0 = never expires. */
  passwordExpiryDays: number;
  passwordHistory: number;
  mfa: RoleMfa[];
  sessionIdleMinutes: number;
  ipRestriction: boolean;
  ipAllowList: string[];
  ssoProvider: SsoProvider;
  ssoEnforced: boolean;
}

export type SecurityPayload = Omit<SecuritySettings, 'mfa'> & {
  mfa: Pick<RoleMfa, 'role' | 'mode'>[];
};

export type ChannelSwitches = Record<Channel, boolean>;

export interface NotificationEvent extends ChannelSwitches {
  key: string;
  label: string;
  category: NotificationCategory;
  /** Channels that cannot be turned off for this event (e.g. password reset by email). */
  locked: Channel[];
}

export interface DnsRecord {
  type: 'SPF' | 'DKIM' | 'DMARC';
  status: DomainStatus;
}

export interface NotificationSettings {
  channels: ChannelSwitches;
  events: NotificationEvent[];
  senderName: string;
  senderEmail: string;
  domain: string;
  domainStatus: DomainStatus;
  dnsRecords: DnsRecord[];
}

export interface NotificationsPayload {
  channels: ChannelSwitches;
  events: (Pick<NotificationEvent, 'key'> & ChannelSwitches)[];
  senderName: string;
  senderEmail: string;
}

export interface DataExport {
  id: ID;
  requestedBy: string;
  requestedAt: string;
  status: ExportStatus;
  sizeMb?: number;
}

export interface BackupSettings {
  frequency: BackupFrequency;
  /** HH:mm in the tenant timezone, for daily and weekly backups. */
  time: string;
  retentionDays: number;
  region: string;
  lastBackupAt: string;
  lastBackupSizeMb: number;
  exports: DataExport[];
}

export type BackupPayload = Pick<BackupSettings, 'frequency' | 'time' | 'retentionDays'>;

export interface SystemSettings {
  general: GeneralSettings & SettingsStamp;
  security: SecuritySettings & SettingsStamp;
  notifications: NotificationSettings & SettingsStamp;
  backups: BackupSettings & SettingsStamp;
}
