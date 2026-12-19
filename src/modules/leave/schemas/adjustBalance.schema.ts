import { z } from 'zod';

import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  ADJUSTMENT_KINDS,
  ADJUSTMENT_STEP_DAYS,
  MAX_ADJUSTMENT_DAYS,
} from '../constants/leave.constants';

export const adjustBalanceSchema = z.object({
  code: zRequiredText('Leave type'),
  kind: zEnum(ADJUSTMENT_KINDS, 'Adjustment'),
  days: z
    .number({ error: 'Days is required' })
    .min(ADJUSTMENT_STEP_DAYS, `At least ${ADJUSTMENT_STEP_DAYS} day`)
    .max(MAX_ADJUSTMENT_DAYS, `At most ${MAX_ADJUSTMENT_DAYS} days at once`)
    .refine((days) => Number.isInteger(days / ADJUSTMENT_STEP_DAYS), 'Use whole or half days'),
  reason: zRequiredText('Reason'),
});

export type AdjustBalanceInput = z.input<typeof adjustBalanceSchema>;
export type AdjustBalanceValues = z.output<typeof adjustBalanceSchema>;
