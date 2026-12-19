import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';

import { holidaysService } from '../services/holidays.service';

export const holidayKeys = {
  all: ['holidays'] as const,
  calendars: (year: number) => [...holidayKeys.all, 'calendars', year] as const,
};

export const holidayQueries = {
  calendars: (year: number) =>
    queryOptions({
      queryKey: holidayKeys.calendars(year),
      queryFn: () => holidaysService.calendars(year),
      staleTime: APP_CONFIG.query.staleTime.list,
      placeholderData: keepPreviousData,
    }),
};
