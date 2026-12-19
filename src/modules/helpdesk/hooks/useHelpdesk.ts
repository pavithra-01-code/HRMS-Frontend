import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { TICKET_PRIORITY_META, TICKET_STATUS_META } from '../constants/helpdesk.constants';
import { helpdeskKeys, helpdeskQueries } from '../queries/helpdesk.queries';
import { helpdeskService } from '../services/helpdesk.service';
import type {
  HelpdeskQueue,
  ReplyPayload,
  Ticket,
  UpdateTicketPayload,
} from '../types/helpdesk.types';

export function useHelpdeskQueue() {
  return useQuery(helpdeskQueries.queue());
}

/** Swaps the saved ticket into the cached queue so the open conversation updates in place. */
function useStoreTicket() {
  const queryClient = useQueryClient();
  return (ticket: Ticket) =>
    queryClient.setQueryData<HelpdeskQueue>(
      helpdeskKeys.queue(),
      (queue) =>
        queue && {
          ...queue,
          tickets: queue.tickets.map((item) => (item.id === ticket.id ? ticket : item)),
        },
    );
}

export function useReplyToTicket() {
  const store = useStoreTicket();
  return useApiMutation<Ticket, { ticket: Ticket } & ReplyPayload>({
    mutationFn: ({ ticket, ...payload }) => helpdeskService.reply(ticket.id, payload),
    successMessage: (ticket, { internal }) =>
      internal ? `Note added to ${ticket.number}` : `Reply sent on ${ticket.number}`,
    errorTitle: 'Could not send the message',
    onSuccess: store,
  });
}

export function useUpdateTicket() {
  const store = useStoreTicket();
  return useApiMutation<Ticket, { ticket: Ticket } & UpdateTicketPayload>({
    mutationFn: ({ ticket, ...payload }) => helpdeskService.update(ticket.id, payload),
    successMessage: (ticket, payload) => {
      if (payload.status)
        return `${ticket.number} marked ${TICKET_STATUS_META[ticket.status].label.toLowerCase()}`;
      if (payload.priority)
        return `${ticket.number} set to ${TICKET_PRIORITY_META[ticket.priority].label.toLowerCase()} priority`;
      return ticket.assignee
        ? `${ticket.number} assigned to ${ticket.assignee}`
        : `${ticket.number} unassigned`;
    },
    errorTitle: 'Could not update the ticket',
    onSuccess: store,
  });
}
