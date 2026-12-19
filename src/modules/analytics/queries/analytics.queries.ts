import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { analyticsService } from '../services/analytics.service';
import type { ExploreQuery } from '../types/analytics.types';

export const analyticsKeys = {
  all: ['analytics'] as const,
  studio: () => [...analyticsKeys.all, 'studio'] as const,
  explore: (query: ExploreQuery) => [...analyticsKeys.all, 'explore', query] as const,
  insights: () => [...analyticsKeys.all, 'insights'] as const,
  forecast: () => [...analyticsKeys.all, 'forecast'] as const,
};

export const analyticsQueries = {
  studio: () =>
    queryOptions({
      queryKey: analyticsKeys.studio(),
      queryFn: analyticsService.studio,
      staleTime: APP_CONFIG.query.staleTime.dashboard,
    }),
  explore: (query: ExploreQuery) =>
    queryOptions({
      queryKey: analyticsKeys.explore(query),
      queryFn: () => analyticsService.explore(query),
      staleTime: APP_CONFIG.query.staleTime.dashboard,
      placeholderData: keepPreviousData,
    }),
  insights: () =>
    queryOptions({
      queryKey: analyticsKeys.insights(),
      queryFn: analyticsService.insights,
      staleTime: APP_CONFIG.query.staleTime.dashboard,
    }),
  forecast: () =>
    queryOptions({
      queryKey: analyticsKeys.forecast(),
      queryFn: analyticsService.forecast,
      staleTime: APP_CONFIG.query.staleTime.dashboard,
    }),
};
