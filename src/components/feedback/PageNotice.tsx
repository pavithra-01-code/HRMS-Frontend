import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

interface PageNoticeProps {
  tone?: 'info' | 'warning' | 'danger' | 'success';
  title?: string;
  children: ReactNode;
  className?: string;
}

/** Inline status or guidance banner used on forms and empty-data pages. */
export function PageNotice({ tone = 'info', title, children, className }: PageNoticeProps) {
  return (
    <div
      className={cn(
        'rounded-xl border px-4 py-3 text-sm leading-relaxed',
        tone === 'info' && 'border-primary/25 bg-primary/8 text-foreground',
        tone === 'warning' && 'border-warning/35 bg-warning/10 text-foreground',
        tone === 'danger' && 'border-destructive/40 bg-destructive/10 text-foreground',
        tone === 'success' && 'border-success/35 bg-success/10 text-foreground',
        className,
      )}
    >
      {title ? <p className="mb-1 font-medium">{title}</p> : null}
      {children}
    </div>
  );
}
