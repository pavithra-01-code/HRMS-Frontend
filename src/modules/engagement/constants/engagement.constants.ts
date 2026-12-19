import type { StatusTone } from '@/components/common/StatusBadge';
import type { ID, Option } from '@/types/common/common.types';

export const ENGAGEMENT_ENDPOINTS = {
  overview: '/engagement/overview',
  surveys: '/engagement/surveys',
  close: (surveyId: ID) => `/engagement/surveys/${surveyId}/close`,
  remind: (surveyId: ID) => `/engagement/surveys/${surveyId}/remind`,
} as const;

export const ENGAGEMENT_ROUTES = { surveys: '/engagement/surveys' } as const;

export const SURVEY_TYPES = ['ENPS', 'PULSE', 'ENGAGEMENT'] as const;
export type SurveyType = (typeof SURVEY_TYPES)[number];

export const SURVEY_TYPE_META: Record<SurveyType, { label: string; questions: number }> = {
  ENPS: { label: 'eNPS', questions: 2 },
  PULSE: { label: 'Pulse', questions: 6 },
  ENGAGEMENT: { label: 'Engagement', questions: 32 },
};

export const SURVEY_TYPE_OPTIONS: Option[] = SURVEY_TYPES.map((type) => ({
  value: type,
  label: `${SURVEY_TYPE_META[type].label} · ${SURVEY_TYPE_META[type].questions} questions`,
}));

export const SURVEY_STATUSES = ['LIVE', 'SCHEDULED', 'CLOSED'] as const;
export type SurveyStatus = (typeof SURVEY_STATUSES)[number];

export const SURVEY_STATUS_META: Record<SurveyStatus, { label: string; tone: StatusTone }> = {
  LIVE: { label: 'Live', tone: 'success' },
  SCHEDULED: { label: 'Scheduled', tone: 'info' },
  CLOSED: { label: 'Closed', tone: 'neutral' },
};

export const SURVEY_STATUS_OPTIONS: Option[] = SURVEY_STATUSES.map((status) => ({
  value: status,
  label: SURVEY_STATUS_META[status].label,
}));

export const ENPS_SEGMENTS = ['PROMOTERS', 'PASSIVES', 'DETRACTORS'] as const;
export type EnpsSegment = (typeof ENPS_SEGMENTS)[number];

export const ENPS_SEGMENT_META: Record<
  EnpsSegment,
  { label: string; range: string; color: string }
> = {
  PROMOTERS: { label: 'Promoters', range: 'Scored 9–10', color: 'var(--success)' },
  PASSIVES: { label: 'Passives', range: 'Scored 7–8', color: 'var(--warning)' },
  DETRACTORS: { label: 'Detractors', range: 'Scored 0–6', color: 'var(--destructive)' },
};

/** eNPS at or above this is healthy; below zero means more detractors than promoters. */
export const HEALTHY_ENPS = 30;

export const SENTIMENTS = ['POSITIVE', 'NEUTRAL', 'NEGATIVE'] as const;
export type Sentiment = (typeof SENTIMENTS)[number];

export const SENTIMENT_META: Record<Sentiment, { label: string; tone: StatusTone }> = {
  POSITIVE: { label: 'Positive', tone: 'success' },
  NEUTRAL: { label: 'Neutral', tone: 'neutral' },
  NEGATIVE: { label: 'Needs attention', tone: 'danger' },
};

/** Sentinel for "everyone" in the audience picker. */
export const ALL_EMPLOYEES = 'ALL';
