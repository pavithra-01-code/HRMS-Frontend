import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { learningService } from '../services/learning.service';

export const learningKeys = {
  all: ['learning'] as const,
  overview: () => [...learningKeys.all, 'overview'] as const,
};

export const learningQueries = {
  overview: () =>
    queryOptions({
      queryKey: learningKeys.overview(),
      queryFn: learningService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
