import { z } from 'zod';

import { zISODate, zRequiredText } from '@/utils/validation/zodHelpers';

/** Acknowledgement / challan numbers are short alphanumeric references. */
const REFERENCE_MAX = 40;

export const fileFilingSchema = z.object({
  filedOn: zISODate('Filed on'),
  reference: zRequiredText('Acknowledgement number', REFERENCE_MAX),
});

export type FileFilingInput = z.input<typeof fileFilingSchema>;
export type FileFilingValues = z.output<typeof fileFilingSchema>;
