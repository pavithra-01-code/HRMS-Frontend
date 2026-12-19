import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { performanceService } from '../services/performance.service';

export const performanceKeys = {
  all: ['performance'] as const,
  cycles: () => [...performanceKeys.all, 'cycles'] as const,
};

export const performanceQueries = {
  cycles: () =>
    queryOptions({
      queryKey: performanceKeys.cycles(),
      queryFn: performanceService.cycles,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
