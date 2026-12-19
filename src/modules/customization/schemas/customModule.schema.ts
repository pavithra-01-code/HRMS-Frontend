import { z } from 'zod';

import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  CUSTOM_MODULE_LIMITS,
  MODULE_ICONS,
  MODULE_KEY_PATTERN,
} from '../constants/addOns.constants';

export const newCustomModuleSchema = z.object({
  name: zRequiredText('Module name', CUSTOM_MODULE_LIMITS.nameMax),
  key: zRequiredText('Key', CUSTOM_MODULE_LIMITS.keyMax)
    .min(
      CUSTOM_MODULE_LIMITS.keyMin,
      `Key must be at least ${CUSTOM_MODULE_LIMITS.keyMin} characters`,
    )
    .regex(
      MODULE_KEY_PATTERN,
      'Use lowercase letters, numbers and single hyphens, starting with a letter',
    ),
  icon: zEnum(MODULE_ICONS, 'Icon'),
  description: zRequiredText('Description', CUSTOM_MODULE_LIMITS.descriptionMax),
});

export type NewCustomModuleInput = z.input<typeof newCustomModuleSchema>;
export type NewCustomModuleValues = z.output<typeof newCustomModuleSchema>;
