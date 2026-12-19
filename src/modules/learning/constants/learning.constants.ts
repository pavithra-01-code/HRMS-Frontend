import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { ID, Option } from '@/types/common/common.types';

export const LEARNING_ENDPOINTS = {
  overview: '/learning/overview',
  courses: '/learning/courses',
  assign: (courseId: ID) => `/learning/courses/${courseId}/assign`,
  remind: (courseId: ID) => `/learning/courses/${courseId}/remind`,
} as const;

export const LEARNING_ROUTES = { admin: '/learning/admin' } as const;

export const COURSE_CATEGORIES = [
  'COMPLIANCE',
  'ONBOARDING',
  'TECHNICAL',
  'LEADERSHIP',
  'SOFT_SKILLS',
] as const;
export type CourseCategory = (typeof COURSE_CATEGORIES)[number];

export const COURSE_CATEGORY_META: Record<CourseCategory, { label: string; tone: AccentTone }> = {
  COMPLIANCE: { label: 'Compliance', tone: 'danger' },
  ONBOARDING: { label: 'Onboarding', tone: 'info' },
  TECHNICAL: { label: 'Technical', tone: 'primary' },
  LEADERSHIP: { label: 'Leadership', tone: 'violet' },
  SOFT_SKILLS: { label: 'Soft skills', tone: 'success' },
};

export const COURSE_CATEGORY_OPTIONS: Option[] = COURSE_CATEGORIES.map((category) => ({
  value: category,
  label: COURSE_CATEGORY_META[category].label,
}));

export const COURSE_FORMATS = ['SELF_PACED', 'LIVE', 'BLENDED'] as const;
export type CourseFormat = (typeof COURSE_FORMATS)[number];

export const COURSE_FORMAT_LABELS: Record<CourseFormat, string> = {
  SELF_PACED: 'Self-paced',
  LIVE: 'Live session',
  BLENDED: 'Blended',
};

export const COURSE_FORMAT_OPTIONS: Option[] = COURSE_FORMATS.map((format) => ({
  value: format,
  label: COURSE_FORMAT_LABELS[format],
}));

export const LEARNER_STATUSES = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE'] as const;
export type LearnerStatus = (typeof LEARNER_STATUSES)[number];

export const LEARNER_STATUS_META: Record<LearnerStatus, { label: string; tone: StatusTone }> = {
  NOT_STARTED: { label: 'Not started', tone: 'neutral' },
  IN_PROGRESS: { label: 'In progress', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  OVERDUE: { label: 'Overdue', tone: 'danger' },
};

/** Sentinel for "assign to everyone" in the department picker. */
export const ALL_DEPARTMENTS = 'ALL';

export const COURSE_DURATION_LIMITS = { min: 10, max: 2400 } as const;
export const DEFAULT_DUE_DAYS = 30;

/** Months of completions shown in the trend. */
export const TREND_MONTHS = 6;
