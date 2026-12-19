import type { StatusTone } from '@/components/common/StatusBadge';
import type { ID, Option } from '@/types/common/common.types';

export const ATTENDANCE_ENDPOINTS = {
  console: '/attendance/console',
  mark: (recordId: ID) => `/attendance/records/${recordId}/mark`,
} as const;

export const ATTENDANCE_ROUTES = { console: '/attendance/console' } as const;

export const ATTENDANCE_STATUSES = [
  'PRESENT',
  'LATE',
  'HALF_DAY',
  'ABSENT',
  'ON_LEAVE',
  'WEEKLY_OFF',
] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const ATTENDANCE_STATUS_META: Record<AttendanceStatus, { label: string; tone: StatusTone }> =
  {
    PRESENT: { label: 'Present', tone: 'success' },
    LATE: { label: 'Late', tone: 'warning' },
    HALF_DAY: { label: 'Half day', tone: 'info' },
    ABSENT: { label: 'Absent', tone: 'danger' },
    ON_LEAVE: { label: 'On leave', tone: 'violet' },
    WEEKLY_OFF: { label: 'Weekly off', tone: 'neutral' },
  };

export const ATTENDANCE_STATUS_OPTIONS: Option[] = ATTENDANCE_STATUSES.map((status) => ({
  value: status,
  label: ATTENDANCE_STATUS_META[status].label,
}));

/** Statuses HR can set when correcting a day. */
export const MARKABLE_STATUSES = [
  'PRESENT',
  'HALF_DAY',
  'ABSENT',
] as const satisfies readonly AttendanceStatus[];
export type MarkableStatus = (typeof MARKABLE_STATUSES)[number];

export const PUNCH_SOURCES = ['BIOMETRIC', 'MOBILE', 'WEB'] as const;
export type PunchSource = (typeof PUNCH_SOURCES)[number];

export const PUNCH_SOURCE_LABELS: Record<PunchSource, string> = {
  BIOMETRIC: 'Biometric',
  MOBILE: 'Mobile · geo-fenced',
  WEB: 'Web check-in',
};

export const ATTENDANCE_FLAGS = ['MISSED_PUNCH', 'OUTSIDE_GEOFENCE', 'SHORT_HOURS'] as const;
export type AttendanceFlag = (typeof ATTENDANCE_FLAGS)[number];

export const ATTENDANCE_FLAG_LABELS: Record<AttendanceFlag, string> = {
  MISSED_PUNCH: 'Missed check-out',
  OUTSIDE_GEOFENCE: 'Outside geo-fence',
  SHORT_HOURS: 'Short hours',
};

/** Days shown in the trend chart. */
export const TREND_DAYS = 14;
/** Minutes worked that count as a full day. */
export const FULL_DAY_MINUTES = 8 * 60;
