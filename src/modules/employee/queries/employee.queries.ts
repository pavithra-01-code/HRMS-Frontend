import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';
import type { ID } from '@/types/common/common.types';

import { employeeService } from '../services/employee.service';
import type { EmployeeListParams, EmployeeStatsParams } from '../types/employee.types';

/** The root ("employee") matches the resource name used by `entity.changed` socket events. */
export const employeeKeys = {
  all: ['employee'] as const,
  lists: () => [...employeeKeys.all, 'list'] as const,
  list: (params: EmployeeListParams) => [...employeeKeys.lists(), params] as const,
  details: () => [...employeeKeys.all, 'detail'] as const,
  detail: (id: ID) => [...employeeKeys.details(), id] as const,
  stats: (params: EmployeeStatsParams = {}) => [...employeeKeys.all, 'stats', params] as const,
  departments: () => [...employeeKeys.all, 'departments'] as const,
};

const { staleTime } = APP_CONFIG.query;

export const employeeQueries = {
  list: (params: EmployeeListParams) =>
    queryOptions({
      queryKey: employeeKeys.list(params),
      queryFn: () => employeeService.list(params),
      placeholderData: keepPreviousData,
      staleTime: staleTime.list,
    }),

  detail: (id: ID) =>
    queryOptions({
      queryKey: employeeKeys.detail(id),
      queryFn: () => employeeService.getById(id),
      staleTime: staleTime.detail,
    }),

  stats: (params: EmployeeStatsParams = {}) =>
    queryOptions({
      queryKey: employeeKeys.stats(params),
      queryFn: () => employeeService.stats(params),
      placeholderData: keepPreviousData,
      staleTime: staleTime.dashboard,
    }),

  departments: () =>
    queryOptions({
      queryKey: employeeKeys.departments(),
      queryFn: employeeService.departments,
      staleTime: staleTime.reference,
    }),
};
