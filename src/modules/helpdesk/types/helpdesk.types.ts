import type { EmployeeRef, ID } from '@/types/common/common.types';

import type { TicketCategory, TicketPriority, TicketStatus } from '../constants/helpdesk.constants';

export interface TicketMessage {
  id: ID;
  author: string;
  avatarUrl?: string;
  /** Written by the employee who raised the ticket, rather than the HR team. */
  fromRequester: boolean;
  /** Only visible to the HR team. */
  internal: boolean;
  body: string;
  at: string;
}

export interface Ticket {
  id: ID;
  number: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requester: EmployeeRef;
  requesterDetail: string;
  assignee?: string;
  createdAt: string;
  updatedAt: string;
  slaDueAt: string;
  resolvedAt?: string;
  messages: TicketMessage[];
}

export interface HelpdeskQueue {
  tickets: Ticket[];
  agents: string[];
}

export interface ReplyPayload {
  body: string;
  internal: boolean;
}

export interface UpdateTicketPayload {
  status?: TicketStatus;
  priority?: TicketPriority;
  /** Null to unassign. */
  assignee?: string | null;
}
