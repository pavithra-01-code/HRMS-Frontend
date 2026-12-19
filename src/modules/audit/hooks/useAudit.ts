import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { auditKeys, auditQueries } from '../queries/audit.queries';
import { auditService } from '../services/audit.service';
import type {
  AuditEvent,
  AuditExportResult,
  AuditListParams,
  AuditSummaryParams,
  ReviewPayload,
} from '../types/audit.types';

export function useAuditEvents(params: AuditListParams) {
  return useQuery(auditQueries.events(params));
}

export function useAuditSummary(params: AuditSummaryParams) {
  return useQuery(auditQueries.summary(params));
}

export function useAuditActors() {
  return useQuery(auditQueries.actors());
}

function useInvalidateAudit() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: auditKeys.all });
}

/** The export itself is recorded in the trail, so the lists refresh afterwards. */
export function useExportAudit() {
  const invalidate = useInvalidateAudit();
  return useApiMutation<AuditExportResult, AuditSummaryParams>({
    mutationFn: auditService.exportEvents,
    successMessage: ({ items, truncated }) =>
      truncated
        ? `Exported the first ${items.length} events; narrow the filters for the rest`
        : `Exported ${items.length} ${items.length === 1 ? 'event' : 'events'}`,
    errorTitle: 'Could not export the audit trail',
    onSuccess: invalidate,
  });
}

export function useReviewAuditEvent() {
  const invalidate = useInvalidateAudit();
  return useApiMutation<AuditEvent, ReviewPayload & { event: AuditEvent }>({
    mutationFn: ({ event, ...payload }) => auditService.review(event.id, payload),
    successMessage: (event) => `Marked “${event.summary}” as reviewed`,
    errorTitle: 'Could not record the review',
    onSuccess: invalidate,
  });
}
