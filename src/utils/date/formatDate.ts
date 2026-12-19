import { TZDate } from '@date-fns/tz';
import { format, formatDistanceStrict, isValid, type Locale } from 'date-fns';

export type DateInput = Date | string | number;

export interface FormatDateOptions {
  /** IANA timezone, e.g. "Asia/Kolkata". Defaults to the browser timezone. */
  timeZone?: string;
  /** Month and weekday names; English when omitted. */
  locale?: Locale;
}

export const DEFAULT_DATE_FORMAT = 'dd MMM yyyy';

function toDate(value: DateInput): Date {
  return value instanceof Date ? value : new Date(value);
}

/** Formats a date with a date-fns pattern. Returns an empty string for invalid input. */
export function formatDate(
  value: DateInput | null | undefined,
  pattern: string = DEFAULT_DATE_FORMAT,
  options: FormatDateOptions = {},
): string {
  if (value === null || value === undefined || value === '') return '';
  const date = toDate(value);
  if (!isValid(date)) return '';
  const zoned = options.timeZone ? new TZDate(date, options.timeZone) : date;
  return format(zoned, pattern, { locale: options.locale });
}

const JUST_NOW_MS = 60_000;

/** "3 hours ago", "in 2 days"; "just now" within a minute. Empty string for invalid input. */
export function formatTimeAgo(value: DateInput | null | undefined, now = new Date()): string {
  if (value === null || value === undefined || value === '') return '';
  const date = toDate(value);
  if (!isValid(date)) return '';
  if (Math.abs(now.getTime() - date.getTime()) < JUST_NOW_MS) return 'just now';
  return formatDistanceStrict(date, now, { addSuffix: true });
}

export function formatDateTime(
  value: DateInput | null | undefined,
  datePattern: string,
  timePattern: string,
  options: FormatDateOptions = {},
): string {
  return formatDate(value, `${datePattern} ${timePattern}`, options);
}
