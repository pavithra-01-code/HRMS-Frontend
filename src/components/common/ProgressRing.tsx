import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

/** r = 100 / 2π, so the circumference is 100 and the dash length is the percentage. */
const RADIUS = 15.9155;

interface ProgressRingProps {
  /** 0–100; values outside are clamped. */
  value: number;
  label: string;
  /** Stroke colour of the filled arc. */
  indicatorClassName?: string;
  /** Sets the size, e.g. `size-10`. */
  className?: string;
  /** Shown in the middle of the ring. */
  children?: ReactNode;
}

export function ProgressRing({
  value,
  label,
  indicatorClassName = 'stroke-primary',
  className,
  children,
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      className={cn('relative size-10 shrink-0', className)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r={RADIUS} fill="none" strokeWidth="3.5" className="stroke-muted" />
        {clamped > 0 && (
          <circle
            cx="18"
            cy="18"
            r={RADIUS}
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={`${clamped} 100`}
            data-slot="progress-ring-indicator"
            className={cn('transition-[stroke-dasharray] duration-500', indicatorClassName)}
          />
        )}
      </svg>
      {children && (
        <span className="absolute inset-0 flex items-center justify-center">{children}</span>
      )}
    </div>
  );
}
