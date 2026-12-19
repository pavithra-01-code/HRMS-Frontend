export const ACCENT_COLORS = [
  { value: 'brand', label: 'Company', hue: 277, chroma: 1 },
  { value: 'blue', label: 'Blue', hue: 255, chroma: 0.95 },
  { value: 'teal', label: 'Teal', hue: 192, chroma: 0.6 },
  { value: 'green', label: 'Green', hue: 152, chroma: 0.72 },
  { value: 'amber', label: 'Amber', hue: 58, chroma: 0.78 },
  { value: 'rose', label: 'Rose', hue: 12, chroma: 0.95 },
  { value: 'violet', label: 'Violet', hue: 305, chroma: 1 },
] as const;
export type AccentColor = (typeof ACCENT_COLORS)[number]['value'];

export const TEXT_SIZES = [
  { value: 'sm', label: 'Small', scale: '93.75%' },
  { value: 'md', label: 'Default', scale: '' },
  { value: 'lg', label: 'Large', scale: '106.25%' },
] as const;
export type TextSize = (typeof TEXT_SIZES)[number]['value'];

export const CORNER_STYLES = [
  { value: 'brand', label: 'Default', radius: '' },
  { value: 'sharp', label: 'Sharp', radius: '0.25rem' },
  { value: 'round', label: 'Round', radius: '1rem' },
] as const;
export type CornerStyle = (typeof CORNER_STYLES)[number]['value'];

/** Tokens in src/index.css that carry the accent hue. Cleared when the company colour is used. */
export const ACCENT_TOKENS = [
  'primary',
  'gradient-from',
  'gradient-to',
  'secondary',
  'accent',
  'accent-foreground',
  'ring',
  'chart-1',
  'sidebar-primary',
  'sidebar-ring',
] as const;

type AccentToken = (typeof ACCENT_TOKENS)[number];

const colour = (lightness: number, chroma: number, hue: number, alpha?: string) =>
  `oklch(${lightness} ${chroma.toFixed(3)} ${hue}${alpha ? ` / ${alpha}` : ''})`;

/** The accent tokens for a personal colour, or null to keep the company branding. */
export function accentTokens(
  accent: AccentColor,
  theme: 'light' | 'dark',
): Record<AccentToken, string> | null {
  if (accent === 'brand') return null;
  const option = ACCENT_COLORS.find((item) => item.value === accent);
  if (!option) return null;
  const { hue, chroma: scale } = option;
  const c = (value: number) => value * scale;

  if (theme === 'dark') {
    const primary = colour(0.68, c(0.17), hue);
    return {
      primary,
      'gradient-from': colour(0.72, c(0.16), hue),
      'gradient-to': colour(0.62, c(0.19), hue),
      secondary: colour(0.25, 0.015, hue),
      accent: colour(0.66, c(0.18), hue, '14%'),
      'accent-foreground': colour(0.82, c(0.1), hue),
      ring: primary,
      'chart-1': primary,
      'sidebar-primary': primary,
      'sidebar-ring': primary,
    };
  }
  const primary = colour(0.56, c(0.21), hue);
  return {
    primary,
    'gradient-from': colour(0.6, c(0.2), hue),
    'gradient-to': colour(0.52, c(0.22), hue),
    secondary: colour(0.965, 0.006, hue),
    accent: colour(0.95, c(0.03), hue),
    'accent-foreground': colour(0.45, c(0.2), hue),
    ring: primary,
    'chart-1': primary,
    'sidebar-primary': primary,
    'sidebar-ring': primary,
  };
}

/** Swatch colour for the picker, in light theme. */
export function accentSwatch(accent: AccentColor) {
  const option = ACCENT_COLORS.find((item) => item.value === accent);
  return option ? colour(0.56, 0.21 * option.chroma, option.hue) : 'var(--primary)';
}
