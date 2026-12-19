import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { ProgressRing } from './ProgressRing';

/** Ring strokes for the fill classes tables already pass to bars. */
const STROKES: Record<string, string> = {
  'bg-primary': 'stroke-primary',
  'bg-brand-gradient': 'stroke-primary',
  'bg-success': 'stroke-success',
  'bg-warning': 'stroke-warning',
  'bg-info': 'stroke-info',
  'bg-destructive': 'stroke-destructive',
  'bg-violet': 'stroke-violet',
  'bg-muted-foreground': 'stroke-muted-foreground',
};

interface ProgressCellProps {
  /** 0–100; values outside are clamped. */
  value: number;
  label: string;
  /** Fill colour as a `bg-*` token, e.g. from `TONE_STYLES[tone].solid`. */
  fillClassName?: string;
  /** Text in the middle of the ring; defaults to the percentage. */
  center?: ReactNode;
  /** Notes beside the ring, e.g. "3 of 5 signed". */
  children?: ReactNode;
  className?: string;
}

/** The one progress display for table cells: a ring with the figure inside. */
export function ProgressCell({
  value,
  label,
  fillClassName = 'bg-primary',
  center,
  children,
  className,
}: ProgressCellProps) {
  const percent = Math.round(Math.min(100, Math.max(0, value)));
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2.5', className)}>
      <ProgressRing
        value={percent}
        label={label}
        className="size-10"
        indicatorClassName={STROKES[fillClassName] ?? 'stroke-primary'}
      >
        <span className="text-[10px] font-semibold tabular-nums">{center ?? `${percent}%`}</span>
      </ProgressRing>
      {children !== undefined && (
        <span className="min-w-0 text-xs text-muted-foreground">{children}</span>
      )}
    </span>
  );
}
