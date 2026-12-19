import { format, isValid, parse, parseISO } from 'date-fns';

const ISO_DATE_PATTERN = 'yyyy-MM-dd';

/** Parses an ISO 8601 string, or a string in the given date-fns pattern. Returns null when invalid. */
export function parseDate(value: string | null | undefined, pattern?: string): Date | null {
  if (!value) return null;
  const date = pattern ? parse(value, pattern, new Date()) : parseISO(value);
  return isValid(date) ? date : null;
}

/** Serialises a date as the API's calendar-date format (yyyy-MM-dd). */
export function toISODate(date: Date): string {
  return format(date, ISO_DATE_PATTERN);
}
