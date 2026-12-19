import { z } from 'zod';

import { zEnum, zISODate, zRequiredText } from '@/utils/validation/zodHelpers';

import { HOLIDAY_TYPES } from '../constants/holidays.constants';

export const holidaySchema = z.object({
  name: zRequiredText('Name'),
  date: zISODate('Date'),
  type: zEnum(HOLIDAY_TYPES, 'Type'),
});

export type HolidayInput = z.input<typeof holidaySchema>;
export type HolidayValues = z.output<typeof holidaySchema>;
