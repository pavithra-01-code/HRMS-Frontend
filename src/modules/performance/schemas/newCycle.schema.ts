import { z } from 'zod';

import { zEnum, zISODate, zRequiredText } from '@/utils/validation/zodHelpers';

import { CYCLE_TYPES } from '../constants/performance.constants';

export const newCycleSchema = z
  .object({
    name: zRequiredText('Cycle name'),
    type: zEnum(CYCLE_TYPES, 'Cycle type'),
    periodStart: zISODate('Review period start'),
    periodEnd: zISODate('Review period end'),
  })
  .refine((values) => values.periodEnd > values.periodStart, {
    path: ['periodEnd'],
    message: 'The period must end after it starts',
  });

export type NewCycleInput = z.input<typeof newCycleSchema>;
export type NewCycleValues = z.output<typeof newCycleSchema>;
