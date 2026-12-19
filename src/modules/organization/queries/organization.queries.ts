import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { organizationService } from '../services/organization.service';

export const organizationKeys = {
  all: ['organization'] as const,
  chart: () => [...organizationKeys.all, 'chart'] as const,
  positions: () => [...organizationKeys.all, 'positions'] as const,
  entities: () => [...organizationKeys.all, 'entities'] as const,
  settings: () => [...organizationKeys.all, 'settings'] as const,
};

export const organizationQueries = {
  chart: () =>
    queryOptions({
      queryKey: organizationKeys.chart(),
      queryFn: organizationService.chart,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  positions: () =>
    queryOptions({
      queryKey: organizationKeys.positions(),
      queryFn: organizationService.positions,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  entities: () =>
    queryOptions({
      queryKey: organizationKeys.entities(),
      queryFn: organizationService.entities,
      staleTime: APP_CONFIG.query.staleTime.reference,
    }),
  settings: () =>
    queryOptions({
      queryKey: organizationKeys.settings(),
      queryFn: organizationService.settings,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
