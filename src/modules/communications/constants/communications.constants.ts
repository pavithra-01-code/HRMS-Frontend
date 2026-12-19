import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { ID, Option } from '@/types/common/common.types';

export const COMMUNICATIONS_ENDPOINTS = {
  overview: '/communications/overview',
  announcements: '/communications/announcements',
  announcement: (announcementId: ID) => `/communications/announcements/${announcementId}`,
  policyVersions: (policyId: ID) => `/communications/policies/${policyId}/versions`,
  policyRemind: (policyId: ID) => `/communications/policies/${policyId}/remind`,
} as const;

export const COMMUNICATIONS_ROUTES = { home: '/communications' } as const;

export const COMMUNICATION_TABS = ['ANNOUNCEMENTS', 'POLICIES'] as const;
export type CommunicationTab = (typeof COMMUNICATION_TABS)[number];

export const ANNOUNCEMENT_CATEGORIES = [
  'COMPANY',
  'POLICY_UPDATE',
  'EVENT',
  'CELEBRATION',
  'WELLNESS',
  'IT',
] as const;
export type AnnouncementCategory = (typeof ANNOUNCEMENT_CATEGORIES)[number];

export const ANNOUNCEMENT_CATEGORY_META: Record<
  AnnouncementCategory,
  { label: string; tone: AccentTone }
> = {
  COMPANY: { label: 'Company news', tone: 'primary' },
  POLICY_UPDATE: { label: 'Policy update', tone: 'danger' },
  EVENT: { label: 'Event', tone: 'info' },
  CELEBRATION: { label: 'Celebration', tone: 'violet' },
  WELLNESS: { label: 'Wellness', tone: 'success' },
  IT: { label: 'IT & systems', tone: 'warning' },
};

export const ANNOUNCEMENT_CATEGORY_OPTIONS: Option[] = ANNOUNCEMENT_CATEGORIES.map((category) => ({
  value: category,
  label: ANNOUNCEMENT_CATEGORY_META[category].label,
}));

export const ANNOUNCEMENT_STATUSES = ['PUBLISHED', 'SCHEDULED'] as const;
export type AnnouncementStatus = (typeof ANNOUNCEMENT_STATUSES)[number];

export const ANNOUNCEMENT_STATUS_META: Record<
  AnnouncementStatus,
  { label: string; tone: StatusTone }
> = {
  PUBLISHED: { label: 'Published', tone: 'success' },
  SCHEDULED: { label: 'Scheduled', tone: 'info' },
};

export const ANNOUNCEMENT_STATUS_OPTIONS: Option[] = ANNOUNCEMENT_STATUSES.map((status) => ({
  value: status,
  label: ANNOUNCEMENT_STATUS_META[status].label,
}));

export const POLICY_CATEGORIES = [
  'CONDUCT',
  'LEAVE',
  'SECURITY',
  'BENEFITS',
  'WORKPLACE',
  'COMPLIANCE',
] as const;
export type PolicyCategory = (typeof POLICY_CATEGORIES)[number];

export const POLICY_CATEGORY_LABELS: Record<PolicyCategory, string> = {
  CONDUCT: 'Conduct & ethics',
  LEAVE: 'Leave & time off',
  SECURITY: 'Information security',
  BENEFITS: 'Benefits',
  WORKPLACE: 'Workplace',
  COMPLIANCE: 'Legal & compliance',
};

export const POLICY_CATEGORY_OPTIONS: Option[] = POLICY_CATEGORIES.map((category) => ({
  value: category,
  label: POLICY_CATEGORY_LABELS[category],
}));

export const ACK_STATES = ['COMPLETE', 'ON_TRACK', 'BEHIND', 'INFO_ONLY'] as const;
export type AckState = (typeof ACK_STATES)[number];

export const ACK_STATE_META: Record<AckState, { label: string; tone: StatusTone }> = {
  COMPLETE: { label: 'Fully acknowledged', tone: 'success' },
  ON_TRACK: { label: 'On track', tone: 'info' },
  BEHIND: { label: 'Behind target', tone: 'warning' },
  INFO_ONLY: { label: 'Read only', tone: 'neutral' },
};

export const ACK_STATE_OPTIONS: Option[] = ACK_STATES.map((state) => ({
  value: state,
  label: ACK_STATE_META[state].label,
}));

/** Share of employees expected to acknowledge a policy (compliance target, %). */
export const ACK_TARGET = 95;

/** Sentinel for "everyone" in the audience picker. */
export const ALL_EMPLOYEES = 'ALL';

export const ANNOUNCEMENT_LIMITS = { titleMax: 120, bodyMax: 1500 } as const;
