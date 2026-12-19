import { z } from 'zod';

import { zEnum, zISODate, zRequiredText } from '@/utils/validation/zodHelpers';

import { MOVEMENT_TYPES } from '../constants/lifecycle.constants';

const MAX_SALARY_CHANGE = 100;

export const movementSchema = z.object({
  employeeId: zRequiredText('Employee'),
  type: zEnum(MOVEMENT_TYPES, 'Movement type'),
  departmentId: zRequiredText('New department'),
  designation: zRequiredText('New designation'),
  effectiveDate: zISODate('Effective date'),
  salaryChange: z
    .number({ error: 'Salary change must be a number' })
    .min(0, 'Salary change cannot be negative')
    .max(MAX_SALARY_CHANGE, `Salary change must be at most ${MAX_SALARY_CHANGE}%`)
    .optional(),
});

export type MovementFormInput = z.input<typeof movementSchema>;
export type MovementFormValues = z.output<typeof movementSchema>;
