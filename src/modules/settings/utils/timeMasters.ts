import { getDaysInMonth } from 'date-fns';

import type { WeeklyOffPattern } from '../constants/time.constants';
import type { LeaveType } from '../types/time.types';

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const DAYS_PER_WEEK = 7;
const SUNDAY = 0;
const SATURDAY = 6;
const TIME_PATTERN = /^([01][0-9]|2[0-3]):([0-5][0-9])$/;

export const isValidTime = (value: string) => TIME_PATTERN.test(value);

/** Minutes after midnight for "HH:mm". */
export function toMinutes(time: string): number {
  const match = TIME_PATTERN.exec(time);
  if (!match) return Number.NaN;
  return Number(match[1]) * MINUTES_PER_HOUR + Number(match[2]);
}

/** "HH:mm" for minutes after midnight, wrapping into the next day. */
export function fromMinutes(minutes: number): string {
  const wrapped = ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(wrapped / MINUTES_PER_HOUR);
  const rest = wrapped % MINUTES_PER_HOUR;
  return `${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

/** A shift ending at or before its start time finishes the next day. */
export const crossesMidnight = (start: string, end: string) => toMinutes(end) <= toMinutes(start);

/** Minutes from start to end, wrapping past midnight; 0 for invalid times. */
export function shiftSpanMinutes(start: string, end: string): number {
  const from = toMinutes(start);
  const to = toMinutes(end);
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return to > from ? to - from : to + MINUTES_PER_DAY - from;
}

/** Paid working minutes: the span less the break, never below zero. */
export function netShiftMinutes(start: string, end: string, breakMinutes: number): number {
  return Math.max(0, shiftSpanMinutes(start, end) - Math.max(0, breakMinutes));
}

/** "8h 30m", "9h", "45m". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

/** How a leave type's yearly entitlement reads in a table. */
export function leaveQuotaLabel(leave: Pick<LeaveType, 'annualQuota' | 'paid' | 'accrual'>) {
  if (leave.annualQuota === 0) return leave.paid ? 'Earned per event' : 'Unlimited';
  if (leave.annualQuota >= 4 * DAYS_PER_WEEK && leave.annualQuota % DAYS_PER_WEEK === 0) {
    return `${leave.annualQuota / DAYS_PER_WEEK} weeks`;
  }
  return `${leave.annualQuota} ${leave.annualQuota === 1 ? 'day' : 'days'}`;
}

/** True when `day` of `month` (0-based) is a weekly off under `pattern`. */
export function isWeeklyOff(pattern: WeeklyOffPattern, year: number, month: number, day: number) {
  const date = new Date(year, month, day);
  const weekday = date.getDay();
  if (pattern === 'ROTATIONAL') return false;
  if (weekday === SUNDAY) return true;
  if (weekday !== SATURDAY || pattern === 'SUNDAY') return false;
  if (pattern === 'SAT_SUN') return true;
  const nth = Math.ceil(day / DAYS_PER_WEEK);
  return nth === 2 || nth === 4;
}

/**
 * Working days in a month under a weekly-off pattern, before holidays. Rotational rosters give
 * everyone two offs a week, so they are approximated from the month length.
 */
export function workingDaysInMonth(pattern: WeeklyOffPattern, year: number, month: number) {
  const days = getDaysInMonth(new Date(year, month, 1));
  if (pattern === 'ROTATIONAL') return days - Math.round((days / DAYS_PER_WEEK) * 2);
  let offs = 0;
  for (let day = 1; day <= days; day += 1) {
    if (isWeeklyOff(pattern, year, month, day)) offs += 1;
  }
  return days - offs;
}
