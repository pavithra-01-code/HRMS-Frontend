import { z } from 'zod';

import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  PRIVACY_TEXT_LIMITS,
  REJECT_REASONS,
  RETENTION_ACTIONS,
  RETENTION_LIMITS,
} from '../constants/privacy.constants';

export const rejectRequestSchema = z.object({
  reason: zEnum(REJECT_REASONS, 'Reason'),
  details: zRequiredText('Explanation to the requester', PRIVACY_TEXT_LIMITS.reasonMax),
});

export type RejectRequestInput = z.input<typeof rejectRequestSchema>;
export type RejectRequestValues = z.output<typeof rejectRequestSchema>;

export const retentionPolicySchema = z.object({
  retentionMonths: z
    .number({ error: 'Retention period is required' })
    .int('Whole months only')
    .min(RETENTION_LIMITS.minMonths, `At least ${RETENTION_LIMITS.minMonths} month`)
    .max(RETENTION_LIMITS.maxMonths, `At most ${RETENTION_LIMITS.maxMonths} months`),
  action: zEnum(RETENTION_ACTIONS, 'Action at end'),
  legalBasis: zRequiredText('Legal basis', PRIVACY_TEXT_LIMITS.legalBasisMax),
});

export type RetentionPolicyInput = z.input<typeof retentionPolicySchema>;
export type RetentionPolicyValues = z.output<typeof retentionPolicySchema>;

export const legalHoldSchema = z.object({
  holdReason: zRequiredText('Reason for the hold', PRIVACY_TEXT_LIMITS.reasonMax),
});

export type LegalHoldInput = z.input<typeof legalHoldSchema>;
export type LegalHoldValues = z.output<typeof legalHoldSchema>;
