import { apiClient } from '@/services/api/apiClient';
import type { Paginated } from '@/types/api/api.types';
import type { ID, Option } from '@/types/common/common.types';

import { AUDIT_ENDPOINTS } from '../constants/audit.constants';
import type {
  AuditEvent,
  AuditExportResult,
  AuditListParams,
  AuditSummary,
  AuditSummaryParams,
  ReviewPayload,
} from '../types/audit.types';

export const auditService = {
  events: (params: AuditListParams) =>
    apiClient.get<Paginated<AuditEvent>>(AUDIT_ENDPOINTS.events, { params }).then((r) => r.data),

  summary: (params: AuditSummaryParams) =>
    apiClient.get<AuditSummary>(AUDIT_ENDPOINTS.summary, { params }).then((r) => r.data),

  actors: () => apiClient.get<Option[]>(AUDIT_ENDPOINTS.actors).then((r) => r.data),

  exportEvents: (params: AuditSummaryParams) =>
    apiClient.post<AuditExportResult>(AUDIT_ENDPOINTS.exports, params).then((r) => r.data),

  review: (eventId: ID, payload: ReviewPayload) =>
    apiClient.post<AuditEvent>(AUDIT_ENDPOINTS.review(eventId), payload).then((r) => r.data),
};
