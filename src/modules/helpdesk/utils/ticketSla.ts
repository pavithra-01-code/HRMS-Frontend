import { differenceInMinutes, parseISO } from 'date-fns';

import { SLA_WARNING_HOURS, type QueueView, type SlaState } from '../constants/helpdesk.constants';
import type { Ticket } from '../types/helpdesk.types';

const MINUTES_PER_HOUR = 60;

export const isActive = (ticket: Pick<Ticket, 'status'>) => ticket.status !== 'RESOLVED';

export function slaState(ticket: Ticket, now = new Date()): SlaState {
  const due = parseISO(ticket.slaDueAt);
  if (!isActive(ticket)) {
    return ticket.resolvedAt && parseISO(ticket.resolvedAt) <= due ? 'MET' : 'MISSED';
  }
  const minutesLeft = differenceInMinutes(due, now);
  if (minutesLeft < 0) return 'BREACHED';
  if (minutesLeft <= SLA_WARNING_HOURS * MINUTES_PER_HOUR) return 'DUE_SOON';
  return 'ON_TRACK';
}

/** "3h 20m left", "45m overdue". */
export function slaCountdown(ticket: Ticket, now = new Date()): string {
  const minutes = differenceInMinutes(parseISO(ticket.slaDueAt), now);
  const absolute = Math.abs(minutes);
  const hours = Math.floor(absolute / MINUTES_PER_HOUR);
  const rest = absolute % MINUTES_PER_HOUR;
  const span = hours ? `${hours}h${rest ? ` ${rest}m` : ''}` : `${rest}m`;
  return minutes < 0 ? `${span} overdue` : `${span} left`;
}

export function inView(view: QueueView, ticket: Ticket, me: string | undefined): boolean {
  switch (view) {
    case 'ACTIVE':
      return isActive(ticket);
    case 'MINE':
      return isActive(ticket) && ticket.assignee === me;
    case 'UNASSIGNED':
      return isActive(ticket) && !ticket.assignee;
    case 'RESOLVED':
      return !isActive(ticket);
  }
}

/** Breached first, then the closest deadline. Resolved tickets newest first. */
export function byUrgency(a: Ticket, b: Ticket): number {
  if (isActive(a) !== isActive(b)) return isActive(a) ? -1 : 1;
  if (!isActive(a)) return b.updatedAt.localeCompare(a.updatedAt);
  return a.slaDueAt.localeCompare(b.slaDueAt);
}
