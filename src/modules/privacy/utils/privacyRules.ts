import { addDays, addMonths, differenceInCalendarDays, endOfMonth, parseISO } from 'date-fns';

import { toISODate } from '@/utils/date/parseDate';

import {
  DUE_SOON_DAYS,
  OPEN_REQUEST_STATUSES,
  PURGE_WINDOW_DAYS,
  REQUEST_STEPS,
  STATUTORY_RESPONSE_DAYS,
  type SlaState,
} from '../constants/privacy.constants';
import type { ConsentPurpose, DataRequest, RecordBucket } from '../types/privacy.types';

const MONTHS_PER_YEAR = 12;

export const dueDateFor = (receivedOn: string) =>
  toISODate(addDays(parseISO(receivedOn), STATUTORY_RESPONSE_DAYS));

export const isOpen = (request: Pick<DataRequest, 'status'>) =>
  OPEN_REQUEST_STATUSES.includes(request.status);

type SlaFields = Pick<DataRequest, 'status' | 'dueOn' | 'closedOn'>;

const daysLeft = (request: SlaFields, now: Date) =>
  differenceInCalendarDays(parseISO(request.dueOn), now);

export function requestSla(request: SlaFields, now = new Date()): SlaState {
  if (!isOpen(request)) {
    return request.closedOn && request.closedOn <= request.dueOn ? 'CLOSED_ON_TIME' : 'CLOSED_LATE';
  }
  const left = daysLeft(request, now);
  if (left < 0) return 'OVERDUE';
  return left <= DUE_SOON_DAYS ? 'DUE_SOON' : 'ON_TRACK';
}

const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;

/** "12 days left", "Due today", "3 days overdue", or "Closed in 9 days" for closed requests. */
export function slaCountdown(
  request: SlaFields & Pick<DataRequest, 'receivedOn'>,
  now = new Date(),
): string {
  if (!isOpen(request)) {
    const took = request.closedOn
      ? differenceInCalendarDays(parseISO(request.closedOn), parseISO(request.receivedOn))
      : 0;
    return `Closed in ${days(took)}`;
  }
  const left = daysLeft(request, now);
  if (left === 0) return 'Due today';
  return left > 0 ? `${days(left)} left` : `${days(-left)} overdue`;
}

export const allStepsDone = (request: Pick<DataRequest, 'completedSteps'>) =>
  REQUEST_STEPS.every((step) => request.completedSteps.includes(step));

/** Purge date for records whose retention clock started in `month` (yyyy-MM): month end + retention. */
export const purgeDate = (month: string, retentionMonths: number) =>
  toISODate(addMonths(endOfMonth(parseISO(`${month}-01`)), retentionMonths));

/** Records purged by the end of the window, including any already past their purge date. */
export function recordsDueForPurge(
  buckets: readonly RecordBucket[],
  retentionMonths: number,
  now = new Date(),
  windowDays = PURGE_WINDOW_DAYS,
): number {
  const cutoff = toISODate(addDays(now, windowDays));
  return buckets
    .filter((bucket) => purgeDate(bucket.month, retentionMonths) <= cutoff)
    .reduce((total, bucket) => total + bucket.count, 0);
}

/** "6 months", "8 years", "2 years 6 months". */
export function formatRetention(months: number): string {
  const years = Math.floor(months / MONTHS_PER_YEAR);
  const rest = months % MONTHS_PER_YEAR;
  const parts = [
    years ? `${years} ${years === 1 ? 'year' : 'years'}` : '',
    rest ? `${rest} ${rest === 1 ? 'month' : 'months'}` : '',
  ];
  return parts.filter(Boolean).join(' ');
}

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export const consentRate = (consent: Pick<ConsentPurpose, 'granted' | 'total'>) =>
  percent(consent.granted, consent.total);

export function overallConsentRate(consents: readonly ConsentPurpose[]): number {
  return percent(
    consents.reduce((total, consent) => total + consent.granted, 0),
    consents.reduce((total, consent) => total + consent.total, 0),
  );
}

/** Open requests first, by the closest deadline; closed ones newest first. */
export function byDeadline(a: DataRequest, b: DataRequest): number {
  if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1;
  if (!isOpen(a)) return (b.closedOn ?? '').localeCompare(a.closedOn ?? '');
  return a.dueOn.localeCompare(b.dueOn);
}
