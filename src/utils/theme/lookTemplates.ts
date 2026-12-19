export const LOOK_TEMPLATES = [
  { value: 'company', label: 'Company', hint: 'Current product look' },
  { value: 'dark-glass-gold', label: 'Dark glass + gold', hint: 'Charcoal glass, gold highlights' },
  { value: 'gray-glass-gold', label: 'Gray glass + gold', hint: 'Soft graphite glass' },
  { value: 'black-glass-gold', label: 'Black glass + gold', hint: 'Deep black glass' },
  { value: 'custom', label: 'Custom', hint: 'Your gold, canvas and glass' },
] as const;

export type LookTemplate = (typeof LOOK_TEMPLATES)[number]['value'];

/**
 * Dark canvases a user can pick for the Custom look. Light vs dark itself is the Appearance
 * setting (Light / Dark / System), so 'light' is not offered here; it stays a valid LookCanvas
 * because it is the surface used whenever Appearance resolves to light.
 */
export const LOOK_CANVASES = [
  { value: 'dark', label: 'Dark' },
  { value: 'gray', label: 'Gray' },
  { value: 'black', label: 'Black' },
] as const;
export type LookCanvas = (typeof LOOK_CANVASES)[number]['value'] | 'light';

export const GLASS_STRENGTHS = [
  { value: 'soft', label: 'Soft', blur: '12px' },
  { value: 'medium', label: 'Medium', blur: '20px' },
  { value: 'strong', label: 'Strong', blur: '32px' },
] as const;
export type GlassStrength = (typeof GLASS_STRENGTHS)[number]['value'];

export type CustomLook = {
  canvas: LookCanvas;
  gold: string;
  glass: GlassStrength;
};

export const DEFAULT_GOLD = '#d4af37';

export const DEFAULT_CUSTOM_LOOK: CustomLook = {
  canvas: 'dark',
  gold: DEFAULT_GOLD,
  glass: 'medium',
};

export const LOOK_OVERRIDE_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'gradient-from',
  'gradient-to',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'border',
  'input',
  'ring',
  'chart-1',
  'sidebar',
  'sidebar-foreground',
  'sidebar-primary',
  'sidebar-primary-foreground',
  'sidebar-accent',
  'sidebar-accent-foreground',
  'sidebar-border',
  'sidebar-ring',
] as const;

export type LookTokenKey = (typeof LOOK_OVERRIDE_TOKENS)[number];

