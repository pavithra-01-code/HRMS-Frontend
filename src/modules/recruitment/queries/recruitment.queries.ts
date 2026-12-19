import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { recruitmentService } from '../services/recruitment.service';

export const recruitmentKeys = {
  all: ['recruitment'] as const,
  pipeline: () => [...recruitmentKeys.all, 'pipeline'] as const,
  offers: () => [...recruitmentKeys.all, 'offers'] as const,
};

export const recruitmentQueries = {
  pipeline: () =>
    queryOptions({
      queryKey: recruitmentKeys.pipeline(),
      queryFn: recruitmentService.pipeline,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  offers: () =>
    queryOptions({
      queryKey: recruitmentKeys.offers(),
      queryFn: recruitmentService.offers,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
