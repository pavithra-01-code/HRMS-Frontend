const SECOND = 1000;
const MINUTE = 60 * SECOND;

export const APP_CONFIG = {
  pagination: {
    defaultPageSize: 20,
    pageSizeOptions: [10, 20, 50, 100],
  },
  query: {
    staleTime: {
      reference: 30 * MINUTE,
      list: 30 * SECOND,
      detail: 60 * SECOND,
      dashboard: 60 * SECOND,
    },
    retries: 2,
  },
  search: {
    debounceMs: 300,
  },
  upload: {
    maxFileSizeBytes: 10 * 1024 * 1024,
  },
} as const;
