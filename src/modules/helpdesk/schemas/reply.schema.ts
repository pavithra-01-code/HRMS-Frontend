import { z } from 'zod';

import { VALIDATION_LIMITS } from '@/constants/validation.constants';
import { zRequiredText } from '@/utils/validation/zodHelpers';

export const replySchema = z.object({
  body: zRequiredText('Message', VALIDATION_LIMITS.longTextMaxLength),
  internal: z.boolean(),
});

export type ReplyInput = z.input<typeof replySchema>;
export type ReplyValues = z.output<typeof replySchema>;
