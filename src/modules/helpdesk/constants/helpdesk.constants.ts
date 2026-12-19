import type { StatusTone } from '@/components/common/StatusBadge';
import type { ID, Option } from '@/types/common/common.types';

export const HELPDESK_ENDPOINTS = {
  tickets: '/helpdesk/tickets',
  ticket: (ticketId: ID) => `/helpdesk/tickets/${ticketId}`,
  messages: (ticketId: ID) => `/helpdesk/tickets/${ticketId}/messages`,
} as const;

export const HELPDESK_ROUTES = { console: '/helpdesk/console' } as const;

export const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'WAITING', 'RESOLVED'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_STATUS_META: Record<TicketStatus, { label: string; tone: StatusTone }> = {
  OPEN: { label: 'Open', tone: 'info' },
  IN_PROGRESS: { label: 'In progress', tone: 'primary' },
  WAITING: { label: 'Waiting on employee', tone: 'warning' },
  RESOLVED: { label: 'Resolved', tone: 'success' },
};

export const TICKET_PRIORITIES = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_PRIORITY_META: Record<
  TicketPriority,
  { label: string; tone: StatusTone; slaHours: number }
> = {
  URGENT: { label: 'Urgent', tone: 'danger', slaHours: 4 },
  HIGH: { label: 'High', tone: 'warning', slaHours: 8 },
  MEDIUM: { label: 'Medium', tone: 'info', slaHours: 24 },
  LOW: { label: 'Low', tone: 'neutral', slaHours: 48 },
};

export const TICKET_CATEGORIES = [
  'PAYROLL',
  'LEAVE',
  'BENEFITS',
  'LETTERS',
  'POLICY',
  'IT_ACCESS',
] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_CATEGORY_LABELS: Record<TicketCategory, string> = {
  PAYROLL: 'Payroll & tax',
  LEAVE: 'Leave & attendance',
  BENEFITS: 'Benefits & insurance',
  LETTERS: 'Letters & documents',
  POLICY: 'Policy question',
  IT_ACCESS: 'Access & accounts',
};

export const TICKET_CATEGORY_OPTIONS: Option[] = TICKET_CATEGORIES.map((category) => ({
  value: category,
  label: TICKET_CATEGORY_LABELS[category],
}));

export const QUEUE_VIEWS = ['ACTIVE', 'MINE', 'UNASSIGNED', 'RESOLVED'] as const;
export type QueueView = (typeof QUEUE_VIEWS)[number];

export const QUEUE_VIEW_LABELS: Record<QueueView, string> = {
  ACTIVE: 'Open',
  MINE: 'Mine',
  UNASSIGNED: 'Unassigned',
  RESOLVED: 'Resolved',
};

/** Value of the assignee picker for "nobody". */
export const UNASSIGNED = 'UNASSIGNED';

/** Tickets due within this many hours are flagged as due soon. */
export const SLA_WARNING_HOURS = 2;

export const SLA_STATES = ['BREACHED', 'DUE_SOON', 'ON_TRACK', 'MET', 'MISSED'] as const;
export type SlaState = (typeof SLA_STATES)[number];

export const SLA_STATE_META: Record<SlaState, { label: string; tone: StatusTone }> = {
  BREACHED: { label: 'SLA breached', tone: 'danger' },
  DUE_SOON: { label: 'Due soon', tone: 'warning' },
  ON_TRACK: { label: 'On track', tone: 'neutral' },
  MET: { label: 'SLA met', tone: 'success' },
  MISSED: { label: 'SLA missed', tone: 'danger' },
};
