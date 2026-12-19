import type { StatusTone } from '@/components/common/StatusBadge';
import type { Option } from '@/types/common/common.types';

/** Session lengths in minutes, as select values. */
export const IMPERSONATION_DURATIONS = ['15', '30', '60'] as const;
export type ImpersonationDuration = (typeof IMPERSONATION_DURATIONS)[number];

export const IMPERSONATION_DURATION_OPTIONS: Option[] = IMPERSONATION_DURATIONS.map((minutes) => ({
  value: minutes,
  label: `${minutes} minutes`,
}));

export const SESSION_STATUSES = ['ACTIVE', 'ENDED', 'EXPIRED'] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const SESSION_STATUS_META: Record<SessionStatus, { label: string; tone: StatusTone }> = {
  ACTIVE: { label: 'Active', tone: 'warning' },
  ENDED: { label: 'Ended', tone: 'neutral' },
  EXPIRED: { label: 'Expired', tone: 'info' },
};

export const SESSION_STATUS_OPTIONS: Option[] = SESSION_STATUSES.map((status) => ({
  value: status,
  label: SESSION_STATUS_META[status].label,
}));

export const IMPERSONATION_LIMITS = { reasonMin: 20, reasonMax: 500, ticketMax: 30 } as const;

/** Helpdesk or ITSM reference, e.g. HD-1042 or INC-20931. */
export const TICKET_PATTERN = /^[A-Z][A-Z0-9]*-\d+$/;
