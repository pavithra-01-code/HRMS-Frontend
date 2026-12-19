import { z } from 'zod';

import { zEnum } from '@/utils/validation/zodHelpers';

import { RATINGS } from '../constants/performance.constants';

export const calibrateSchema = z.object({
  rating: zEnum(RATINGS, 'Rating'),
});

export type CalibrateInput = z.input<typeof calibrateSchema>;
export type CalibrateValues = z.output<typeof calibrateSchema>;
