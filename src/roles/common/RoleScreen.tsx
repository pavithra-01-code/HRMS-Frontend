import type { ReactNode } from 'react';

import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { cn } from '@/utils/cn';

export interface RoleScreenProps {
  title: string;
  /** Browser tab title when it should differ from the heading. */
  documentTitle?: string;
  titleAdornment?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Optional strip under the header (filters / quick actions). */
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Shared page frame for every role (Super Admin, HR, Manager, Team Lead, Member).
 * Keeps header, toolbar and body spacing identical across the product.
 */
export function RoleScreen({
  title,
  documentTitle,
  titleAdornment,
  description,
  actions,
  toolbar,
  children,
  className,
}: RoleScreenProps) {
  usePageTitle(documentTitle ?? title);
  return (
    <PageTransition className={cn('flex flex-col gap-4 tracking-normal', className)}>
      <PageHeader
        title={title}
        titleAdornment={titleAdornment}
        description={description}
        actions={actions}
      />
      {toolbar ? (
        <div
          data-slot="page-toolbar"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-card/60 px-3 py-2.5"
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
