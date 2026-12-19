import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { auditService } from '../services/audit.service';
import type { AuditListParams, AuditSummaryParams } from '../types/audit.types';

export const auditKeys = {
  all: ['audit'] as const,
  events: (params: AuditListParams) => [...auditKeys.all, 'events', params] as const,
  summary: (params: AuditSummaryParams) => [...auditKeys.all, 'summary', params] as const,
  actors: () => [...auditKeys.all, 'actors'] as const,
};

const { staleTime } = APP_CONFIG.query;

export const auditQueries = {
  events: (params: AuditListParams) =>
    queryOptions({
      queryKey: auditKeys.events(params),
      queryFn: () => auditService.events(params),
      placeholderData: keepPreviousData,
      staleTime: staleTime.list,
    }),

  summary: (params: AuditSummaryParams) =>
    queryOptions({
      queryKey: auditKeys.summary(params),
      queryFn: () => auditService.summary(params),
      placeholderData: keepPreviousData,
      staleTime: staleTime.dashboard,
    }),

  actors: () =>
    queryOptions({
      queryKey: auditKeys.actors(),
      queryFn: auditService.actors,
      staleTime: staleTime.reference,
    }),
};
