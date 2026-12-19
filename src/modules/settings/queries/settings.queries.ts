import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { settingsService } from '../services/settings.service';

export const settingsKeys = {
  all: ['settings'] as const,
  time: () => [...settingsKeys.all, 'time'] as const,
  payroll: () => [...settingsKeys.all, 'payroll'] as const,
  system: () => [...settingsKeys.all, 'system'] as const,
};

export const settingsQueries = {
  time: () =>
    queryOptions({
      queryKey: settingsKeys.time(),
      queryFn: settingsService.time,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  payroll: () =>
    queryOptions({
      queryKey: settingsKeys.payroll(),
      queryFn: settingsService.payroll,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
  system: () =>
    queryOptions({
      queryKey: settingsKeys.system(),
      queryFn: settingsService.system,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
