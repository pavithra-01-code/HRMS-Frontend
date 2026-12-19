import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { offboardingService } from '../services/offboarding.service';

export const offboardingKeys = {
  all: ['offboarding'] as const,
  exits: () => [...offboardingKeys.all, 'exits'] as const,
};

export const offboardingQueries = {
  exits: () =>
    queryOptions({
      queryKey: offboardingKeys.exits(),
      queryFn: offboardingService.exits,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
