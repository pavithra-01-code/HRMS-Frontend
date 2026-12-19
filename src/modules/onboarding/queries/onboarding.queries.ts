import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { onboardingService } from '../services/onboarding.service';

export const onboardingKeys = {
  all: ['onboarding'] as const,
  overview: () => [...onboardingKeys.all, 'overview'] as const,
};

export const onboardingQueries = {
  overview: () =>
    queryOptions({
      queryKey: onboardingKeys.overview(),
      queryFn: onboardingService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
