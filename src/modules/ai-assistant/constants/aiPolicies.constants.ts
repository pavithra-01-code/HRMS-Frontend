import type { StatusTone } from '@/components/common/StatusBadge';
import { ROLES } from '@/constants/role.constants';
import type { ID, Option } from '@/types/common/common.types';

export const AI_ENDPOINTS = {
  overview: '/ai/overview',
  policy: '/ai/policy',
  reviewFlag: (flagId: ID) => `/ai/flags/${flagId}/review`,
} as const;

export const AI_ROUTES = { policies: '/admin/ai-policies' } as const;

/** The frontend only ever shows this; keys live in the backend secrets vault. */
export const AI_PROVIDER_LABEL = 'Anthropic Claude via backend';

export const KEY_STATUSES = ['CONFIGURED', 'MISSING'] as const;
export type KeyStatus = (typeof KEY_STATUSES)[number];

export const KEY_STATUS_META: Record<KeyStatus, { label: string; tone: StatusTone }> = {
  CONFIGURED: { label: 'Configured on the server', tone: 'success' },
  MISSING: { label: 'Not configured on the server', tone: 'danger' },
};

export const AI_FEATURES = [
  'ASK_AI',
  'POLICY_QA',
  'JD_WRITER',
  'INTERVIEW_QUESTIONS',
  'PAYSLIP_EXPLAINER',
  'ATTRITION_INSIGHTS',
] as const;
export type AiFeature = (typeof AI_FEATURES)[number];

export const AI_FEATURE_META: Record<AiFeature, { label: string; description: string }> = {
  ASK_AI: {
    label: 'Ask AI for employees',
    description: 'General HR questions in the employee app and web',
  },
  POLICY_QA: {
    label: 'Policy Q&A',
    description: 'Answers grounded in the published policy library',
  },
  JD_WRITER: {
    label: 'Job description writer',
    description: 'Drafts job descriptions from a role brief',
  },
  INTERVIEW_QUESTIONS: {
    label: 'Interview question generator',
    description: 'Competency-based questions for a job and stage',
  },
  PAYSLIP_EXPLAINER: {
    label: 'Payslip explainer',
    description: 'Explains earnings, deductions and tax on the user’s own payslip',
  },
  ATTRITION_INSIGHTS: {
    label: 'Attrition insights',
    description: 'Summarises attrition risk drivers for HR and leaders',
  },
};

export const AI_FEATURE_OPTIONS: Option[] = AI_FEATURES.map((feature) => ({
  value: feature,
  label: AI_FEATURE_META[feature].label,
}));

export const AI_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.HR_ADMIN,
  ROLES.MANAGER,
  ROLES.TEAM_LEAD,
  ROLES.MEMBER,
] as const;
export type AiRole = (typeof AI_ROLES)[number];

export const AI_ROLE_LABELS: Record<AiRole, string> = {
  SUPER_ADMIN: 'Super admin',
  HR_ADMIN: 'HR admin',
  MANAGER: 'Manager',
  TEAM_LEAD: 'Team lead',
  MEMBER: 'Employee',
};

export const DATA_SCOPES = [
  'POLICIES',
  'OWN_PROFILE',
  'OWN_PAYSLIPS',
  'TEAM_DATA',
  'SALARY_DATA',
] as const;
export type DataScope = (typeof DATA_SCOPES)[number];

export const DATA_SCOPE_META: Record<
  DataScope,
  { label: string; description: string; sensitive: boolean }
> = {
  POLICIES: {
    label: 'Policies & handbooks',
    description: 'Published policies, FAQs and the employee handbook',
    sensitive: false,
  },
  OWN_PROFILE: {
    label: 'Own profile',
    description: 'The signed-in user’s job, leave balances and attendance',
    sensitive: false,
  },
  OWN_PAYSLIPS: {
    label: 'Own payslips',
    description: 'The signed-in user’s payslips and tax declarations',
    sensitive: true,
  },
  TEAM_DATA: {
    label: 'Team data for managers',
    description: 'Direct reports’ leave, attendance and goals, for managers only',
    sensitive: false,
  },
  SALARY_DATA: {
    label: 'Salary data',
    description: 'Compensation of other employees. Off by default; needs PII redaction',
    sensitive: true,
  },
};

export const FLAG_STATUSES = ['OPEN', 'REVIEWED'] as const;
export type FlagStatus = (typeof FLAG_STATUSES)[number];

export const FLAG_STATUS_META: Record<FlagStatus, { label: string; tone: StatusTone }> = {
  OPEN: { label: 'Open', tone: 'warning' },
  REVIEWED: { label: 'Reviewed', tone: 'success' },
};

export const FLAG_STATUS_OPTIONS: Option[] = FLAG_STATUSES.map((status) => ({
  value: status,
  label: FLAG_STATUS_META[status].label,
}));

export const FLAG_REASONS = [
  'BLOCKED_TOPIC',
  'PII_DETECTED',
  'PROMPT_INJECTION',
  'NO_CITATION',
  'USER_REPORTED',
] as const;
export type FlagReason = (typeof FLAG_REASONS)[number];

export const FLAG_REASON_META: Record<FlagReason, { label: string; tone: StatusTone }> = {
  BLOCKED_TOPIC: { label: 'Blocked topic', tone: 'danger' },
  PII_DETECTED: { label: 'Personal data in prompt', tone: 'warning' },
  PROMPT_INJECTION: { label: 'Prompt injection attempt', tone: 'danger' },
  NO_CITATION: { label: 'Answer without a source', tone: 'info' },
  USER_REPORTED: { label: 'Reported by user', tone: 'violet' },
};

export const AI_POLICY_LIMITS = {
  topicMax: 60,
  topicsMax: 20,
  minWords: 50,
  maxWords: 2000,
  minDailyCap: 5,
  maxDailyCap: 500,
  minBudget: 100_000,
  maxBudget: 100_000_000,
} as const;

/** Budget use at or above this share is highlighted (%). */
export const BUDGET_WARNING_PERCENT = 80;

export const AI_POLICY_FORM_ID = 'ai-policy-form';
