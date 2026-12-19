import { z } from 'zod';

import { VALIDATION_LIMITS } from '@/constants/validation.constants';
import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  GEOFENCE_LIMITS,
  INDIAN_STATES,
  LOCATION_LIMITS,
  WORK_WEEKS,
} from '../constants/entities.constants';
import { STATUTORY_PATTERNS, gstinMatchesPan, normalizeId } from '../utils/statutoryIds';

const zStatutoryId = (label: string, pattern: RegExp, example: string) =>
  z
    .string()
    .transform(normalizeId)
    .pipe(z.string().regex(pattern, `Enter a valid ${label}, e.g. ${example}`))
    .optional();

export const locationSchema = z.object({
  entityId: zRequiredText('Legal entity'),
  name: zRequiredText('Location name', LOCATION_LIMITS.nameMax),
  code: zRequiredText('Code', 8).regex(/^[A-Z0-9-]{2,8}$/, 'Use 2–8 capital letters or digits'),
  city: zRequiredText('City', LOCATION_LIMITS.cityMax),
  state: zEnum(INDIAN_STATES, 'State'),
  pincode: z
    .string({ error: 'Pincode is required' })
    .trim()
    .regex(STATUTORY_PATTERNS.pincode, 'Enter a 6-digit pincode'),
  address: zRequiredText('Address', LOCATION_LIMITS.addressMax),
  timezone: zRequiredText('Timezone'),
  geofenceRadius: z
    .number({ error: 'Geo-fence radius is required' })
    .int('Use whole metres')
    .min(GEOFENCE_LIMITS.min, `At least ${GEOFENCE_LIMITS.min} m`)
    .max(GEOFENCE_LIMITS.max, `At most ${GEOFENCE_LIMITS.max} m`),
  workWeek: zEnum(WORK_WEEKS, 'Work week'),
  holidayCalendar: zRequiredText('Holiday calendar'),
});

export type LocationFormInput = z.input<typeof locationSchema>;
export type LocationFormValues = z.output<typeof locationSchema>;

export const entitySchema = z
  .object({
    /** Indian entities need PAN, TAN and GSTIN; overseas ones do not. */
    domestic: z.boolean(),
    /** Expected 4th PAN character for the entity type, when known. */
    panHolderType: z.string().optional(),
    name: zRequiredText('Legal name', VALIDATION_LIMITS.nameMaxLength),
    registeredAddress: zRequiredText('Registered address', LOCATION_LIMITS.addressMax),
    pan: zStatutoryId('PAN', STATUTORY_PATTERNS.pan, 'AAKCA1234F'),
    tan: zStatutoryId('TAN', STATUTORY_PATTERNS.tan, 'BLRA12345C'),
    gstin: zStatutoryId('GSTIN', STATUTORY_PATTERNS.gstin, '29AAKCA1234F1Z5'),
    pfCode: z.string().trim().max(30).optional(),
    esicCode: z.string().trim().max(30).optional(),
  })
  .superRefine((values, context) => {
    if (!values.domestic) return;
    for (const [field, label] of [
      ['pan', 'PAN'],
      ['tan', 'TAN'],
      ['gstin', 'GSTIN'],
    ] as const) {
      if (!values[field]) {
        context.addIssue({ code: 'custom', path: [field], message: `${label} is required` });
      }
    }
    if (values.pan && values.panHolderType && values.pan[3] !== values.panHolderType) {
      context.addIssue({
        code: 'custom',
        path: ['pan'],
        message: `The 4th character should be ${values.panHolderType} for this entity type`,
      });
    }
    if (values.pan && values.gstin && !gstinMatchesPan(values.gstin, values.pan)) {
      context.addIssue({
        code: 'custom',
        path: ['gstin'],
        message: 'Characters 3–12 of the GSTIN must match the PAN',
      });
    }
  });

export type EntityFormInput = z.input<typeof entitySchema>;
export type EntityFormValues = z.output<typeof entitySchema>;
