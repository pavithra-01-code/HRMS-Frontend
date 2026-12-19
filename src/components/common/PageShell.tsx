import type { ReactNode } from 'react';

import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { cn } from '@/utils/cn';

interface PageShellProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** Optional strip above the header (tabs, breadcrumbs). */
  lead?: ReactNode;
  /** Optional toolbar under the header (search, filters). */
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Uniform page chrome for every role/module screen (Zoho People style):
 * lead → header → toolbar → content, with consistent vertical rhythm.
 */
export function PageShell({
  title,
  description,
  actions,
  lead,
  toolbar,
  children,
  className,
}: PageShellProps) {
  usePageTitle(title);

  return (
    <PageTransition className={cn('flex flex-col gap-4', className)}>
      {lead}
      <PageHeader title={title} description={description} actions={actions} />
      {toolbar ? (
        <div
          data-slot="page-toolbar"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-card/60 px-3 py-2.5 shadow-none"
        >
          {toolbar}
        </div>
      ) : null}
      <div data-slot="page-body" className="flex min-h-0 flex-1 flex-col gap-4">
        {children}
      </div>
    </PageTransition>
  );
}
