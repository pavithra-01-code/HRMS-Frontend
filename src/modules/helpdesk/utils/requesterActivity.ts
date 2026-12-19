import { differenceInMinutes, parseISO } from 'date-fns';

import type { Ticket } from '../types/helpdesk.types';

export interface RequesterActivity {
  label: string;
  dot: string;
}

export function requesterActivity(ticket: Ticket, now = new Date()): RequesterActivity {
  if (ticket.status === 'RESOLVED') return { label: 'Offline', dot: 'bg-muted-foreground' };
  if (ticket.status === 'WAITING') return { label: 'Away', dot: 'bg-warning' };
  const minutes = differenceInMinutes(now, parseISO(ticket.updatedAt));
  if (minutes <= 15) return { label: 'Online', dot: 'bg-success' };
  if (minutes <= 120) return { label: 'Idle', dot: 'bg-warning' };
  return { label: 'Offline', dot: 'bg-muted-foreground' };
}
