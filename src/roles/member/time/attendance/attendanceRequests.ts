import type { StatusTone } from '@/components/common/StatusBadge';

export type RequestKind = 'regularization' | 'onduty' | 'wfh' | 'hourly';
export type RequestStatus = 'Pending' | 'Approved' | 'Rejected';

export interface AttendanceRequest {
  id: string;
  kind: RequestKind;
  /** yyyy-MM-dd */
  date: string;
  /** yyyy-MM-dd — WFH end date when the request spans more than one day. */
  endDate?: string;
  /** HH:mm */
  from: string;
  to: string;
  reason: string;
  location?: string;
  status: RequestStatus;
  /** yyyy-MM-dd */
  submitted: string;
}

/** Hourly permission rules. */
export const HOURLY_LIMIT_MINUTES = 120;
export const HOURLY_MONTHLY_QUOTA = 2;

export const REQUEST_META: Record<
  RequestKind,
  { tab: string; title: string; action: string; prefix: string; empty: string }
> = {
  regularization: {
    tab: 'Regularization',
    title: 'Regularize attendance',
    action: 'Regularize',
    prefix: 'REG',
    empty: 'No regularization requests have been raised currently.',
  },
  onduty: {
    tab: 'On Duty',
    title: 'Request On Duty',
    action: 'Add request',
    prefix: 'OD',
    empty: 'No on duty requests have been raised currently.',
  },
  wfh: {
    tab: 'Work From Home',
    title: 'Apply work from home',
    action: 'Apply WFH',
    prefix: 'WFH',
    empty: 'Working from home? Raise a WFH request for your manager.',
  },
  hourly: {
    tab: 'Hourly Permission',
    title: 'Request Hourly Permission',
    action: 'Add request',
    prefix: 'HP',
    empty: 'No permission requests have been raised currently.',
  },
};

export const STATUS_TONE: Record<RequestStatus, StatusTone> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
};

/** "13:05" → minutes from midnight. */
export function minutesOfTime(value: string) {
  const [hours = 0, minutes = 0] = value.split(':').map(Number);
  return hours * 60 + minutes;
}
