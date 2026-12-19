import { z } from 'zod';

import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import { MARKABLE_STATUSES } from '../constants/attendance.constants';

export const markAttendanceSchema = z.object({
  status: zEnum(MARKABLE_STATUSES, 'Status'),
  reason: zRequiredText('Reason'),
});

export type MarkAttendanceInput = z.input<typeof markAttendanceSchema>;
export type MarkAttendanceValues = z.output<typeof markAttendanceSchema>;
