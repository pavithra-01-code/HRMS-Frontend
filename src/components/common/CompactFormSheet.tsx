import type { ReactNode } from 'react';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/utils/cn';

type CompactWidth = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const WIDTHS: Record<CompactWidth, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-xl',
  '2xl': 'sm:max-w-2xl',
};

interface CompactFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Icon + name card under the title (Configuration / Structure pattern). */
  summary?: ReactNode;
  footer?: ReactNode;
  width?: CompactWidth;
  className?: string;
  children?: ReactNode;
}

/** Narrow right drawer: title, optional summary card, stacked body, footer actions. */
export function CompactFormSheet({
  open,
  onOpenChange,
  title,
  description,
  summary,
  footer,
  width = 'md',
  className,
  children,
}: CompactFormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn('flex w-full flex-col gap-0 overflow-hidden p-0', WIDTHS[width], className)}
      >
        <SheetHeader className="shrink-0">
          <SheetTitle>{title}</SheetTitle>
          {description ? <SheetDescription>{description}</SheetDescription> : null}
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-6 py-4">
          <div className="flex flex-col gap-5">
            {summary}
            {children}
          </div>
        </div>
        {footer ? (
          <SheetFooter className="shrink-0 flex-row justify-end gap-2">
            {footer}
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

export function CompactSummaryCard({
  icon,
  title,
  subtitle,
}: {
  icon: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate font-semibold">{title}</p>
        {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
    </div>
  );
}
