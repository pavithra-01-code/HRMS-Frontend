import { QueryCache, QueryClient } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';
import { isRequestCancelled, normalizeApiError } from '@/services/api/apiErrorHandler';
import { notify } from '@/services/notification/toast.service';
import type { ApiErrorKind } from '@/types/api/api.types';

/** Retrying cannot change the outcome of these. */
const NON_RETRYABLE = new Set<ApiErrorKind>([
  'unauthorized',
  'forbidden',
  'not-found',
  'validation',
  'conflict',
]);

export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      // Initial-load failures are rendered by the page (QueryState / ErrorState). Only failed
      // background refetches of data already on screen need a toast.
      onError: (error, query) => {
        if (isRequestCancelled(error)) return;
        if (query.state.data !== undefined) notify.error(error, 'Could not refresh data');
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: APP_CONFIG.query.staleTime.list,
        retry: (failureCount, error) =>
          !isRequestCancelled(error) &&
          !NON_RETRYABLE.has(normalizeApiError(error).kind) &&
          failureCount < APP_CONFIG.query.retries,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
