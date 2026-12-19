import type { StatusTone } from './StatusBadge';

/** Categorical accents built on theme tokens, for icon chips, dots, bars and sparklines. */
export const ACCENT_TONES = [
  'primary',
  'success',
  'warning',
  'info',
  'danger',
  'violet',
  'neutral',
] as const;
export type AccentTone = (typeof ACCENT_TONES)[number];

interface ToneStyle {
  /** CSS colour, for charts and inline styles. */
  color: string;
  /** Tinted background with matching text, for chips and pills. */
  soft: string;
  /** Solid fill, for dots and bars. */
  solid: string;
}

export const TONE_STYLES: Record<AccentTone, ToneStyle> = {
  primary: { color: 'var(--primary)', soft: 'bg-primary/12 text-primary', solid: 'bg-primary' },
  success: { color: 'var(--success)', soft: 'bg-success/12 text-success', solid: 'bg-success' },
  warning: { color: 'var(--warning)', soft: 'bg-warning/15 text-warning', solid: 'bg-warning' },
  info: { color: 'var(--info)', soft: 'bg-info/12 text-info', solid: 'bg-info' },
  danger: {
    color: 'var(--destructive)',
    soft: 'bg-destructive/12 text-destructive',
    solid: 'bg-destructive',
  },
  violet: { color: 'var(--violet)', soft: 'bg-violet/12 text-violet', solid: 'bg-violet' },
  neutral: {
    color: 'var(--muted-foreground)',
    soft: 'bg-muted text-muted-foreground',
    solid: 'bg-muted-foreground',
  },
};

/** Border + wash + label colour for the shared MetricCard template. */
export type MetricToneStyle = {
  shell: string;
  label: string;
  chip: string;
};

export const METRIC_TONE_STYLES: Record<AccentTone, MetricToneStyle> = {
  primary: {
    shell: 'border-primary/40 bg-primary/10',
    label: 'text-primary',
    chip: 'bg-primary/15 text-primary',
  },
  success: {
    shell: 'border-success/40 bg-success/10',
    label: 'text-success',
    chip: 'bg-success/15 text-success',
  },
  warning: {
    shell: 'border-warning/40 bg-warning/10',
    label: 'text-warning',
    chip: 'bg-warning/15 text-warning',
  },
  info: {
    shell: 'border-info/40 bg-info/10',
    label: 'text-info',
    chip: 'bg-info/15 text-info',
  },
  danger: {
    shell: 'border-destructive/40 bg-destructive/10',
    label: 'text-destructive',
    chip: 'bg-destructive/15 text-destructive',
  },
  violet: {
    shell: 'border-violet/40 bg-violet/10',
    label: 'text-violet',
    chip: 'bg-violet/15 text-violet',
  },
  neutral: {
    shell: 'border-border/70 bg-muted/40',
    label: 'text-muted-foreground',
    chip: 'bg-muted text-muted-foreground',
  },
};

export function metricToneStyle(tone?: string): MetricToneStyle {
  if (tone && tone in METRIC_TONE_STYLES) return METRIC_TONE_STYLES[tone as AccentTone];
  return METRIC_TONE_STYLES.info;
}

/** Safe lookup when tone comes from status labels or demo data (avoids `.soft` on undefined). */
export function toneStyle(tone?: string): ToneStyle {
  if (tone && tone in TONE_STYLES) return TONE_STYLES[tone as AccentTone];
  return TONE_STYLES.primary;
}

/** Solid fill per status tone, for bars and dots that go with a StatusBadge. */
export const STATUS_TONE_FILL: Record<StatusTone, string> = {
  neutral: 'bg-muted-foreground',
  success: 'bg-success',
  warning: 'bg-warning',
  info: 'bg-info',
  danger: 'bg-destructive',
  primary: 'bg-primary',
  violet: 'bg-violet',
};

/** Cycles through the tones by position. */
export const toneAt = (index: number): AccentTone =>
  ACCENT_TONES[index % ACCENT_TONES.length] ?? 'primary';

/** Tones for categories (departments, leave types); red and amber are kept for real problems. */
const CATEGORY_TONES: readonly AccentTone[] = ['primary', 'success', 'violet', 'info'];

/** The same tone for the same key everywhere, e.g. a department in the sidebar and a table. */
export function toneFor(key: string): AccentTone {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return CATEGORY_TONES[Math.abs(hash) % CATEGORY_TONES.length] ?? 'primary';
}
