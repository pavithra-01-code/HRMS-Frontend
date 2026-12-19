import type { ID } from '@/types/common/common.types';

import type { HolidayType } from '../constants/holidays.constants';

export interface Holiday {
  id: ID;
  /** yyyy-MM-dd */
  date: string;
  name: string;
  type: HolidayType;
}

export interface HolidayCalendar {
  id: ID;
  name: string;
  region: string;
  /** ISO country code of the region, e.g. "IN". */
  country?: string;
  locations: string[];
  /** People whose work location follows this calendar. */
  employees: number;
  year: number;
  holidays: Holiday[];
  published: boolean;
  publishedAt?: string;
}

export interface HolidayOverview {
  year: number;
  /** Years HR can view or prepare. */
  years: number[];
  calendars: HolidayCalendar[];
}

export interface HolidayPayload {
  name: string;
  date: string;
  type: HolidayType;
}
