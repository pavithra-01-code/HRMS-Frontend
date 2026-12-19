import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { metricToneStyle, type AccentTone } from './tones';

export type MetricTone = AccentTone | 'blue' | 'amber' | 'violet' | 'green' | 'rose' | 'red' | 'slate';

const LEGACY_TONE: Record<string, AccentTone> = {
  blue: 'info',
  amber: 'warning',
  violet: 'violet',
  green: 'success',
  rose: 'danger',
  red: 'danger',
  slate: 'neutral',
};

export function resolveMetricTone(tone?: MetricTone | string): AccentTone {
  if (!tone) return 'info';
  if (tone in LEGACY_TONE) return LEGACY_TONE[tone]!;
  return (tone as AccentTone) || 'info';
}

export type MetricCardProps = {
  label: string;
  value: ReactNode;
  /** Bottom caption (template “In selected runs” / “Earnings”). */
  note?: ReactNode;
  /** Alias for note — used by older KPI APIs. */
  footnote?: ReactNode;
  /** Alias for note — EmployeeSetup / config cards. */
  hint?: ReactNode;
  tone?: MetricTone;
  /** Accepted for call-site compatibility; not rendered (template has no icon chip). */
  icon?: LucideIcon | ReactNode;
  className?: string;
  /** Optional trailing control (trend badge, etc.). */
  action?: ReactNode;
  /** Extra content under the note (sparkline). */
  children?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
};

/**
 * Canonical HRMS metric tile:
 * coloured border · label (tone) · large value · note (tone).
 */
export function MetricCard({
  label,
  value,
  note,
  footnote,
  hint,
  tone = 'info',
  icon,
  className,
  action,
  children,
  onClick,
  disabled,
}: MetricCardProps) {
  const accent = resolveMetricTone(tone);
  const style = metricToneStyle(accent);
  const caption = note ?? footnote ?? hint;
  const interactive = Boolean(onClick) && !disabled;
  void icon;

  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className={cn('text-xs font-medium leading-snug', style.label)}>{label}</p>
        {action}
      </div>
      <p className="mt-1.5 min-w-0 text-2xl font-semibold leading-8 tracking-tight text-foreground tabular-nums">
        {value}
      </p>
      {caption ? <p className={cn('mt-1 text-xs leading-snug', style.label)}>{caption}</p> : null}
      {children}
    </>
  );

  const shell = cn(
    'h-full rounded-xl border px-4 py-3 text-left shadow-none transition-[border-color,filter]',
    style.shell,
    interactive &&
      'hover:border-primary/35 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    disabled && 'opacity-50',
    className,
  );

  if (interactive) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={shell}
        aria-label={`${label}: ${typeof value === 'string' || typeof value === 'number' ? value : label}`}
      >
        {body}
      </button>
    );
  }

  return <div className={shell}>{body}</div>;
}
