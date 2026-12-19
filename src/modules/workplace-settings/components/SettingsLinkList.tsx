import { ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

import { cn } from '@/utils/cn';

export interface SettingsLinkItem {
  title: string;
  description: string;
  to: string;
  icon?: LucideIcon;
}

export function SettingsLinkList({
  items,
  className,
}: {
  items: readonly SettingsLinkItem[];
  className?: string;
}) {
  return (
    <ul className={cn('divide-y overflow-hidden rounded-xl border bg-card', className)}>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.to}>
            <Link
              to={item.to}
              className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent/50"
            >
              {Icon ? (
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{item.title}</span>
                <span className="block text-xs text-muted-foreground">{item.description}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
