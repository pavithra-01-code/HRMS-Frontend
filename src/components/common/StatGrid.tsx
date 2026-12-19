import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

/** Row of headline figures (KpiCards) at the top of a page: 2 per row on phones, 4 on desktop. */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div data-slot="stat-grid" className={cn('grid grid-cols-2 gap-3 xl:grid-cols-4', className)}>
      {children}
    </div>
  );
}
