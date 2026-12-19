import { queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { lifecycleService } from '../services/lifecycle.service';

import { employeeKeys } from './employee.queries';

export const lifecycleKeys = {
  imports: () => [...employeeKeys.all, 'imports'] as const,
  probation: () => [...employeeKeys.all, 'probation'] as const,
  movements: () => [...employeeKeys.all, 'movements'] as const,
};

const { staleTime } = APP_CONFIG.query;

export const lifecycleQueries = {
  imports: () =>
    queryOptions({
      queryKey: lifecycleKeys.imports(),
      queryFn: lifecycleService.imports,
      staleTime: staleTime.list,
    }),

  probation: () =>
    queryOptions({
      queryKey: lifecycleKeys.probation(),
      queryFn: lifecycleService.probation,
      staleTime: staleTime.list,
    }),

  movements: () =>
    queryOptions({
      queryKey: lifecycleKeys.movements(),
      queryFn: lifecycleService.movements,
      staleTime: staleTime.list,
    }),
};
