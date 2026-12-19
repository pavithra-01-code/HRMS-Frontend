import { z } from 'zod';

import { VALIDATION_LIMITS, VALIDATION_PATTERNS } from '@/constants/validation.constants';

/**
 * Reusable Zod building blocks. Module schemas compose these instead of re-declaring rules.
 * Form inputs report cleared values as `undefined`, so "required" is expressed as the type error.
 */

const requiredMessage = (label: string) => ({ error: `${label} is required` });

export const zRequiredText = (label: string, max: number = VALIDATION_LIMITS.shortTextMaxLength) =>
  z
    .string(requiredMessage(label))
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

export const zPersonName = (label: string) =>
  zRequiredText(label, VALIDATION_LIMITS.nameMaxLength).regex(
    VALIDATION_PATTERNS.personName,
    `${label} contains invalid characters`,
  );

export const zEmail = (label = 'Email') =>
  z
    .string(requiredMessage(label))
    .trim()
    .max(VALIDATION_LIMITS.emailMaxLength)
    .refine(
      (value) => {
        // Allow @localhost for development
        if (value.includes('@localhost')) return true;
        // Standard email validation
        return z.string().email().safeParse(value).success;
      },
      { message: 'Enter a valid email address' }
    );

export const zPhone = (label = 'Phone') =>
  z
    .string(requiredMessage(label))
    .trim()
    .regex(VALIDATION_PATTERNS.phone, 'Enter a valid phone number');

/** Calendar date in the API format (yyyy-MM-dd). */
export const zISODate = (label: string) =>
  z
    .string(requiredMessage(label))
    .regex(VALIDATION_PATTERNS.isoDate, `${label} must be a valid date`);

export const zEnum = <const TValues extends readonly [string, ...string[]]>(
  values: TValues,
  label: string,
) => z.enum(values, requiredMessage(label));
