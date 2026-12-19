import type { ReactNode } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useT } from '@/i18n/useTranslate';
import {
  SectionRefreshButton,
  useDashboardRefresh,
} from '@/roles/common/DashboardRefresh';
import { dashTile } from '@/roles/common/dashboardSurfaces';
import { cn } from '@/utils/cn';

export interface SectionCardProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  /** Make the header open a drill-down (e.g. dashboard drawer). */
  onOpen?: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Translate title/description via i18n (Member screens). Default true. */
  translate?: boolean;
}

/**
 * Canonical titled section used across every role home and module page.
 * Zoho-style: compact header, flush tables, shared gold-border tile surface.
 */
export function SectionCard({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
  onOpen,
  onRefresh,
  refreshing,
  translate = true,
}: SectionCardProps) {
  const t = useT();
  const label = translate ? t(title) : title;
  const hint = description ? (translate ? t(description) : description) : undefined;
  const dashboardRefresh = useDashboardRefresh();
  const refresh = onRefresh ?? dashboardRefresh ?? undefined;

  return (
    <Card data-slot="section-card" className={cn(dashTile, 'h-full tracking-normal', className)}>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b border-border/50 pb-3">
        <div className="min-w-0 space-y-1">
          {onOpen ? (
            <button
              type="button"
              onClick={onOpen}
              className="group min-w-0 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CardTitle className="text-[15px] font-semibold tracking-normal transition-colors group-hover:text-primary">
                {label}
              </CardTitle>
              {hint ? (
                <CardDescription className="text-[13px] tracking-normal">{hint}</CardDescription>
              ) : null}
            </button>
          ) : (
            <>
              <CardTitle className="text-[15px] font-semibold tracking-normal">{label}</CardTitle>
              {hint ? (
                <CardDescription className="text-[13px] tracking-normal">{hint}</CardDescription>
              ) : null}
            </>
          )}
        </div>
        {refresh || action ? (
          <div className="flex shrink-0 items-center gap-1">
            {refresh ? <SectionRefreshButton onClick={refresh} busy={refreshing} /> : null}
            {action}
          </div>
        ) : null}
      </CardHeader>
      <CardContent
        className={cn(
          'pt-3.5 has-[[data-slot=table-container]]:pb-0',
          '[&_[data-slot=table-container]]:-mx-4 [&_[data-slot=table-container]]:mt-1 [&_[data-slot=table-container]]:-mb-4',
          '[&_[data-slot=table-container]]:border-t [&_[data-slot=table-container]]:border-border/50',
          '[&_[data-slot=table-container]]:sm:-mx-5 [&_[data-slot=table-container]]:sm:-mb-5',
          contentClassName,
        )}
      >
        {children}
      </CardContent>
    </Card>
  );
}
