import { z } from 'zod';

import { THEME_PRESET_KEYS } from '@/client/themes';
import { zEnum, zRequiredText } from '@/utils/validation/zodHelpers';

import {
  BRANDING_LIMITS,
  CORNER_RADII,
  LOGIN_VARIANTS,
  SSO_PROVIDERS,
} from '../constants/branding.constants';

const brandAsset = (label: string) =>
  z.object({
    url: z.string({ error: `Upload a ${label}` }).min(1, `Upload a ${label}`),
    fileName: z.string().optional(),
  });

export const brandingSchema = z.object({
  companyName: zRequiredText('Company name', BRANDING_LIMITS.companyNameMax),
  productName: zRequiredText('Product name', BRANDING_LIMITS.productNameMax),
  logoLight: brandAsset('full logo'),
  logoMark: brandAsset('logo mark'),
  favicon: brandAsset('favicon'),
  theme: zEnum(THEME_PRESET_KEYS, 'Theme preset'),
  primaryColor: z
    .string({ error: 'Primary colour is required' })
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Enter a 6-digit hex colour, e.g. #4F46E5'),
  radius: zEnum(CORNER_RADII, 'Corner radius'),
  login: z.object({
    variant: zEnum(LOGIN_VARIANTS, 'Login layout'),
    tagline: z
      .string()
      .trim()
      .max(
        BRANDING_LIMITS.taglineMax,
        `Tagline must be at most ${BRANDING_LIMITS.taglineMax} characters`,
      )
      .optional(),
    ssoProviders: z.array(zEnum(SSO_PROVIDERS, 'Provider')),
  }),
});

export type BrandingInput = z.input<typeof brandingSchema>;
export type BrandingValues = z.output<typeof brandingSchema>;
