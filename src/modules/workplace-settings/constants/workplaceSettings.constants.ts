import type { LucideIcon } from 'lucide-react';
import {
  Bell,
  Building2,
  CalendarClock,
  Globe2,
  KeyRound,
  LayoutDashboard,
  Palette,
  Plug,
  ScrollText,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';

import type { Permission } from '@/permissions/permission.types';
import { PERMISSIONS } from '@/permissions/permissions';

export const WORKPLACE_SETTINGS_ROUTES = {
  root: '/settings',
  general: '/settings/general',
  appearance: '/settings/appearance',
  notifications: '/settings/notifications',
  preferences: '/settings/preferences',
  accountSecurity: '/settings/account-security',
  organization: '/settings/organization',
  timeOperations: '/settings/time-operations',
  accessControl: '/settings/access-control',
  system: '/settings/system',
  systemPreferences: '/settings/system/preferences',
  integrations: '/settings/integrations',
} as const;

export type WorkplaceSettingsSection =
  | 'overview'
  | 'general'
  | 'appearance'
  | 'notifications'
  | 'preferences'
  | 'account-security'
  | 'organization'
  | 'time-operations'
  | 'access-control'
  | 'system'
  | 'integrations';

export interface WorkplaceSettingsNavItem {
  id: WorkplaceSettingsSection;
  label: string;
  description: string;
  path: string;
  icon: LucideIcon;
  group: 'personal' | 'operational';
  /** When set, the card/nav item is shown only if the user has any of these. */
  anyOf?: readonly Permission[];
}

export const WORKPLACE_SETTINGS_NAV: readonly WorkplaceSettingsNavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    description: 'Browse all workplace settings',
    path: WORKPLACE_SETTINGS_ROUTES.root,
    icon: LayoutDashboard,
    group: 'personal',
  },
  {
    id: 'general',
    label: 'General',
    description: 'Language, region, date and time',
    path: WORKPLACE_SETTINGS_ROUTES.general,
    icon: Globe2,
    group: 'personal',
  },
  {
    id: 'appearance',
    label: 'Appearance',
    description: 'Theme, colours, font and layout',
    path: WORKPLACE_SETTINGS_ROUTES.appearance,
    icon: Palette,
    group: 'personal',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    description: 'Email, in-app and module alerts',
    path: WORKPLACE_SETTINGS_ROUTES.notifications,
    icon: Bell,
    group: 'personal',
  },
  {
    id: 'preferences',
    label: 'Preferences',
    description: 'Keyboard, dashboard and list defaults',
    path: WORKPLACE_SETTINGS_ROUTES.preferences,
    icon: SlidersHorizontal,
    group: 'personal',
  },
  {
    id: 'account-security',
    label: 'Account & Security',
    description: 'Password, MFA and sessions',
    path: WORKPLACE_SETTINGS_ROUTES.accountSecurity,
    icon: KeyRound,
    group: 'personal',
  },
  {
    id: 'organization',
    label: 'Organization',
    description: 'Company, departments and designations',
    path: WORKPLACE_SETTINGS_ROUTES.organization,
    icon: Building2,
    group: 'operational',
    anyOf: [PERMISSIONS.ORGANIZATION.MANAGE, PERMISSIONS.ORGANIZATION.VIEW],
  },
  {
    id: 'time-operations',
    label: 'Time Operations',
    description: 'Shifts, holidays, leave and attendance policies',
    path: WORKPLACE_SETTINGS_ROUTES.timeOperations,
    icon: CalendarClock,
    group: 'operational',
    anyOf: [PERMISSIONS.TIME_CONFIG.MANAGE],
  },
  {
    id: 'access-control',
    label: 'Access Control',
    description: 'Roles, permissions and users',
    path: WORKPLACE_SETTINGS_ROUTES.accessControl,
    icon: Shield,
    group: 'operational',
    anyOf: [PERMISSIONS.ACCESS.MANAGE_USERS, PERMISSIONS.ACCESS.MANAGE_ROLES],
  },
  {
    id: 'system',
    label: 'System',
    description: 'Templates, lookups, announcements and audit logs',
    path: WORKPLACE_SETTINGS_ROUTES.system,
    icon: ScrollText,
    group: 'operational',
    anyOf: [PERMISSIONS.SYSTEM.MANAGE, PERMISSIONS.SYSTEM.VIEW, PERMISSIONS.AUDIT.VIEW],
  },
  {
    id: 'integrations',
    label: 'Integrations',
    description: 'Biometric, email, SMS and other services',
    path: WORKPLACE_SETTINGS_ROUTES.integrations,
    icon: Plug,
    group: 'operational',
    anyOf: [PERMISSIONS.INTEGRATION.MANAGE, PERMISSIONS.SYSTEM.MANAGE],
  },
] as const;

/** Overview cards exclude the Overview nav row itself. */
export const WORKPLACE_SETTINGS_CARDS = WORKPLACE_SETTINGS_NAV.filter(
  (item) => item.id !== 'overview',
);

export const OPS_LINKS = {
  company: '/ops/org/company',
  departments: '/ops/org/departments',
  designations: '/ops/org/designations',
  lookupValues: '/ops/system/lookup-values',
  shifts: '/ops/time/shifts',
  holidays: '/ops/time/holidays',
  leaveTypes: '/ops/leave/types',
  leavePolicies: '/ops/leave/policies',
  attendanceRequestPolicies: '/ops/time/attendance-request-policies',
  attendanceSubmission: '/ops/time/submission',
  users: '/ops/access/users',
  roles: '/ops/access/roles',
  emailTemplates: '/ops/notifications/templates',
  smsTemplates: '/ops/system/sms-templates',
  notificationRules: '/ops/notifications/rules',
  lookupCategories: '/ops/system/lookups',
  announcements: '/ops/system/announcements',
  auditLogs: '/ops/system/audit',
  integrations: '/ops/system/integrations',
} as const;
