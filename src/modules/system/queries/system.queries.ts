import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { JOB_POLL_MS } from '../constants/system.constants';
import { systemService } from '../services/system.service';

export const systemKeys = {
  all: ['system'] as const,
  health: () => [...systemKeys.all, 'health'] as const,
};

export const systemQueries = {
  health: () =>
    queryOptions({
      queryKey: systemKeys.health(),
      queryFn: systemService.health,
      staleTime: APP_CONFIG.query.staleTime.list,
      refetchInterval: (query) =>
        query.state.data?.jobs.some((job) => job.status === 'RUNNING') ? JOB_POLL_MS : false,
    }),
};
