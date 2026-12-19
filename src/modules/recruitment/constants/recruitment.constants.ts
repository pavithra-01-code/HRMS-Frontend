import { CircleCheck, CircleX, Send, Undo2, type LucideIcon } from 'lucide-react';

import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { ID, Option } from '@/types/common/common.types';

export const RECRUITMENT_ENDPOINTS = {
  pipeline: '/recruitment/pipeline',
  candidates: '/recruitment/candidates',
  candidateStage: (id: ID) => `/recruitment/candidates/${id}/stage`,
  rejectCandidate: (id: ID) => `/recruitment/candidates/${id}/reject`,
  offers: '/recruitment/offers',
  offerAction: (id: ID) => `/recruitment/offers/${id}/action`,
} as const;

export const RECRUITMENT_ROUTES = {
  /** Canonical ATS screens (legacy /recruitment and /recruitment/offers redirect here). */
  home: '/recruitment/ats',
  pipeline: '/recruitment/ats/pipeline',
  offers: '/recruitment/ats/offers',
  jobs: '/recruitment/ats/jobs',
  applicants: '/recruitment/ats/applicants',
} as const;

export const PIPELINE_STAGES = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED'] as const;
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const PIPELINE_STAGE_META: Record<
  PipelineStage,
  { label: string; description: string; tone: AccentTone }
> = {
  APPLIED: { label: 'Applied', description: 'New applications', tone: 'info' },
  SCREENING: { label: 'Screening', description: 'HR and recruiter call', tone: 'violet' },
  INTERVIEW: { label: 'Interview', description: 'Panel rounds', tone: 'primary' },
  OFFER: { label: 'Offer', description: 'Offer in progress', tone: 'warning' },
  HIRED: { label: 'Hired', description: 'Offer accepted', tone: 'success' },
};

export const CANDIDATE_SOURCES = [
  'LINKEDIN',
  'REFERRAL',
  'CAREERS',
  'JOB_BOARD',
  'AGENCY',
] as const;
export type CandidateSource = (typeof CANDIDATE_SOURCES)[number];

export const CANDIDATE_SOURCE_LABELS: Record<CandidateSource, string> = {
  LINKEDIN: 'LinkedIn',
  REFERRAL: 'Employee referral',
  CAREERS: 'Careers page',
  JOB_BOARD: 'Job board',
  AGENCY: 'Agency',
};

export const CANDIDATE_SOURCE_OPTIONS: Option[] = CANDIDATE_SOURCES.map((source) => ({
  value: source,
  label: CANDIDATE_SOURCE_LABELS[source],
}));

export const JOB_STATUSES = ['OPEN', 'ON_HOLD'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_META: Record<JobStatus, { label: string; tone: StatusTone }> = {
  OPEN: { label: 'Open', tone: 'success' },
  ON_HOLD: { label: 'On hold', tone: 'warning' },
};

export const MAX_RATING = 5;
/** Candidates idle in a stage longer than this are flagged on their card. */
export const STALE_STAGE_DAYS = 7;
export const MAX_EXPERIENCE_YEARS = 40;

/** Job tiles above the board: shown at first, then added per "Load more" (one full row). */
export const JOB_TILES_INITIAL = 4;
export const JOB_TILES_STEP = 5;

export const REJECTION_REASONS = [
  'Skills do not match the role',
  'Compensation expectations too high',
  'Not enough relevant experience',
  'Candidate withdrew',
  'Position filled',
] as const;

export const REJECTION_REASON_OPTIONS: Option[] = REJECTION_REASONS.map((reason) => ({
  value: reason,
  label: reason,
}));

export const OFFER_STATUSES = [
  'PENDING_APPROVAL',
  'SENT',
  'ACCEPTED',
  'DECLINED',
  'WITHDRAWN',
  'EXPIRED',
] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export const OFFER_STATUS_META: Record<OfferStatus, { label: string; tone: StatusTone }> = {
  PENDING_APPROVAL: { label: 'Pending approval', tone: 'warning' },
  SENT: { label: 'Sent', tone: 'info' },
  ACCEPTED: { label: 'Accepted', tone: 'success' },
  DECLINED: { label: 'Declined', tone: 'danger' },
  WITHDRAWN: { label: 'Withdrawn', tone: 'neutral' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
};

/** Offers that still hold the candidate; a second offer cannot be raised meanwhile. */
export const LIVE_OFFER_STATUSES: readonly OfferStatus[] = ['PENDING_APPROVAL', 'SENT', 'ACCEPTED'];

export const OFFER_ACTIONS = ['APPROVE', 'ACCEPT', 'DECLINE', 'WITHDRAW'] as const;
export type OfferAction = (typeof OFFER_ACTIONS)[number];

export const OFFER_ACTION_META: Record<
  OfferAction,
  {
    label: string;
    icon: LucideIcon;
    from: readonly OfferStatus[];
    to: OfferStatus;
    destructive?: boolean;
  }
> = {
  APPROVE: { label: 'Approve & send', icon: Send, from: ['PENDING_APPROVAL'], to: 'SENT' },
  ACCEPT: { label: 'Mark as accepted', icon: CircleCheck, from: ['SENT'], to: 'ACCEPTED' },
  DECLINE: {
    label: 'Mark as declined',
    icon: CircleX,
    from: ['SENT'],
    to: 'DECLINED',
    destructive: true,
  },
  WITHDRAW: {
    label: 'Withdraw offer',
    icon: Undo2,
    from: ['PENDING_APPROVAL', 'SENT'],
    to: 'WITHDRAWN',
    destructive: true,
  },
};

/** Days a candidate has to accept a sent offer. */
export const OFFER_VALIDITY_DAYS = 7;
/** Earliest joining date offered, counted from today. */
export const MIN_JOINING_LEAD_DAYS = 7;

export const CTC_LIMITS = { min: 100_000, max: 50_000_000 } as const;
export const VARIABLE_PAY_OPTIONS: Option[] = [0, 5, 10, 15, 20].map((pct) => ({
  value: String(pct),
  label: pct === 0 ? 'No variable pay' : `${pct}% of CTC`,
}));

/** Indian salary-structure rules used to split an annual CTC into components. */
export const CTC_RULES = {
  basicPctOfFixed: 40,
  hraPctOfBasic: 50,
  employerPfPct: 12,
  /** Statutory PF wage ceiling per month. */
  pfWageCeilingMonthly: 15_000,
  gratuityPctOfBasic: 4.81,
} as const;
