import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { SYNC_POLL_MS } from '../constants/integrations.constants';
import { integrationsService } from '../services/integrations.service';

export const integrationsKeys = {
  all: ['integrations'] as const,
  overview: () => [...integrationsKeys.all, 'overview'] as const,
};

export const integrationsQueries = {
  overview: () =>
    queryOptions({
      queryKey: integrationsKeys.overview(),
      queryFn: integrationsService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
      refetchInterval: (query) =>
        query.state.data?.connectors.some((connector) => connector.status === 'SYNCING')
          ? SYNC_POLL_MS
          : false,
    }),
};
