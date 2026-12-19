import { z } from 'zod';

import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  IMPERSONATION_DURATIONS,
  IMPERSONATION_LIMITS,
  TICKET_PATTERN,
} from '../constants/impersonation.constants';

export const startSessionSchema = z.object({
  reason: zRequiredText('Reason', IMPERSONATION_LIMITS.reasonMax).min(
    IMPERSONATION_LIMITS.reasonMin,
    `Explain why in at least ${IMPERSONATION_LIMITS.reasonMin} characters`,
  ),
  ticketRef: z
    .string()
    .trim()
    .toUpperCase()
    .max(IMPERSONATION_LIMITS.ticketMax)
    .regex(TICKET_PATTERN, 'Use a ticket reference like HD-1042')
    .optional(),
  duration: zEnum(IMPERSONATION_DURATIONS, 'Duration'),
  acknowledged: z
    .boolean()
    .refine(Boolean, 'Confirm that the session is recorded and the user is notified'),
});

export type StartSessionInput = z.input<typeof startSessionSchema>;
export type StartSessionValues = z.output<typeof startSessionSchema>;
