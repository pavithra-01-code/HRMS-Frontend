import { z } from 'zod';

import { zEnum } from '@/utils/validation/zodHelpers';

import {
  AI_FEATURES,
  AI_POLICY_LIMITS,
  AI_ROLES,
  DATA_SCOPES,
} from '../constants/aiPolicies.constants';

const wholeNumber = (label: string, min: number, max: number) =>
  z
    .number({ error: `${label} is required` })
    .int('Whole numbers only')
    .min(min, `At least ${min.toLocaleString('en-IN')}`)
    .max(max, `At most ${max.toLocaleString('en-IN')}`);

export const aiPolicySchema = z
  .object({
    features: z.array(
      z.object({
        key: zEnum(AI_FEATURES, 'Feature'),
        enabled: z.boolean(),
        roles: z.array(zEnum(AI_ROLES, 'Role')),
      }),
    ),
    scopes: z.record(z.enum(DATA_SCOPES), z.boolean()),
    redactPii: z.boolean(),
    guardrails: z.object({
      blockedTopics: z
        .array(z.string().trim().min(1).max(AI_POLICY_LIMITS.topicMax))
        .max(AI_POLICY_LIMITS.topicsMax, `At most ${AI_POLICY_LIMITS.topicsMax} topics`),
      maxResponseWords: wholeNumber(
        'Maximum response length',
        AI_POLICY_LIMITS.minWords,
        AI_POLICY_LIMITS.maxWords,
      ),
      requireCitations: z.boolean(),
      humanReviewForActions: z.boolean(),
    }),
    limits: z.object({
      monthlyTokenBudget: wholeNumber(
        'Monthly token budget',
        AI_POLICY_LIMITS.minBudget,
        AI_POLICY_LIMITS.maxBudget,
      ),
      dailyMessageCap: wholeNumber(
        'Daily message cap',
        AI_POLICY_LIMITS.minDailyCap,
        AI_POLICY_LIMITS.maxDailyCap,
      ),
    }),
  })
  .superRefine((policy, context) => {
    policy.features.forEach((feature, index) => {
      if (feature.enabled && feature.roles.length === 0) {
        context.addIssue({
          code: 'custom',
          path: ['features', index, 'roles'],
          message: 'Pick at least one role or turn the feature off',
        });
      }
    });
    if (policy.scopes.SALARY_DATA && !policy.redactPii) {
      context.addIssue({
        code: 'custom',
        path: ['redactPii'],
        message: 'Keep PII redaction on while salary data is shared',
      });
    }
  });

export type AiPolicyInput = z.input<typeof aiPolicySchema>;
export type AiPolicyValues = z.output<typeof aiPolicySchema>;
