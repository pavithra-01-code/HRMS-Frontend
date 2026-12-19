import { z } from 'zod';

import { zEnum, zISODate, zRequiredText } from '@/utils/validation/zodHelpers';

import { EXIT_TYPES } from '../constants/offboarding.constants';

export const initiateExitSchema = z
  .object({
    employeeId: zRequiredText('Employee'),
    exitType: zEnum(EXIT_TYPES, 'Exit type'),
    reason: zRequiredText('Reason'),
    resignedOn: zISODate('Resignation date'),
    lastWorkingDay: zISODate('Last working day'),
  })
  .refine((values) => values.lastWorkingDay >= values.resignedOn, {
    path: ['lastWorkingDay'],
    message: 'Last working day cannot be before the resignation date',
  });

export type InitiateExitInput = z.input<typeof initiateExitSchema>;
export type InitiateExitValues = z.output<typeof initiateExitSchema>;
