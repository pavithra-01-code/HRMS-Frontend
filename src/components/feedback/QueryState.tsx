import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { normalizeApiError } from '@/services/api/apiErrorHandler';

import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LoadingState } from './LoadingState';
import { NoPermissionState } from './NoPermissionState';
import { NotFoundState } from './NotFoundState';

interface QueryStateProps<TData> {
  query: Pick<UseQueryResult<TData>, 'data' | 'error' | 'isPending' | 'isError' | 'refetch'>;
  children: (data: TData) => ReactNode;
  isEmpty?: (data: TData) => boolean;
  loading?: ReactNode;
  empty?: ReactNode;
}

/** One switch over loading / error (incl. forbidden & not found) / empty / success. */
export function QueryState<TData>({
  query,
  children,
  isEmpty,
  loading = <LoadingState />,
  empty = <EmptyState />,
}: QueryStateProps<TData>) {
  if (query.isPending) return <>{loading}</>;

  if (query.isError) {
    const error = normalizeApiError(query.error);
    if (error.kind === 'forbidden') return <NoPermissionState />;
    if (error.kind === 'not-found') return <NotFoundState title="Not found" />;
    return <ErrorState error={error} onRetry={() => void query.refetch()} />;
  }

  const data = query.data as TData;
  if (isEmpty?.(data)) return <>{empty}</>;
  return <>{children(data)}</>;
}
