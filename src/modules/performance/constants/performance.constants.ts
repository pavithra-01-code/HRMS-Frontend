import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { ID, Option } from '@/types/common/common.types';

export const PERFORMANCE_ENDPOINTS = {
  cycles: '/performance/cycles',
  advance: (cycleId: ID) => `/performance/cycles/${cycleId}/advance`,
  remind: (cycleId: ID) => `/performance/cycles/${cycleId}/remind`,
  rating: (cycleId: ID, employeeId: ID) =>
    `/performance/cycles/${cycleId}/participants/${employeeId}/rating`,
} as const;

export const PERFORMANCE_ROUTES = { cycles: '/performance/cycles' } as const;

export const CYCLE_PHASES = [
  'GOAL_SETTING',
  'SELF_REVIEW',
  'MANAGER_REVIEW',
  'CALIBRATION',
  'CLOSED',
] as const;
export type CyclePhase = (typeof CYCLE_PHASES)[number];
export type OpenPhase = Exclude<CyclePhase, 'CLOSED'>;

export const CYCLE_PHASE_META: Record<
  CyclePhase,
  { label: string; description: string; tone: StatusTone; audience: string }
> = {
  GOAL_SETTING: {
    label: 'Goal setting',
    description: 'Employees and managers agree goals',
    tone: 'info',
    audience: 'employees',
  },
  SELF_REVIEW: {
    label: 'Self review',
    description: 'Employees rate their own year',
    tone: 'primary',
    audience: 'employees',
  },
  MANAGER_REVIEW: {
    label: 'Manager review',
    description: 'Managers review and propose ratings',
    tone: 'warning',
    audience: 'managers',
  },
  CALIBRATION: {
    label: 'Calibration',
    description: 'HR and leaders normalise ratings',
    tone: 'violet',
    audience: 'managers',
  },
  CLOSED: {
    label: 'Closed',
    description: 'Ratings shared with employees',
    tone: 'success',
    audience: 'employees',
  },
};

export const CYCLE_TYPES = ['ANNUAL', 'MID_YEAR', 'QUARTERLY'] as const;
export type CycleType = (typeof CYCLE_TYPES)[number];

export const CYCLE_TYPE_LABELS: Record<CycleType, string> = {
  ANNUAL: 'Annual review',
  MID_YEAR: 'Mid-year review',
  QUARTERLY: 'Quarterly check-in',
};

export const CYCLE_TYPE_OPTIONS: Option[] = CYCLE_TYPES.map((type) => ({
  value: type,
  label: CYCLE_TYPE_LABELS[type],
}));

export const REVIEW_STATUSES = ['NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const REVIEW_STATUS_META: Record<ReviewStatus, { label: string; tone: StatusTone }> = {
  NOT_STARTED: { label: 'Not started', tone: 'neutral' },
  IN_PROGRESS: { label: 'In progress', tone: 'warning' },
  SUBMITTED: { label: 'Submitted', tone: 'success' },
};

/** Highest first. `target` is the share of people the organisation aims for at each rating. */
export const RATINGS = ['OUTSTANDING', 'EXCEEDS', 'MEETS', 'PARTIAL', 'BELOW'] as const;
export type Rating = (typeof RATINGS)[number];

export const RATING_META: Record<
  Rating,
  { label: string; score: number; target: number; tone: AccentTone }
> = {
  OUTSTANDING: { label: 'Outstanding', score: 5, target: 0.1, tone: 'violet' },
  EXCEEDS: { label: 'Exceeds', score: 4, target: 0.25, tone: 'primary' },
  MEETS: { label: 'Meets', score: 3, target: 0.5, tone: 'success' },
  PARTIAL: { label: 'Partially meets', score: 2, target: 0.1, tone: 'warning' },
  BELOW: { label: 'Below', score: 1, target: 0.05, tone: 'danger' },
};

export const RATING_OPTIONS: Option[] = RATINGS.map((rating) => ({
  value: rating,
  label: `${RATING_META[rating].score} · ${RATING_META[rating].label}`,
}));

/** Goals each participant needs before goal setting counts as done. */
export const MIN_GOALS = 3;

export const PROGRESS_FILTERS = ['PENDING', 'DONE'] as const;
export type ProgressFilter = (typeof PROGRESS_FILTERS)[number];

export const PROGRESS_FILTER_OPTIONS: Option[] = [
  { value: 'PENDING', label: 'Pending this phase' },
  { value: 'DONE', label: 'Done this phase' },
];
