import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

import { cn } from '@/utils/cn';

interface TrendBadgeProps {
  /** Percentage change, e.g. 12.4 or -3.1. */
  change: number;
  /** When a rise is bad news (e.g. absences), colours are inverted. */
  invert?: boolean;
  className?: string;
}

export function TrendBadge({ change, invert = false, className }: TrendBadgeProps) {
  const rising = change >= 0;
  const good = rising !== invert;
  const Icon = rising ? ArrowUpRight : ArrowDownRight;

  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-0.5 rounded-full px-2 text-[11px] font-semibold tabular-nums',
        good ? 'bg-success/12 text-success' : 'bg-destructive/12 text-destructive',
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {rising ? '+' : ''}
      {Math.round(change)}%
    </span>
  );
}
