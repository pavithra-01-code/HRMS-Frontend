import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { aiPoliciesService } from '../services/aiPolicies.service';

export const aiPoliciesKeys = {
  all: ['ai-policies'] as const,
  overview: () => [...aiPoliciesKeys.all, 'overview'] as const,
};

export const aiPoliciesQueries = {
  overview: () =>
    queryOptions({
      queryKey: aiPoliciesKeys.overview(),
      queryFn: aiPoliciesService.overview,
      staleTime: APP_CONFIG.query.staleTime.dashboard,
    }),
};
