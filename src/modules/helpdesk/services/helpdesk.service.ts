import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { HELPDESK_ENDPOINTS } from '../constants/helpdesk.constants';
import type {
  HelpdeskQueue,
  ReplyPayload,
  Ticket,
  UpdateTicketPayload,
} from '../types/helpdesk.types';

export const helpdeskService = {
  queue: () => apiClient.get<HelpdeskQueue>(HELPDESK_ENDPOINTS.tickets).then((r) => r.data),

  reply: (ticketId: ID, payload: ReplyPayload) =>
    apiClient.post<Ticket>(HELPDESK_ENDPOINTS.messages(ticketId), payload).then((r) => r.data),

  update: (ticketId: ID, payload: UpdateTicketPayload) =>
    apiClient.patch<Ticket>(HELPDESK_ENDPOINTS.ticket(ticketId), payload).then((r) => r.data),
};
