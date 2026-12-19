import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { HOLIDAY_ENDPOINTS } from '../constants/holidays.constants';
import type { HolidayCalendar, HolidayOverview, HolidayPayload } from '../types/holidays.types';

export const holidaysService = {
  calendars: (year: number) =>
    apiClient
      .get<HolidayOverview>(HOLIDAY_ENDPOINTS.calendars, { params: { year } })
      .then((r) => r.data),

  add: (calendarId: ID, payload: HolidayPayload) =>
    apiClient
      .post<HolidayCalendar>(HOLIDAY_ENDPOINTS.holidays(calendarId), payload)
      .then((r) => r.data),

  remove: (calendarId: ID, holidayId: ID) =>
    apiClient
      .delete<HolidayCalendar>(HOLIDAY_ENDPOINTS.holiday(calendarId, holidayId))
      .then((r) => r.data),

  publish: (calendarId: ID) =>
    apiClient.post<HolidayCalendar>(HOLIDAY_ENDPOINTS.publish(calendarId)).then((r) => r.data),
};
