import { z } from 'zod';

import { VALIDATION_LIMITS } from '@/constants/validation.constants';
import { zEnum, zISODate, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  COURSE_CATEGORIES,
  COURSE_DURATION_LIMITS,
  COURSE_FORMATS,
} from '../constants/learning.constants';

export const newCourseSchema = z.object({
  title: zRequiredText('Course title'),
  description: zRequiredText('Description', VALIDATION_LIMITS.longTextMaxLength),
  category: zEnum(COURSE_CATEGORIES, 'Category'),
  format: zEnum(COURSE_FORMATS, 'Format'),
  durationMinutes: z
    .number({ error: 'Duration is required' })
    .int('Use whole minutes')
    .min(COURSE_DURATION_LIMITS.min, `At least ${COURSE_DURATION_LIMITS.min} minutes`)
    .max(COURSE_DURATION_LIMITS.max, `At most ${COURSE_DURATION_LIMITS.max} minutes`),
  mandatory: z.boolean(),
});

export type NewCourseInput = z.input<typeof newCourseSchema>;
export type NewCourseValues = z.output<typeof newCourseSchema>;

export const assignCourseSchema = z.object({
  audience: zRequiredText('Assign to'),
  dueDate: zISODate('Due date'),
});

export type AssignCourseInput = z.input<typeof assignCourseSchema>;
export type AssignCourseValues = z.output<typeof assignCourseSchema>;
