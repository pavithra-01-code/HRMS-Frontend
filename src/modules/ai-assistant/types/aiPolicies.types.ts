import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  AiFeature,
  AiRole,
  DataScope,
  FlagReason,
  FlagStatus,
  KeyStatus,
} from '../constants/aiPolicies.constants';

export interface AiFeaturePolicy {
  key: AiFeature;
  enabled: boolean;
  roles: AiRole[];
}

export interface AiGuardrails {
  blockedTopics: string[];
  maxResponseWords: number;
  requireCitations: boolean;
  humanReviewForActions: boolean;
}

export interface AiUsageLimits {
  monthlyTokenBudget: number;
  dailyMessageCap: number;
}

export interface AiPolicy {
  features: AiFeaturePolicy[];
  scopes: Record<DataScope, boolean>;
  redactPii: boolean;
  guardrails: AiGuardrails;
  limits: AiUsageLimits;
}

export interface AiPolicyVersion {
  version: number;
  updatedBy: string;
  updatedAt: string;
  summary: string;
}

/** What the backend reports about its model connection; never includes the key. */
export interface AiProviderStatus {
  provider: string;
  model: string;
  keyStatus: KeyStatus;
  region: string;
  keyRotatedOn: string;
}

export interface AiUsage {
  activeUsers30d: number;
  eligibleUsers: number;
  messagesThisMonth: number;
  tokensUsedThisMonth: number;
  daily: Array<{ date: string; messages: number }>;
}

export interface FlaggedConversation {
  id: ID;
  user: EmployeeRef;
  feature: AiFeature;
  reason: FlagReason;
  excerpt: string;
  flaggedAt: string;
  status: FlagStatus;
  reviewedBy?: string;
}

export interface AiOverview {
  provider: AiProviderStatus;
  policy: AiPolicy;
  /** Newest first; the first entry is the live version. */
  history: AiPolicyVersion[];
  usage: AiUsage;
  flags: FlaggedConversation[];
}
