import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { dashboardService } from '../services/dashboard.service';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  organisation: () => [...dashboardKeys.all, 'organisation'] as const,
  myDay: () => [...dashboardKeys.all, 'my-day'] as const,
};

const { staleTime } = APP_CONFIG.query;

export const dashboardQueries = {
  organisation: () =>
    queryOptions({
      queryKey: dashboardKeys.organisation(),
      queryFn: dashboardService.organisation,
      staleTime: staleTime.dashboard,
    }),

  myDay: () =>
    queryOptions({
      queryKey: dashboardKeys.myDay(),
      queryFn: dashboardService.myDay,
      staleTime: staleTime.dashboard,
    }),
};
