import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import { APP_CONFIG } from '@/config/app.config';
import { URL_PARAMS } from '@/constants/app.constants';
import type { ListParams, SortDirection } from '@/types/api/api.types';

type ParamValue = string | number | undefined;

function toPositiveInt(raw: string | null): number | undefined {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : undefined;
}

interface UseListParamsOptions<TFilterKey extends string> {
  filterKeys?: readonly TFilterKey[];
  defaultPageSize?: number;
}

/**
 * List state (page, page size, search, sort, filters) stored in the URL so lists are shareable,
 * reload-safe and back-button friendly. Changing anything but the page resets to page 1.
 */
export function useListParams<TFilterKey extends string = never>({
  filterKeys = [],
  defaultPageSize = APP_CONFIG.pagination.defaultPageSize,
}: UseListParamsOptions<TFilterKey> = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const filterKeysKey = filterKeys.join(',');

  const filters = useMemo(
    () =>
      Object.fromEntries(
        filterKeysKey
          .split(',')
          .filter(Boolean)
          .map((key) => [key, searchParams.get(key) ?? undefined]),
      ) as Partial<Record<TFilterKey, string>>,
    [searchParams, filterKeysKey],
  );

  const params = useMemo<ListParams>(() => {
    const sortDir = searchParams.get(URL_PARAMS.sortDir);
    return {
      page: toPositiveInt(searchParams.get(URL_PARAMS.page)) ?? 1,
      pageSize: toPositiveInt(searchParams.get(URL_PARAMS.pageSize)) ?? defaultPageSize,
      search: searchParams.get(URL_PARAMS.search) ?? undefined,
      sortBy: searchParams.get(URL_PARAMS.sortBy) ?? undefined,
      sortDir: sortDir === 'asc' || sortDir === 'desc' ? sortDir : undefined,
    };
  }, [searchParams, defaultPageSize]);

  const update = useCallback(
    (changes: Record<string, ParamValue>, resetPage = true) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(changes)) {
            if (value === undefined || value === '') next.delete(key);
            else next.set(key, String(value));
          }
          if (resetPage) next.delete(URL_PARAMS.page);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const actions = useMemo(
    () => ({
      setPage: (page: number) => update({ [URL_PARAMS.page]: page > 1 ? page : undefined }, false),
      setPageSize: (pageSize: number) =>
        update({ [URL_PARAMS.pageSize]: pageSize === defaultPageSize ? undefined : pageSize }),
      setSearch: (search: string) => update({ [URL_PARAMS.search]: search.trim() || undefined }),
      setSort: (sortBy?: string, sortDir?: SortDirection) =>
        update({ [URL_PARAMS.sortBy]: sortBy, [URL_PARAMS.sortDir]: sortBy ? sortDir : undefined }),
      setFilter: (key: TFilterKey, value: string | undefined) => update({ [key]: value }),
      resetFilters: () =>
        update(
          Object.fromEntries(
            [URL_PARAMS.search, ...filterKeysKey.split(',').filter(Boolean)].map((key) => [
              key,
              undefined,
            ]),
          ),
        ),
    }),
    [update, defaultPageSize, filterKeysKey],
  );

  const activeFilterCount = Object.values(filters).filter(Boolean).length + (params.search ? 1 : 0);

  return { params, filters, activeFilterCount, ...actions };
}

export type ListParamsController = ReturnType<typeof useListParams>;
