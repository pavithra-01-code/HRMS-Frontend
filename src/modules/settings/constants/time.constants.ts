import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { Option } from '@/types/common/common.types';

export const TIME_TABS = ['LEAVE', 'ATTENDANCE', 'SHIFTS', 'WEEKLY_OFF'] as const;
export type TimeTab = (typeof TIME_TABS)[number];

export const TIME_TAB_LABELS: Record<TimeTab, string> = {
  LEAVE: 'Leave types',
  ATTENDANCE: 'Attendance rules',
  SHIFTS: 'Shifts',
  WEEKLY_OFF: 'Weekly-off & holidays',
};

export const LEAVE_ACCRUALS = ['MONTHLY', 'QUARTERLY', 'YEARLY', 'NONE'] as const;
export type LeaveAccrual = (typeof LEAVE_ACCRUALS)[number];

export const LEAVE_ACCRUAL_LABELS: Record<LeaveAccrual, string> = {
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  YEARLY: 'Yearly, up front',
  NONE: 'No accrual (on event)',
};

export const LEAVE_ACCRUAL_OPTIONS: Option[] = LEAVE_ACCRUALS.map((accrual) => ({
  value: accrual,
  label: LEAVE_ACCRUAL_LABELS[accrual],
}));

export const LEAVE_GENDERS = ['ALL', 'FEMALE', 'MALE'] as const;
export type LeaveGender = (typeof LEAVE_GENDERS)[number];

export const LEAVE_GENDER_LABELS: Record<LeaveGender, string> = {
  ALL: 'All genders',
  FEMALE: 'Women',
  MALE: 'Men',
};

export const LEAVE_GENDER_OPTIONS: Option[] = LEAVE_GENDERS.map((gender) => ({
  value: gender,
  label: LEAVE_GENDER_LABELS[gender],
}));

export const LEAVE_EMPLOYMENT_SCOPES = ['ALL', 'PERMANENT', 'FULL_TIME', 'CONTRACT'] as const;
export type LeaveEmploymentScope = (typeof LEAVE_EMPLOYMENT_SCOPES)[number];

export const LEAVE_EMPLOYMENT_LABELS: Record<LeaveEmploymentScope, string> = {
  ALL: 'Everyone',
  PERMANENT: 'Permanent (full & part time)',
  FULL_TIME: 'Full-time only',
  CONTRACT: 'Contract staff',
};

export const LEAVE_EMPLOYMENT_OPTIONS: Option[] = LEAVE_EMPLOYMENT_SCOPES.map((scope) => ({
  value: scope,
  label: LEAVE_EMPLOYMENT_LABELS[scope],
}));

export const LEAVE_TYPE_TONES: readonly AccentTone[] = [
  'primary',
  'success',
  'info',
  'violet',
  'warning',
];

export const ACTIVE_META: Record<'ACTIVE' | 'INACTIVE', { label: string; tone: StatusTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  INACTIVE: { label: 'Inactive', tone: 'neutral' },
};

export const LEAVE_LIMITS = { quotaMax: 365, carryForwardMax: 365, codeMax: 4 } as const;

export const ATTENDANCE_LIMITS = {
  graceMax: 60,
  fullDayMax: 12,
  lateMarksMax: 10,
  regularisationMax: 10,
  overtimeMax: 16,
} as const;

export const SHIFT_LIMITS = { breakMax: 180, minNetMinutes: 4 * 60 } as const;

export const WEEKLY_OFF_PATTERNS = [
  'SAT_SUN',
  'SECOND_FOURTH_SAT',
  'SUNDAY',
  'ROTATIONAL',
] as const;
export type WeeklyOffPattern = (typeof WEEKLY_OFF_PATTERNS)[number];

export const WEEKLY_OFF_LABELS: Record<WeeklyOffPattern, string> = {
  SAT_SUN: 'Saturday & Sunday',
  SECOND_FOURTH_SAT: 'Sunday + 2nd & 4th Saturday',
  SUNDAY: 'Sunday only',
  ROTATIONAL: 'Rotational (per roster)',
};

export const WEEKLY_OFF_OPTIONS: Option[] = WEEKLY_OFF_PATTERNS.map((pattern) => ({
  value: pattern,
  label: WEEKLY_OFF_LABELS[pattern],
}));

export const OPTIONAL_HOLIDAYS_MAX = 5;
