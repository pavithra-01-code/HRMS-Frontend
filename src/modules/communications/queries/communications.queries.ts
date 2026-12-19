import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { communicationsService } from '../services/communications.service';

export const communicationsKeys = {
  all: ['communications'] as const,
  overview: () => [...communicationsKeys.all, 'overview'] as const,
};

export const communicationsQueries = {
  overview: () =>
    queryOptions({
      queryKey: communicationsKeys.overview(),
      queryFn: communicationsService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
