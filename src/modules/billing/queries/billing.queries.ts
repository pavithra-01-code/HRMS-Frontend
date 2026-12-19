import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { billingService } from '../services/billing.service';

export const billingKeys = {
  all: ['billing'] as const,
  overview: () => [...billingKeys.all, 'overview'] as const,
};

export const billingQueries = {
  overview: () =>
    queryOptions({
      queryKey: billingKeys.overview(),
      queryFn: billingService.overview,
      staleTime: APP_CONFIG.query.staleTime.detail,
    }),
};
