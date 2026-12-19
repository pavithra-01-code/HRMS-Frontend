import { cn } from '@/utils/cn';

interface CircularProgressProps {
  /** 0–100, calculated by the caller. */
  value: number;
  label?: string;
  className?: string;
}

/** Ring that shows how much of a form or flow is complete. */
export function CircularProgress({ value, label = 'Complete', className }: CircularProgressProps) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div
      className={cn('flex flex-col items-center gap-1', className)}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${percent}% ${label}`}
    >
      <svg viewBox="0 0 72 72" className="size-20" aria-hidden>
        <circle cx="36" cy="36" r={radius} className="fill-none stroke-muted" strokeWidth="6" />
        <circle
          cx="36"
          cy="36"
          r={radius}
          className="fill-none stroke-primary"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 36 36)"
        />
        <text
          x="36"
          y="38"
          textAnchor="middle"
          className="fill-foreground text-[13px] font-semibold"
        >
          {percent}%
        </text>
      </svg>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