const SURFACE: Record<LookCanvas, Record<LookTokenKey, string>> = {
  dark: {
    background: 'oklch(0.16 0.018 260)',
    foreground: 'oklch(0.97 0.006 80)',
    card: 'oklch(0.24 0.016 260 / 0.94)',
    'card-foreground': 'oklch(0.97 0.006 80)',
    popover: 'oklch(0.21 0.016 260 / 0.94)',
    'popover-foreground': 'oklch(0.97 0.006 80)',
    primary: DEFAULT_GOLD,
    'primary-foreground': 'oklch(0.18 0.04 80)',
    'gradient-from': 'oklch(0.88 0.1 85)',
    'gradient-to': 'oklch(0.68 0.14 75)',
    secondary: 'oklch(0.28 0.016 260 / 0.7)',
    'secondary-foreground': 'oklch(0.97 0.006 80)',
    muted: 'oklch(0.28 0.014 260 / 0.65)',
    'muted-foreground': 'oklch(0.78 0.012 80)',
    accent: 'oklch(0.82 0.14 85 / 0.16)',
    'accent-foreground': 'oklch(0.9 0.1 85)',
    border: 'oklch(0.84 0.1 85 / 0.2)',
    input: 'oklch(0.84 0.1 85 / 0.22)',
    ring: DEFAULT_GOLD,
    'chart-1': DEFAULT_GOLD,
    sidebar: 'oklch(0.18 0.016 260 / 0.92)',
    'sidebar-foreground': 'oklch(0.96 0.006 80)',
    'sidebar-primary': DEFAULT_GOLD,
    'sidebar-primary-foreground': 'oklch(0.18 0.04 80)',
    'sidebar-accent': 'oklch(0.82 0.14 85 / 0.14)',
    'sidebar-accent-foreground': 'oklch(0.94 0.08 85)',
    'sidebar-border': 'oklch(0.84 0.1 85 / 0.16)',
    'sidebar-ring': DEFAULT_GOLD,
  },
  gray: {
    background: 'oklch(0.32 0.01 260)',
    foreground: 'oklch(0.98 0.006 80)',
    card: 'oklch(0.4 0.01 260 / 0.9)',
    'card-foreground': 'oklch(0.98 0.006 80)',
    popover: 'oklch(0.38 0.01 260 / 0.96)',
    'popover-foreground': 'oklch(0.98 0.006 80)',
    primary: DEFAULT_GOLD,
    'primary-foreground': 'oklch(0.18 0.04 80)',
    'gradient-from': 'oklch(0.88 0.1 85)',
    'gradient-to': 'oklch(0.68 0.14 75)',
    secondary: 'oklch(0.42 0.01 260 / 0.72)',
    'secondary-foreground': 'oklch(0.98 0.006 80)',
    muted: 'oklch(0.42 0.01 260 / 0.68)',
    'muted-foreground': 'oklch(0.8 0.012 80)',
    accent: 'oklch(0.82 0.14 85 / 0.16)',
    'accent-foreground': 'oklch(0.92 0.08 85)',
    border: 'oklch(0.9 0.08 85 / 0.22)',
    input: 'oklch(0.9 0.08 85 / 0.24)',
    ring: DEFAULT_GOLD,
    'chart-1': DEFAULT_GOLD,
    sidebar: 'oklch(0.3 0.01 260 / 0.94)',
    'sidebar-foreground': 'oklch(0.97 0.006 80)',
    'sidebar-primary': DEFAULT_GOLD,
    'sidebar-primary-foreground': 'oklch(0.18 0.04 80)',
    'sidebar-accent': 'oklch(0.82 0.14 85 / 0.14)',
    'sidebar-accent-foreground': 'oklch(0.95 0.08 85)',
    'sidebar-border': 'oklch(0.9 0.08 85 / 0.18)',
    'sidebar-ring': DEFAULT_GOLD,
  },
  black: {
    background: 'oklch(0.08 0.006 260)',
    foreground: 'oklch(0.97 0.006 80)',
    card: 'oklch(0.19 0.01 260 / 0.96)',
    'card-foreground': 'oklch(0.97 0.006 80)',
    popover: 'oklch(0.17 0.01 260 / 0.98)',
    'popover-foreground': 'oklch(0.97 0.006 80)',
    primary: DEFAULT_GOLD,
    'primary-foreground': 'oklch(0.16 0.04 80)',
    'gradient-from': 'oklch(0.88 0.1 85)',
    'gradient-to': 'oklch(0.66 0.14 75)',
    secondary: 'oklch(0.2 0.01 260 / 0.72)',
    'secondary-foreground': 'oklch(0.97 0.006 80)',
    muted: 'oklch(0.2 0.01 260 / 0.68)',
    'muted-foreground': 'oklch(0.76 0.012 80)',
    accent: 'oklch(0.82 0.14 85 / 0.14)',
    'accent-foreground': 'oklch(0.9 0.1 85)',
    border: 'oklch(0.84 0.1 85 / 0.18)',
    input: 'oklch(0.84 0.1 85 / 0.2)',
    ring: DEFAULT_GOLD,
    'chart-1': DEFAULT_GOLD,
    sidebar: 'oklch(0.11 0.008 260 / 0.94)',
    'sidebar-foreground': 'oklch(0.96 0.006 80)',
    'sidebar-primary': DEFAULT_GOLD,
    'sidebar-primary-foreground': 'oklch(0.16 0.04 80)',
    'sidebar-accent': 'oklch(0.82 0.14 85 / 0.12)',
    'sidebar-accent-foreground': 'oklch(0.94 0.08 85)',
    'sidebar-border': 'oklch(0.84 0.1 85 / 0.14)',
    'sidebar-ring': DEFAULT_GOLD,
  },
  light: {
    background: 'oklch(0.94 0.018 85)',
    foreground: 'oklch(0.2 0.03 80)',
    card: 'oklch(1 0 0 / 0.92)',
    'card-foreground': 'oklch(0.2 0.03 80)',
    popover: 'oklch(1 0 0 / 0.96)',
    'popover-foreground': 'oklch(0.2 0.03 80)',
    primary: DEFAULT_GOLD,
    'primary-foreground': 'oklch(0.16 0.04 80)',
    'gradient-from': 'oklch(0.86 0.12 85)',
    'gradient-to': 'oklch(0.7 0.14 75)',
    secondary: 'oklch(0.96 0.02 85 / 0.7)',
    'secondary-foreground': 'oklch(0.2 0.03 80)',
    muted: 'oklch(0.93 0.02 85 / 0.65)',
    'muted-foreground': 'oklch(0.45 0.03 80)',
    accent: 'oklch(0.82 0.14 85 / 0.16)',
    'accent-foreground': 'oklch(0.38 0.08 80)',
    border: 'oklch(0.72 0.1 85 / 0.28)',
    input: 'oklch(0.72 0.1 85 / 0.3)',
    ring: DEFAULT_GOLD,
    'chart-1': DEFAULT_GOLD,
    sidebar: 'oklch(0.97 0.015 85 / 0.62)',
    'sidebar-foreground': 'oklch(0.22 0.03 80)',
    'sidebar-primary': DEFAULT_GOLD,
    'sidebar-primary-foreground': 'oklch(0.16 0.04 80)',
    'sidebar-accent': 'oklch(0.82 0.14 85 / 0.14)',
    'sidebar-accent-foreground': 'oklch(0.28 0.06 80)',
    'sidebar-border': 'oklch(0.72 0.1 85 / 0.22)',
    'sidebar-ring': DEFAULT_GOLD,
  },
};

