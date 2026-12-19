import { THEME_PRESET_KEYS, THEME_PRESETS, type ThemePresetKey } from '@/client/themes';
import type { ClientConfig } from '@/types/client/client.types';
import type { Option } from '@/types/common/common.types';

type LoginVariant = ClientConfig['loginScreen']['variant'];
type SsoProviderKey = ClientConfig['loginScreen']['ssoProviders'][number];

export const THEME_PRESET_OPTIONS: Option[] = THEME_PRESET_KEYS.map((key) => ({
  value: key,
  label: THEME_PRESETS[key].label,
}));

/** The primary colour each preset ships with, as a hex the colour picker understands. */
export const THEME_PRESET_PRIMARY: Record<ThemePresetKey, string> = {
  default: '#4F46E5',
  emerald: '#059669',
};

export const ACCENT_PRESETS = [
  { name: 'Indigo', hex: '#4F46E5' },
  { name: 'Royal blue', hex: '#2563EB' },
  { name: 'Teal', hex: '#0D9488' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Saffron', hex: '#EA580C' },
  { name: 'Crimson', hex: '#DC2626' },
  { name: 'Magenta', hex: '#C026D3' },
  { name: 'Slate', hex: '#334155' },
] as const;

export const CORNER_RADII = ['0.375rem', '0.625rem', '0.75rem', '1rem'] as const;
export type CornerRadius = (typeof CORNER_RADII)[number];

/** Matches `--radius` in src/index.css. */
export const DEFAULT_CORNER_RADIUS: CornerRadius = '0.625rem';

export const CORNER_RADIUS_LABELS: Record<CornerRadius, string> = {
  '0.375rem': 'Sharp (6 px)',
  '0.625rem': 'Standard (10 px)',
  '0.75rem': 'Rounded (12 px)',
  '1rem': 'Soft (16 px)',
};

export const CORNER_RADIUS_OPTIONS: Option[] = CORNER_RADII.map((radius) => ({
  value: radius,
  label: CORNER_RADIUS_LABELS[radius],
}));

export const LOGIN_VARIANTS = ['split', 'centered'] as const satisfies readonly LoginVariant[];

export const LOGIN_VARIANT_META: Record<LoginVariant, { label: string; description: string }> = {
  split: { label: 'Split', description: 'Sign-in form beside a rotating product showcase' },
  centered: { label: 'Centred', description: 'A single card in the middle of the page' },
};

export const SSO_PROVIDERS = [
  'microsoft',
  'google',
  'saml',
] as const satisfies readonly SsoProviderKey[];

export const SSO_PROVIDER_META: Record<SsoProviderKey, { label: string; description: string }> = {
  microsoft: { label: 'Microsoft Entra ID', description: 'Continue with Microsoft' },
  google: { label: 'Google Workspace', description: 'Continue with Google' },
  saml: { label: 'SAML single sign-on', description: 'Okta, OneLogin, JumpCloud and others' },
};

export const BRAND_ASSET_SLOTS = ['logoLight', 'logoMark', 'favicon'] as const;
export type BrandAssetSlot = (typeof BRAND_ASSET_SLOTS)[number];

export const BRAND_ASSET_META: Record<
  BrandAssetSlot,
  { label: string; hint: string; accept: string }
> = {
  logoLight: {
    label: 'Full logo',
    hint: 'Login page and expanded sidebar. PNG or SVG, transparent, at least 320 × 80.',
    accept: 'image/png,image/svg+xml,image/webp,image/jpeg',
  },
  logoMark: {
    label: 'Logo mark',
    hint: 'Collapsed sidebar and mobile header. Square, at least 128 × 128.',
    accept: 'image/png,image/svg+xml,image/webp',
  },
  favicon: {
    label: 'Favicon',
    hint: 'Browser tab icon. Square PNG, SVG or ICO, 32 × 32 or larger.',
    accept: 'image/png,image/svg+xml,image/x-icon,image/vnd.microsoft.icon',
  },
};

export const BRANDING_LIMITS = {
  companyNameMax: 80,
  productNameMax: 30,
  taglineMax: 90,
  assetMaxBytes: 1024 * 1024,
} as const;

/** WCAG AA contrast for normal text on the primary colour. */
export const MIN_TEXT_CONTRAST = 4.5;

export const PREVIEW_MODES = ['APP', 'LOGIN'] as const;
export type PreviewMode = (typeof PREVIEW_MODES)[number];

export const PREVIEW_MODE_LABELS: Record<PreviewMode, string> = {
  APP: 'App',
  LOGIN: 'Sign-in page',
};
