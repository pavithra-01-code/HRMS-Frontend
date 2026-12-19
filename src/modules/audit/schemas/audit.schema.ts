import { z } from 'zod';

import { zRequiredText } from '@/utils/validation/zodHelpers';

import { REVIEW_NOTE_MAX } from '../constants/audit.constants';

export const reviewSchema = z.object({
  note: zRequiredText('Review note', REVIEW_NOTE_MAX),
});

export type ReviewInput = z.input<typeof reviewSchema>;
export type ReviewValues = z.output<typeof reviewSchema>;
