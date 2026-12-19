import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { privacyService } from '../services/privacy.service';

export const privacyKeys = {
  all: ['privacy'] as const,
  overview: () => [...privacyKeys.all, 'overview'] as const,
};

export const privacyQueries = {
  overview: () =>
    queryOptions({
      queryKey: privacyKeys.overview(),
      queryFn: privacyService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
