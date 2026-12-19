import { ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { useMemo, useState, type ReactNode } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { toneStyle, type AccentTone } from '@/components/common/tones';
import { cn } from '@/utils/cn';

export type DashboardFeedItem = {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: string;
  badgeTone?: StatusTone;
  href?: string;
  onClick?: () => void;
  icon?: LucideIcon;
  iconTone?: AccentTone;
  avatar?: ReactNode;
  trailing?: ReactNode;
};

export type DashboardFeedFilter = {
  id: string;
  label: string;
  match: (item: DashboardFeedItem) => boolean;
};

export function DashboardFeed({
  items,
  emptyTitle,
  emptyHint,
  actionLabel = 'Open',
  filters,
}: {
  items: DashboardFeedItem[];
  emptyTitle: string;
  emptyHint?: string;
  actionLabel?: string;
  filters?: DashboardFeedFilter[];
}) {
  const [filter, setFilter] = useState(filters?.[0]?.id ?? 'all');
  const visible = useMemo(() => {
    const selected = filters?.find((option) => option.id === filter);
    return selected ? items.filter(selected.match) : items;
  }, [filter, filters, items]);

  return (
    <div className="space-y-3">
      {filters && filters.length > 1 ? (
        <div
          className="inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1"
          role="tablist"
          aria-label="Filter list"
        >
          {filters.map((option) => {
            const count = items.filter(option.match).length;
            const active = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'bg-primary/12 font-semibold text-primary shadow-sm'
                    : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                )}
                onClick={() => setFilter(option.id)}
              >
                {option.label}
                <span className="ml-1 tabular-nums opacity-80">{count}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
          <p className="text-sm font-medium text-muted-foreground">{emptyTitle}</p>
          {emptyHint ? <p className="mt-1 text-xs text-muted-foreground/80">{emptyHint}</p> : null}
        </div>
      ) : (
        <ul className="space-y-2">
          {visible.map((item) => {
            const Icon = item.icon;
            const body = (
              <>
                {item.avatar ??
                  (Icon ? (
                    <span
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-xl',
                        toneStyle(item.iconTone ?? 'primary').soft,
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </span>
                  ) : null)}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.title}</p>
                  {item.subtitle ? (
                    <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{item.subtitle}</p>
                  ) : null}
                  {item.meta ? (
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.meta}</p>
                  ) : null}
                </div>
                {item.badge ? (
                  <StatusBadge
                    label={item.badge}
                    tone={item.badgeTone ?? 'neutral'}
                    className="shrink-0"
                  />
                ) : null}
                {item.trailing}
                {item.href && !item.trailing ? (
                  <span className="hidden items-center gap-0.5 text-xs font-semibold text-primary sm:inline-flex">
                    {actionLabel}
                    <ChevronRight className="size-3.5" aria-hidden />
                  </span>
                ) : null}
              </>
            );

            const rowClass =
              'flex flex-wrap items-center gap-3 rounded-xl border bg-card/40 px-3 py-2.5 text-left transition-colors';
            const interactiveClass = 'hover:border-primary/25 hover:bg-accent/40';

            return (
              <li key={item.id}>
                {item.href ? (
                  <Link to={item.href} className={cn(rowClass, interactiveClass)}>
                    {body}
                  </Link>
                ) : item.onClick ? (
                  <button type="button" className={cn('w-full', rowClass, interactiveClass)} onClick={item.onClick}>
                    {body}
                  </button>
                ) : (
                  <div className={rowClass}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
