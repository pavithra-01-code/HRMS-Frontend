import type { ReactNode } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { dashTile } from '@/roles/common/dashboardSurfaces';
import { cn } from '@/utils/cn';

interface ContentPanelProps {
  /** Optional panel title (e.g. "Employees", "Leave requests"). */
  title?: string;
  /** Right-side actions in the panel header. */
  action?: ReactNode;
  /** Search / filters row under the title. */
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  /** When true, tables sit flush to the panel edges. Default true. */
  flushTable?: boolean;
}

/**
 * Standard content panel for list/table pages — one card, one toolbar, one table.
 * Use this instead of ad-hoc Card wrappers so every module looks the same.
 */
export function ContentPanel({
  title,
  action,
  toolbar,
  children,
  className,
  contentClassName,
  flushTable = true,
}: ContentPanelProps) {
  return (
    <Card data-slot="content-panel" className={cn(dashTile, 'overflow-hidden', className)}>
      {(title || action || toolbar) && (
        <CardHeader
          className={cn(
            'gap-3 border-b border-border/50 pb-3',
            toolbar && 'space-y-0',
          )}
        >
          {(title || action) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {title ? (
                <CardTitle className="text-[15px] font-semibold tracking-normal">{title}</CardTitle>
              ) : (
                <span />
              )}
              {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
            </div>
          )}
          {toolbar ? (
            <div
              data-slot="content-toolbar"
              className="flex flex-wrap items-center gap-2 [&_[data-slot=select-trigger]]:h-9! [&_input]:h-9"
            >
              {toolbar}
            </div>
          ) : null}
        </CardHeader>
      )}
      <CardContent
        className={cn(
          !title && !action && !toolbar && 'pt-0',
          flushTable &&
            'p-0 has-[[data-slot=table-container]]:p-0 [&_[data-slot=table-container]]:border-0',
          contentClassName,
        )}
      >
        {children}
      </CardContent>
    </Card>
  );
}
