import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { documentsService } from '../services/documents.service';

export const documentKeys = {
  all: ['document'] as const,
  library: () => [...documentKeys.all, 'library'] as const,
  envelopes: () => [...documentKeys.all, 'envelopes'] as const,
};

export const documentQueries = {
  library: () =>
    queryOptions({
      queryKey: documentKeys.library(),
      queryFn: documentsService.library,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  envelopes: () =>
    queryOptions({
      queryKey: documentKeys.envelopes(),
      queryFn: documentsService.envelopes,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
