import type { LucideIcon } from 'lucide-react';

import { TONE_STYLES, type AccentTone } from '@/components/common/tones';
import { cn } from '@/utils/cn';

export interface SummaryItem {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: AccentTone;
}

/** A compact row of headline settings, lighter than a KPI grid. */
export function SummaryStrip({ items, className }: { items: SummaryItem[]; className?: string }) {
  return (
    <dl
      className={cn(
        'grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border shadow-xs min-[420px]:grid-cols-2 xl:grid-cols-4',
        className,
      )}
    >
      {items.map(({ label, value, hint, icon: Icon, tone = 'primary' }) => (
        <div key={label} className="flex min-w-0 items-center gap-3 bg-card px-4 py-3">
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-lg',
              TONE_STYLES[tone].soft,
            )}
          >
            <Icon className="size-[18px]" aria-hidden />
          </span>
          <div className="min-w-0">
            <dt className="truncate text-xs text-muted-foreground">{label}</dt>
            <dd className="truncate text-sm font-semibold">{value}</dd>
            {hint && <dd className="truncate text-xs text-muted-foreground">{hint}</dd>}
          </div>
        </div>
      ))}
    </dl>
  );
}
