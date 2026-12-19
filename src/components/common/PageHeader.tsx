import type { ReactNode } from 'react';

import { useT } from '@/i18n/useTranslate';
import { cn } from '@/utils/cn';

interface PageHeaderProps {
  title: string;
  /** Shown after the title outside the gradient, e.g. an emoji or a status badge. */
  titleAdornment?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  titleAdornment,
  description,
  actions,
  className,
}: PageHeaderProps) {
  const t = useT();
  return (
    <header
      data-slot="page-header"
      className={cn(
        'flex flex-wrap items-start justify-between gap-x-4 gap-y-3 border-b border-border/50 pb-3.5',
        className,
      )}
    >
      <div className="min-w-0 flex-1 basis-72 space-y-1">
        <div className="flex items-center gap-2.5">
          {titleAdornment}
          <h1 className="text-lg font-semibold tracking-normal text-foreground sm:text-xl">
            {t(title)}
          </h1>
        </div>
        {description && (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {typeof description === 'string' ? t(description) : description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}
