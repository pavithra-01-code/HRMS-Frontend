import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { engagementService } from '../services/engagement.service';

export const engagementKeys = {
  all: ['engagement'] as const,
  overview: () => [...engagementKeys.all, 'overview'] as const,
};

export const engagementQueries = {
  overview: () =>
    queryOptions({
      queryKey: engagementKeys.overview(),
      queryFn: engagementService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
