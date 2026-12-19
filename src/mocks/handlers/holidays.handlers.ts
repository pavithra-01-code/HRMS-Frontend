import { HOLIDAY_ENDPOINTS } from '@/modules/holidays/constants/holidays.constants';
import type { HolidayCalendar, HolidayPayload } from '@/modules/holidays/types/holidays.types';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import { createHolidayCalendars } from '../data/holidays';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const currentYear = new Date().getFullYear();
const YEARS = [currentYear, currentYear + 1];

let calendars: HolidayCalendar[] = YEARS.flatMap((year) => createHolidayCalendars(year));

const requireManager = (request: MockRequest) =>
  requirePermission(request, PERMISSIONS.HOLIDAY.MANAGE);

function findCalendar(id: string | undefined): HolidayCalendar {
  const calendar = calendars.find((item) => item.id === id);
  if (!calendar) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Calendar not found' });
  return calendar;
}

function save(calendar: HolidayCalendar): HolidayCalendar {
  calendars = calendars.map((item) => (item.id === calendar.id ? calendar : item));
  return calendar;
}

function invalid(field: keyof HolidayPayload, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

export const holidaysHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: HOLIDAY_ENDPOINTS.calendars,
    handler: (request) => {
      requireManager(request);
      const year = Number(request.query.year ?? currentYear);
      if (!YEARS.includes(year)) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: `No calendars for ${year}` });
      }
      return {
        data: { year, years: YEARS, calendars: calendars.filter((item) => item.year === year) },
      };
    },
  },
  {
    method: 'POST',
    path: HOLIDAY_ENDPOINTS.holidays(':calendarId'),
    handler: (request) => {
      requireManager(request);
      const calendar = findCalendar(request.params.calendarId);
      const payload = request.body as HolidayPayload;
      if (!payload.date.startsWith(`${calendar.year}-`)) {
        invalid('date', `Pick a date in ${calendar.year}`);
      }
      if (payload.date < toISODate(new Date())) invalid('date', 'The date has already passed');
      const clash = calendar.holidays.find((holiday) => holiday.date === payload.date);
      if (clash) invalid('date', `${clash.name} is already on this day`);
      return {
        status: 201,
        data: save({
          ...calendar,
          holidays: [
            ...calendar.holidays,
            { id: `hol-${Date.now()}`, name: payload.name, date: payload.date, type: payload.type },
          ],
        }),
      };
    },
  },
  {
    method: 'DELETE',
    path: HOLIDAY_ENDPOINTS.holiday(':calendarId', ':holidayId'),
    handler: (request) => {
      requireManager(request);
      const calendar = findCalendar(request.params.calendarId);
      const holiday = calendar.holidays.find((item) => item.id === request.params.holidayId);
      if (!holiday)
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Holiday not found' });
      if (holiday.date < toISODate(new Date())) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Past holidays cannot be removed',
        });
      }
      return {
        data: save({
          ...calendar,
          holidays: calendar.holidays.filter((item) => item.id !== holiday.id),
        }),
      };
    },
  },
  {
    method: 'POST',
    path: HOLIDAY_ENDPOINTS.publish(':calendarId'),
    handler: (request) => {
      requireManager(request);
      const calendar = findCalendar(request.params.calendarId);
      if (calendar.published) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'The calendar is already published',
        });
      }
      return {
        data: save({ ...calendar, published: true, publishedAt: new Date().toISOString() }),
      };
    },
  },
];
