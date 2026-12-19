import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

/** Compact pill track for DataTable toolbar left (page-local views / filters). */
export function ToolbarSegmentedControl({
  children,
  className,
  'aria-label': ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  'aria-label'?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1', className)}
    >
      {children}
    </div>
  );
}

export function ToolbarSegmentedItem({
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
