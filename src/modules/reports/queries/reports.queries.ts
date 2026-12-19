import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { reportsService } from '../services/reports.service';
import type { BuilderConfig } from '../types/reports.types';

export const reportsKeys = {
  all: ['reports'] as const,
  overview: () => [...reportsKeys.all, 'overview'] as const,
  builderSources: () => [...reportsKeys.all, 'builder', 'sources'] as const,
  preview: (config: BuilderConfig) => [...reportsKeys.all, 'builder', 'preview', config] as const,
  customReports: () => [...reportsKeys.all, 'custom'] as const,
};

export const reportsQueries = {
  overview: () =>
    queryOptions({
      queryKey: reportsKeys.overview(),
      queryFn: reportsService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  builderSources: () =>
    queryOptions({
      queryKey: reportsKeys.builderSources(),
      queryFn: reportsService.builderSources,
      staleTime: APP_CONFIG.query.staleTime.reference,
    }),
  preview: (config: BuilderConfig) =>
    queryOptions({
      queryKey: reportsKeys.preview(config),
      queryFn: () => reportsService.preview(config),
      staleTime: APP_CONFIG.query.staleTime.list,
      placeholderData: keepPreviousData,
    }),
  customReports: () =>
    queryOptions({
      queryKey: reportsKeys.customReports(),
      queryFn: reportsService.customReports,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
