import {
  addYears,
  differenceInCalendarDays,
  endOfDay,
  isWithinInterval,
  startOfDay,
  subDays,
} from 'date-fns';

/** Inclusive number of calendar days between two dates (a leave from Mon to Mon is 1 day). */
export function calendarDaysInclusive(from: Date, to: Date): number {
  return differenceInCalendarDays(to, from) + 1;
}

export function isDateInRange(date: Date, from: Date, to: Date): boolean {
  return isWithinInterval(date, { start: startOfDay(from), end: endOfDay(to) });
}

/**
 * Fiscal year containing `date`, given the month (1–12) the fiscal year starts in.
 * E.g. startMonth 4 → 1 Apr to 31 Mar.
 */
export function getFiscalYearRange(date: Date, startMonth: number): { start: Date; end: Date } {
  const monthIndex = startMonth - 1;
  const startYear = date.getMonth() >= monthIndex ? date.getFullYear() : date.getFullYear() - 1;
  const start = new Date(startYear, monthIndex, 1);
  return { start, end: endOfDay(subDays(addYears(start, 1), 1)) };
}
