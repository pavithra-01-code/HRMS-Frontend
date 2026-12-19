import { z } from 'zod';

import { zRequiredText } from '@/utils/validation/zodHelpers';

export const holdSalarySchema = z.object({
  reason: zRequiredText('Reason'),
});

export type HoldSalaryInput = z.input<typeof holdSalarySchema>;
export type HoldSalaryValues = z.output<typeof holdSalarySchema>;
