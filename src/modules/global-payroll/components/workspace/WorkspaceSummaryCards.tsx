import type { LucideIcon } from 'lucide-react';

import { cn } from '@/utils/cn';

export type WorkspaceSummaryCardItem = {
  key: string;
  label: string;
  value: string | number;
  icon?: LucideIcon;
  /** `primary` follows Personalise gold / accent token. */
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'info';
};

const TONE_STYLES: Record<
  NonNullable<WorkspaceSummaryCardItem['tone']>,
  { card: string; icon: string }
> = {
  default: {
    card: 'border-border/70 bg-card',
    icon: 'bg-muted text-muted-foreground',
  },
  primary: {
    card: 'border-primary/40 bg-primary/10',
    icon: 'bg-primary/15 text-primary',
  },
  success: {
    card: 'border-success/40 bg-success/10',
    icon: 'bg-success/15 text-success',
  },
  warning: {
    card: 'border-warning/40 bg-warning/10',
    icon: 'bg-warning/15 text-warning',
  },
  info: {
    card: 'border-info/40 bg-info/10',
    icon: 'bg-info/15 text-info',
  },
};

interface WorkspaceSummaryCardsProps {
  items: WorkspaceSummaryCardItem[];
  className?: string;
}

/** Compact KPI strip matching reference summary cards. */
export function WorkspaceSummaryCards({ items, className }: WorkspaceSummaryCardsProps) {
  return (
    <div
      className={cn(
        'grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5',
        className,
      )}
    >
      {items.map((item) => {
        const tone = TONE_STYLES[item.tone ?? 'default'];
        const Icon = item.icon;
        return (
          <div
            key={item.key}
            className={cn(
              'flex items-center gap-3 rounded-xl border px-3 py-2.5 shadow-sm',
              tone.card,
            )}
          >
            {Icon ? (
              <span
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                  tone.icon,
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
            ) : null}
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {item.label}
              </p>
              <p className="truncate text-lg font-semibold tabular-nums text-foreground">
                {item.value}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
