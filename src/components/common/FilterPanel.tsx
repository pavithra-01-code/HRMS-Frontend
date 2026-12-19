import { FilterX } from 'lucide-react';
import type { ReactNode } from 'react';

import { useInFilterRegistry, useRegisterFilterReset } from '@/components/tables/filterRegistry';
import { Button } from '@/components/ui/button';

interface FilterPanelProps {
  children: ReactNode;
  activeCount: number;
  onReset: () => void;
}

/** Lays out a module's filter controls with a consistent reset action. */
export function FilterPanel({ children, activeCount, onReset }: FilterPanelProps) {
  const inToolbar = useInFilterRegistry();
  useRegisterFilterReset(onReset);

  if (inToolbar) return children;

  return (
    <div
      data-slot="filter-panel"
      className="flex flex-wrap items-center gap-2 rounded-lg border border-border/60 bg-muted/20 px-2.5 py-2 [&_[data-slot=select-trigger]]:h-9! [&_input]:h-9"
    >
      {children}
      {activeCount > 0 && (
        <Button variant="ghost" size="sm" onClick={onReset} className="ml-auto h-9">
          <FilterX aria-hidden /> Reset ({activeCount})
        </Button>
      )}
    </div>
  );
}
