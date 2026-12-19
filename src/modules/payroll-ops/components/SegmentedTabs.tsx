import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

/** Module workspace–style pill track used across payroll page tabs. */
export function SegmentedTabList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn('inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1', className)}
      role="tablist"
    >
      {children}
    </div>
  );
}

export function SegmentedTabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={cn(
        'cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground',
        active && 'bg-primary/12 font-semibold text-primary shadow-sm',
      )}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
