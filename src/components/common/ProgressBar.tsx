import { cn } from '@/utils/cn';

interface ProgressBarProps {
  /** 0–100; values outside are clamped. */
  value: number;
  label: string;
  /** Fill colour; defaults to the brand gradient. */
  barClassName?: string;
  className?: string;
  /** Smallest visible fill, so tiny shares still show. */
  minVisible?: number;
}

export function ProgressBar({
  value,
  label,
  barClassName = 'bg-brand-gradient',
  className,
  minVisible = 0,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      className={cn('h-2 overflow-hidden rounded-full bg-muted', className)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn('h-full rounded-full', barClassName)}
        style={{ width: `${clamped > 0 ? Math.max(clamped, minVisible) : 0}%` }}
      />
    </div>
  );
}
