import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { helpdeskService } from '../services/helpdesk.service';

export const helpdeskKeys = {
  all: ['helpdesk'] as const,
  queue: () => [...helpdeskKeys.all, 'queue'] as const,
};

export const helpdeskQueries = {
  queue: () =>
    queryOptions({
      queryKey: helpdeskKeys.queue(),
      queryFn: helpdeskService.queue,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
