import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { holidayKeys, holidayQueries } from '../queries/holidays.queries';
import { holidaysService } from '../services/holidays.service';
import type { Holiday, HolidayCalendar, HolidayPayload } from '../types/holidays.types';

export function useHolidayCalendars(year: number) {
  return useQuery(holidayQueries.calendars(year));
}

export function useAddHoliday() {
  const queryClient = useQueryClient();
  return useApiMutation<HolidayCalendar, { calendarId: string } & HolidayPayload>({
    mutationFn: ({ calendarId, ...payload }) => holidaysService.add(calendarId, payload),
    successMessage: (calendar, { name }) => `${name} added to the ${calendar.name} calendar`,
    errorTitle: 'Could not add the holiday',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: holidayKeys.all }),
  });
}

export function useRemoveHoliday() {
  const queryClient = useQueryClient();
  return useApiMutation<HolidayCalendar, { calendar: HolidayCalendar; holiday: Holiday }>({
    mutationFn: ({ calendar, holiday }) => holidaysService.remove(calendar.id, holiday.id),
    successMessage: (_, { holiday }) => `${holiday.name} removed`,
    errorTitle: 'Could not remove the holiday',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: holidayKeys.all }),
  });
}

export function usePublishCalendar() {
  const queryClient = useQueryClient();
  return useApiMutation<HolidayCalendar, HolidayCalendar>({
    mutationFn: (calendar) => holidaysService.publish(calendar.id),
    successMessage: (calendar) =>
      `${calendar.name} ${calendar.year} published to ${calendar.employees} employees`,
    errorTitle: 'Could not publish the calendar',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: holidayKeys.all }),
  });
}
