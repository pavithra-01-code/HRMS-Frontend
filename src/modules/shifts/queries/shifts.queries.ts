import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { shiftsService } from '../services/shifts.service';

export const shiftKeys = {
  all: ['shifts'] as const,
  roster: (weekStart: string) => [...shiftKeys.all, 'roster', weekStart] as const,
};

export const shiftQueries = {
  roster: (weekStart: string) =>
    queryOptions({
      queryKey: shiftKeys.roster(weekStart),
      queryFn: () => shiftsService.roster(weekStart),
      staleTime: APP_CONFIG.query.staleTime.list,
      placeholderData: keepPreviousData,
    }),
};
