import type { CSSProperties } from 'react';

import { THEME_PRESET_KEYS, THEME_PRESETS, type ThemeTokens } from '@/client/themes';
import type { DeepPartial } from '@/types/common/common.types';

import { CORNER_RADII, THEME_PRESET_PRIMARY } from '../constants/branding.constants';
import type { BrandAsset, BrandingSettings } from '../types/branding.types';

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const LIGHT_TEXT = '#FFFFFF';
const DARK_TEXT = '#0F172A';

/** "#4f46e5", "4F46E5" or "#abc" become "#4F46E5" / "#AABBCC"; anything else is null. */
export function normalizeHex(value: string): string | null {
  const match = HEX_PATTERN.exec(value.trim());
  if (!match?.[1]) return null;
  const digits =
    match[1].length === 3
      ? match[1]
          .split('')
          .map((digit) => digit + digit)
          .join('')
      : match[1];
  return `#${digits.toUpperCase()}`;
}

function toRgb(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex) ?? '#000000';
  return [1, 3, 5].map((start) => parseInt(normalized.slice(start, start + 2), 16)) as [
    number,
    number,
    number,
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colours, 1 to 21, to one decimal. */
export function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort(
    (a, b) => b - a,
  ) as [number, number];
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 10) / 10;
}

/** White or near-black, whichever reads better on `background`. */
export function readableTextColor(background: string): string {
  return contrastRatio(background, LIGHT_TEXT) >= contrastRatio(background, DARK_TEXT)
    ? LIGHT_TEXT
    : DARK_TEXT;
}

/** Blends `hex` towards `target` by `amount` (0 to 1). */
export function mixHex(hex: string, target: string, amount: number): string {
  const from = toRgb(hex);
  const to = toRgb(target);
  const mixed = from.map((channel, index) =>
    Math.round(channel + ((to[index] ?? channel) - channel) * amount),
  );
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** The light-mode theme tokens the settings produce: the preset, then the chosen primary colour. */
export function brandingTokens({
  theme,
  primaryColor,
}: Pick<BrandingSettings, 'theme' | 'primaryColor'>): ThemeTokens {
  const primary = normalizeHex(primaryColor) ?? THEME_PRESET_PRIMARY[theme];
  const onPrimary = readableTextColor(primary);
  return {
    ...THEME_PRESETS[theme].light,
    primary,
    'primary-foreground': onPrimary,
    'gradient-from': mixHex(primary, LIGHT_TEXT, 0.12),
    'gradient-to': mixHex(primary, '#000000', 0.1),
    ring: primary,
    'chart-1': primary,
    'sidebar-primary': primary,
    'sidebar-primary-foreground': onPrimary,
    'sidebar-ring': primary,
  };
}

/** CSS variables for an element that previews the settings without touching the live theme. */
export function previewStyle(
  settings: Pick<BrandingSettings, 'theme' | 'primaryColor' | 'radius'>,
) {
  const variables = Object.fromEntries(
    Object.entries(brandingTokens(settings)).map(([token, value]) => [`--${token}`, value]),
  );
  return { ...variables, '--radius': settings.radius } as CSSProperties;
}

/** Fills what a half-edited form leaves out (cleared text, missing assets) so it can be previewed. */
export function settingsFromForm(
  values: DeepPartial<BrandingSettings>,
  base: BrandingSettings,
): BrandingSettings {
  const asset = (value: DeepPartial<BrandAsset> | undefined, fallback: BrandAsset): BrandAsset =>
    value?.url ? { url: value.url, fileName: value.fileName } : fallback;
  return {
    companyName: values.companyName ?? '',
    productName: values.productName ?? '',
    logoLight: asset(values.logoLight, base.logoLight),
    logoMark: asset(values.logoMark, base.logoMark),
    favicon: asset(values.favicon, base.favicon),
    theme: THEME_PRESET_KEYS.find((key) => key === values.theme) ?? base.theme,
    primaryColor: values.primaryColor ?? base.primaryColor,
    radius: CORNER_RADII.find((radius) => radius === values.radius) ?? base.radius,
    login: {
      variant: values.login?.variant ?? base.login.variant,
      tagline: values.login?.tagline,
      ssoProviders: values.login?.ssoProviders ?? base.login.ssoProviders,
    },
  };
}

const sameProviders = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();

/** Human labels for what differs between two branding settings, in form order. */
export function brandingChanges(before: BrandingSettings, after: BrandingSettings): string[] {
  const checks: Array<[string, boolean]> = [
    ['Company name', before.companyName.trim() !== after.companyName.trim()],
    ['Product name', before.productName.trim() !== after.productName.trim()],
    ['Primary colour', normalizeHex(before.primaryColor) !== normalizeHex(after.primaryColor)],
    ['Theme preset', before.theme !== after.theme],
    ['Corner radius', before.radius !== after.radius],
    ['Full logo', before.logoLight.url !== after.logoLight.url],
    ['Logo mark', before.logoMark.url !== after.logoMark.url],
    ['Favicon', before.favicon.url !== after.favicon.url],
    ['Login layout', before.login.variant !== after.login.variant],
    ['Login tagline', (before.login.tagline ?? '').trim() !== (after.login.tagline ?? '').trim()],
    ['Single sign-on', !sameProviders(before.login.ssoProviders, after.login.ssoProviders)],
  ];
  return checks.filter(([, changed]) => changed).map(([label]) => label);
}

/** "Primary colour, Full logo and 2 more". */
export function summarizeChanges(labels: readonly string[], shown = 3): string {
  if (labels.length === 0) return 'No changes';
  if (labels.length <= shown) {
    return labels.length === 1
      ? (labels[0] ?? '')
      : `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
  }
  return `${labels.slice(0, shown).join(', ')} and ${labels.length - shown} more`;
}
