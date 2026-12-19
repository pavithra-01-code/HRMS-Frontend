import type { ReactNode } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { dashTile } from '@/roles/common/dashboardSurfaces';
import { cn } from '@/utils/cn';

interface ChartCardProps {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Make the header open a drill-down (e.g. dashboard drawer). */
  onOpen?: () => void;
}

export function ChartCard({ title, description, action, children, className, onOpen }: ChartCardProps) {
  return (
    <Card className={cn('h-full', dashTile, className)}>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-32 space-y-1">
          {onOpen ? (
            <button
              type="button"
              onClick={onOpen}
              className="group min-w-0 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CardTitle className="text-base leading-6 transition-colors group-hover:text-primary">
                {title}
              </CardTitle>
              {description ? (
                <CardDescription className="text-[13px]">{description}</CardDescription>
              ) : null}
            </button>
          ) : (
            <>
              <CardTitle className="text-base leading-6">{title}</CardTitle>
              {description ? (
                <CardDescription className="text-[13px]">{description}</CardDescription>
              ) : null}
            </>
          )}
        </div>
        {action && <div className="max-w-full shrink-0">{action}</div>}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">{children}</CardContent>
    </Card>
  );
}
