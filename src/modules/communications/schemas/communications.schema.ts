import { z } from 'zod';

import { VALIDATION_LIMITS } from '@/constants/validation.constants';
import { zEnum, zISODate, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_LIMITS,
} from '../constants/communications.constants';

export const newAnnouncementSchema = z.object({
  title: zRequiredText('Headline', ANNOUNCEMENT_LIMITS.titleMax),
  body: zRequiredText('Message', ANNOUNCEMENT_LIMITS.bodyMax),
  category: zEnum(ANNOUNCEMENT_CATEGORIES, 'Category'),
  audience: zRequiredText('Audience'),
  publishOn: zISODate('Publish on'),
  pinned: z.boolean(),
});

export type NewAnnouncementInput = z.input<typeof newAnnouncementSchema>;
export type NewAnnouncementValues = z.output<typeof newAnnouncementSchema>;

export const publishVersionSchema = z.object({
  summary: zRequiredText('What changed', VALIDATION_LIMITS.longTextMaxLength),
  effectiveFrom: zISODate('Effective from'),
  major: z.boolean(),
  requiresAck: z.boolean(),
});

export type PublishVersionInput = z.input<typeof publishVersionSchema>;
export type PublishVersionValues = z.output<typeof publishVersionSchema>;
