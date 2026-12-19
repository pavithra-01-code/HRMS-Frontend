import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { payrollService } from '../services/payroll.service';

export const payrollKeys = {
  all: ['payroll'] as const,
  overview: () => [...payrollKeys.all, 'overview'] as const,
};

export const payrollQueries = {
  overview: () =>
    queryOptions({
      queryKey: payrollKeys.overview(),
      queryFn: payrollService.overview,
      staleTime: APP_CONFIG.query.staleTime.list,
    }),
};
