import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { attendanceService } from '../services/attendance.service';

export const attendanceKeys = {
  all: ['attendance'] as const,
  console: (date: string) => [...attendanceKeys.all, 'console', date] as const,
};

export const attendanceQueries = {
  console: (date: string) =>
    queryOptions({
      queryKey: attendanceKeys.console(date),
      queryFn: () => attendanceService.console(date),
      staleTime: APP_CONFIG.query.staleTime.list,
      placeholderData: keepPreviousData,
    }),
};
