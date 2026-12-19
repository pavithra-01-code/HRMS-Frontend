import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

export interface DetailItem {
  label: string;
  value: ReactNode;
}

/** Label / value pairs in a responsive two-column grid. */
export function DetailList({ items, className }: { items: DetailItem[]; className?: string }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-4 sm:grid-cols-2', className)}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="truncate text-sm font-medium">{item.value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
