export type SortDirection = 'asc' | 'desc';

export interface ListParams {
  page: number;
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortDir?: SortDirection;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Error body contract returned by the backend for non-2xx responses. */
export interface ApiErrorBody {
  code?: string;
  message?: string;
  fieldErrors?: Record<string, string | string[]>;
  requestId?: string;
}

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'validation'
  | 'conflict'
  | 'server'
  | 'unknown';