export function isGlassLook(look: LookTemplate) {
  return look !== 'company';
}

export function isValidGoldHex(value: string) {
  return /^#([0-9a-fA-F]{6})$/.test(value.trim());
}

/**
 * Surface for a glass look. The Appearance setting decides light vs dark; the look only picks
 * which dark shade to use. A Custom look saved with the old 'light' canvas falls back to 'dark'.
 */
export function canvasForLook(
  look: LookTemplate,
  custom: CustomLook,
  theme: 'light' | 'dark' = 'dark',
): LookCanvas {
  if (theme === 'light') return 'light';
  if (look === 'gray-glass-gold') return 'gray';
  if (look === 'black-glass-gold') return 'black';
  if (look === 'custom') return custom.canvas === 'light' ? 'dark' : custom.canvas;
  return 'dark';
}

export function goldForLook(look: LookTemplate, custom: CustomLook) {
  if (look === 'custom' && isValidGoldHex(custom.gold)) return custom.gold.trim();
  return DEFAULT_GOLD;
}

export function glassBlurForLook(look: LookTemplate, custom: CustomLook) {
  if (look === 'custom') {
    return GLASS_STRENGTHS.find((item) => item.value === custom.glass)?.blur ?? '20px';
  }
  return '20px';
}

export function lookTokens(
  look: LookTemplate,
  custom: CustomLook,
  theme: 'light' | 'dark' = 'dark',
): Record<LookTokenKey, string> | null {
  if (!isGlassLook(look)) return null;
  const surface = SURFACE[canvasForLook(look, custom, theme)];
  const gold = goldForLook(look, custom);
  return {
    ...surface,
    primary: gold,
    ring: gold,
    'chart-1': gold,
    'sidebar-primary': gold,
    'sidebar-ring': gold,
    'gradient-from': `color-mix(in oklch, ${gold} 78%, white)`,
    'gradient-to': `color-mix(in oklch, ${gold} 82%, black)`,
    accent: `color-mix(in oklch, ${gold} 18%, transparent)`,
    'sidebar-accent': `color-mix(in oklch, ${gold} 16%, transparent)`,
  };
}
