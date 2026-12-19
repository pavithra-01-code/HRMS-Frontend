import type {
  OnChangeFn,
  PaginationState,
  SortingState,
  Updater,
  VisibilityState,
} from '@tanstack/react-table';
import { useCallback, useMemo } from 'react';

import type { ListParamsController } from '@/hooks/api/useListParams';
import { useClientConfig } from '@/stores/client/client.store';
import { useUiStore } from '@/stores/ui/ui.store';

function resolve<T>(updater: Updater<T>, current: T): T {
  return typeof updater === 'function' ? (updater as (old: T) => T)(current) : updater;
}

export interface ServerTableState {
  pageCount: number;
  pagination: PaginationState;
  onPaginationChange: OnChangeFn<PaginationState>;
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  columnVisibility: VisibilityState;
  onColumnVisibilityChange: OnChangeFn<VisibilityState>;
}

/**
 * Connects a server-driven DataTable to URL list params, the client's default hidden columns
 * (`tables.<tableKey>`) and the user's persisted column preferences.
 */
export function useDataTable(
  tableKey: string,
  list: Pick<ListParamsController, 'params' | 'setPage' | 'setPageSize' | 'setSort'>,
  totalPages: number,
): ServerTableState {
  const { params, setPage, setPageSize, setSort } = list;
  const clientTable = useClientConfig().tables[tableKey];
  const storedVisibility = useUiStore((state) => state.columnVisibility[tableKey]);
  const setColumnVisibility = useUiStore((state) => state.setColumnVisibility);

  const pagination = useMemo<PaginationState>(
    () => ({ pageIndex: params.page - 1, pageSize: params.pageSize }),
    [params.page, params.pageSize],
  );

  const sorting = useMemo<SortingState>(
    () => (params.sortBy ? [{ id: params.sortBy, desc: params.sortDir === 'desc' }] : []),
    [params.sortBy, params.sortDir],
  );

  const columnVisibility = useMemo<VisibilityState>(
    () =>
      storedVisibility ??
      Object.fromEntries((clientTable?.hiddenColumns ?? []).map((column) => [column, false])),
    [storedVisibility, clientTable],
  );

  const onPaginationChange = useCallback<OnChangeFn<PaginationState>>(
    (updater) => {
      const next = resolve(updater, pagination);
      if (next.pageSize !== pagination.pageSize) setPageSize(next.pageSize);
      else setPage(next.pageIndex + 1);
    },
    [pagination, setPage, setPageSize],
  );

  const onSortingChange = useCallback<OnChangeFn<SortingState>>(
    (updater) => {
      const [first] = resolve(updater, sorting);
      setSort(first?.id, first ? (first.desc ? 'desc' : 'asc') : undefined);
    },
    [sorting, setSort],
  );

  const onColumnVisibilityChange = useCallback<OnChangeFn<VisibilityState>>(
    (updater) => setColumnVisibility(tableKey, resolve(updater, columnVisibility)),
    [columnVisibility, setColumnVisibility, tableKey],
  );

  return {
    pageCount: Math.max(totalPages, 1),
    pagination,
    onPaginationChange,
    sorting,
    onSortingChange,
    columnVisibility,
    onColumnVisibilityChange,
  };
}
