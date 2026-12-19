import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { DataTableViewToggle } from '@/components/tables/DataTableViewToggle';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useSidebar } from '@/components/ui/sidebar';
import { cn } from '@/utils/cn';

type DrawerShellProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  count?: number | string;
  children: ReactNode;
  footerHref?: string;
  footerLabel?: string;
  className?: string;
  /** Shows the Cards/Table switch in the header row instead of a separate toolbar bar. */
  viewToggle?: boolean;
};

/** Full-viewport right drawer that covers the main content area up to the app sidebar. */
export function DrawerShell({
  open,
  onOpenChange,
  title,
  description,
  count,
  children,
  footerHref,
  footerLabel = 'Open full page',
  className,
  viewToggle = false,
}: DrawerShellProps) {
  const { isMobile, state } = useSidebar();
  const desktopInset =
    isMobile ? null : state === 'collapsed' ? 'lg:left-12' : 'lg:left-[15.5rem]';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        overlayClassName={cn(desktopInset)}
        className={cn(
          // Override Sheet defaults (w-3/4 sm:max-w-sm) so the drill-down drawer is always visible.
          'inset-y-0 right-0 h-full gap-0 overflow-hidden border-l p-0',
          '!w-full !max-w-none sm:!max-w-none md:!max-w-none lg:!max-w-none',
          desktopInset ?? 'left-0',
          desktopInset ? 'lg:!w-auto' : null,
          className,
        )}
      >
        <SheetHeader className="flex-row items-start justify-between gap-3 space-y-0 border-b pr-14 text-left">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <SheetTitle className="text-base font-semibold leading-tight tracking-normal sm:text-lg">
                {title}
              </SheetTitle>
              {count !== undefined ? (
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                  {count}
                </span>
              ) : null}
            </div>
            {description ? (
              <SheetDescription className="text-sm leading-snug">{description}</SheetDescription>
            ) : (
              <SheetDescription className="sr-only">{title}</SheetDescription>
            )}
          </div>
          {viewToggle ? (
            <div className="shrink-0">
              <DataTableViewToggle />
            </div>
          ) : null}
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
        {footerHref ? (
          <SheetFooter className="border-t py-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" size="sm" className="h-9 w-full sm:w-auto" asChild>
              <Link to={footerHref}>{footerLabel}</Link>
            </Button>
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
