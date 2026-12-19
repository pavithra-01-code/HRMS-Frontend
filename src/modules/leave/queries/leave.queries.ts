import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { leaveService } from '../services/leave.service';

export const leaveKeys = {
  all: ['leave'] as const,
  balances: () => [...leaveKeys.all, 'balances'] as const,
};

export const leaveQueries = {
  balances: () =>
    queryOptions({
      queryKey: leaveKeys.balances(),
      queryFn: leaveService.balances,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
