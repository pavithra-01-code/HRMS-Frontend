import { addHours, parseISO } from 'date-fns';

import {
  HELPDESK_ENDPOINTS,
  TICKET_PRIORITY_META,
} from '@/modules/helpdesk/constants/helpdesk.constants';
import type {
  ReplyPayload,
  Ticket,
  UpdateTicketPayload,
} from '@/modules/helpdesk/types/helpdesk.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { HELPDESK_AGENTS, createTickets } from '../data/helpdesk';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

let tickets: Ticket[] = createTickets();

const requireAgent = (request: MockRequest) =>
  requirePermission(request, PERMISSIONS.HELPDESK.RESOLVE);

function findTicket(id: string | undefined): Ticket {
  const ticket = tickets.find((item) => item.id === id);
  if (!ticket) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Ticket not found' });
  return ticket;
}

function save(ticket: Ticket): Ticket {
  tickets = tickets.map((item) => (item.id === ticket.id ? ticket : item));
  return ticket;
}

export const helpdeskHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: HELPDESK_ENDPOINTS.tickets,
    handler: (request) => {
      requireAgent(request);
      return { data: { tickets, agents: HELPDESK_AGENTS } };
    },
  },
  {
    method: 'POST',
    path: HELPDESK_ENDPOINTS.messages(':ticketId'),
    handler: (request) => {
      const user = requireAgent(request);
      const ticket = findTicket(request.params.ticketId);
      if (ticket.status === 'RESOLVED') {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Reopen the ticket before replying',
        });
      }
      const { body, internal } = request.body as ReplyPayload;
      const now = new Date().toISOString();
      return {
        status: 201,
        data: save({
          ...ticket,
          // A public reply picks the ticket up; a note leaves it as it was.
          status: !internal && ticket.status === 'OPEN' ? 'IN_PROGRESS' : ticket.status,
          assignee: ticket.assignee ?? (internal ? undefined : user.fullName),
          updatedAt: now,
          messages: [
            ...ticket.messages,
            {
              id: `msg-${Date.now()}`,
              author: user.fullName,
              avatarUrl: user.avatarUrl,
              fromRequester: false,
              internal,
              body: body.trim(),
              at: now,
            },
          ],
        }),
      };
    },
  },
  {
    method: 'PATCH',
    path: HELPDESK_ENDPOINTS.ticket(':ticketId'),
    handler: (request) => {
      requireAgent(request);
      const ticket = findTicket(request.params.ticketId);
      const payload = request.body as UpdateTicketPayload;
      const now = new Date();
      let updated: Ticket = { ...ticket, updatedAt: now.toISOString() };

      if (payload.assignee !== undefined) {
        if (payload.assignee !== null && !HELPDESK_AGENTS.includes(payload.assignee)) {
          throw new MockHttpError(422, {
            code: 'VALIDATION',
            message: 'Not a member of the HR desk',
          });
        }
        updated.assignee = payload.assignee ?? undefined;
      }
      if (payload.priority) {
        updated = {
          ...updated,
          priority: payload.priority,
          slaDueAt: addHours(
            parseISO(ticket.createdAt),
            TICKET_PRIORITY_META[payload.priority].slaHours,
          ).toISOString(),
        };
      }
      if (payload.status && payload.status !== ticket.status) {
        const reopening = ticket.status === 'RESOLVED';
        updated = {
          ...updated,
          status: payload.status,
          resolvedAt: payload.status === 'RESOLVED' ? now.toISOString() : undefined,
          // A reopened ticket gets a fresh clock.
          ...(reopening && {
            slaDueAt: addHours(now, TICKET_PRIORITY_META[ticket.priority].slaHours).toISOString(),
          }),
        };
      }
      return { data: save(updated) };
    },
  },
];
