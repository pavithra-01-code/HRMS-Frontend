import { Loader2 } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/utils/cn';

interface LoadingStateProps {
  /** "page" covers the header, summary cards, a chart and the list. */
  variant?: 'rows' | 'spinner' | 'page';
  rows?: number;
  label?: string;
  className?: string;
}

export function LoadingState({
  variant = 'rows',
  rows = 5,
  label = 'Loading…',
  className,
}: LoadingStateProps) {
  if (variant === 'page') {
    return (
      <div role="status" aria-label={label} className={cn('space-y-5', className)}>
        <div className="space-y-2">
          <Skeleton className="h-8 w-56 max-w-full" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
        <div className="space-y-3">
          {Array.from({ length: rows }, (_, index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'spinner') {
    return (
      <div
        role="status"
        className={cn(
          'flex items-center justify-center gap-2 p-10 text-muted-foreground',
          className,
        )}
      >
        <Loader2 className="size-5 animate-spin" aria-hidden />
        <span className="text-sm">{label}</span>
      </div>
    );
  }

  return (
    <div role="status" aria-label={label} className={cn('space-y-3 p-4', className)}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </div>
  );
}
