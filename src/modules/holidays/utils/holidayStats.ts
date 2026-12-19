import { differenceInCalendarDays, isWeekend } from 'date-fns';

import {
  HOLIDAY_TYPES,
  type HolidaySort,
  type HolidayType,
} from '../constants/holidays.constants';
import type { Holiday } from '../types/holidays.types';

export const holidayDate = (holiday: Holiday) => new Date(`${holiday.date}T00:00:00`);

export const sortByDate = (holidays: readonly Holiday[]) =>
  [...holidays].sort((a, b) => a.date.localeCompare(b.date));

/** Upcoming dates, then today, then holidays that have already passed. */
export function displayOrder(holidays: readonly Holiday[], today: string): Holiday[] {
  const upcoming = holidays
    .filter((holiday) => holiday.date > today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const current = holidays.filter((holiday) => holiday.date === today);
  const past = holidays
    .filter((holiday) => holiday.date < today)
    .sort((a, b) => b.date.localeCompare(a.date));
  return [...upcoming, ...current, ...past];
}

/**
 * Today's and later holidays nearest first, and past ones most recent first. Name and type
 * sorts keep that date order within ties.
 */
export function splitByToday(
  holidays: readonly Holiday[],
  today: string,
  sort: HolidaySort = 'DATE',
): { upcoming: Holiday[]; past: Holiday[] } {
  const thenBy = (list: Holiday[]) => {
    if (sort === 'NAME') return list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'TYPE') {
      return list.sort((a, b) => HOLIDAY_TYPES.indexOf(a.type) - HOLIDAY_TYPES.indexOf(b.type));
    }
    return list;
  };
  return {
    upcoming: thenBy(
      holidays.filter((holiday) => holiday.date >= today).sort((a, b) => a.date.localeCompare(b.date)),
    ),
    past: thenBy(
      holidays.filter((holiday) => holiday.date < today).sort((a, b) => b.date.localeCompare(a.date)),
    ),
  };
}

export interface HolidayStats {
  byType: Record<HolidayType, number>;
  /** Public and company holidays that fall on a weekday, i.e. real days off. */
  weekdaysOff: number;
  upcoming: Holiday[];
  next?: { holiday: Holiday; inDays: number };
}

export function holidayStats(holidays: readonly Holiday[], today: Date): HolidayStats {
  const byType: Record<HolidayType, number> = { PUBLIC: 0, RESTRICTED: 0, COMPANY: 0 };
  for (const holiday of holidays) byType[holiday.type] += 1;
  const upcoming = sortByDate(holidays).filter(
    (holiday) => differenceInCalendarDays(holidayDate(holiday), today) >= 0,
  );
  const first = upcoming[0];
  return {
    byType,
    weekdaysOff: holidays.filter(
      (holiday) => holiday.type !== 'RESTRICTED' && !isWeekend(holidayDate(holiday)),
    ).length,
    upcoming,
    next: first && {
      holiday: first,
      inDays: differenceInCalendarDays(holidayDate(first), today),
    },
  };
}

export function inDaysLabel(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}
