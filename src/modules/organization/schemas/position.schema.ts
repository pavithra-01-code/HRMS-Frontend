import { z } from 'zod';

import { zRequiredText } from '@/utils/validation/zodHelpers';

import { MAX_BUDGETED_HEADCOUNT } from '../constants/organization.constants';

export const positionSchema = z.object({
  title: zRequiredText('Position title'),
  departmentId: zRequiredText('Department'),
  grade: zRequiredText('Grade'),
  location: zRequiredText('Location'),
  budgeted: z
    .number({ error: 'Budgeted headcount is required' })
    .int('Use a whole number')
    .min(1, 'At least one seat')
    .max(MAX_BUDGETED_HEADCOUNT, `At most ${MAX_BUDGETED_HEADCOUNT} seats`),
});

export type PositionFormInput = z.input<typeof positionSchema>;
export type PositionFormValues = z.output<typeof positionSchema>;
