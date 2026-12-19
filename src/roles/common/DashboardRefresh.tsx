import { createContext, useContext, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

const DashboardRefreshContext = createContext<(() => void) | null>(null);

/** Provides a shared refresh handler for dashboard SectionCards. */
export function DashboardRefreshProvider({
  onRefresh,
  children,
}: {
  onRefresh: () => void;
  children: ReactNode;
}) {
  return (
    <DashboardRefreshContext.Provider value={onRefresh}>{children}</DashboardRefreshContext.Provider>
  );
}

export function useDashboardRefresh() {
  return useContext(DashboardRefreshContext);
}

/** Header refresh control used by dashboard layout sections. */
export function SectionRefreshButton({
  onClick,
  busy,
  className,
}: {
  onClick: () => void;
  busy?: boolean;
  className?: string;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      className={cn('size-8 shrink-0 text-muted-foreground hover:text-foreground', className)}
      aria-label="Refresh"
      title="Refresh"
      disabled={busy}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      <RefreshCw className={cn('size-4', busy && 'animate-spin')} aria-hidden />
    </Button>
  );
}
