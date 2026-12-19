import { Inbox, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { StateMessage } from './StateMessage';

interface EmptyStateProps {
  title?: string;
  description?: ReactNode;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title = 'Nothing here yet',
  description,
  icon = Inbox,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'rounded-xl border border-dashed border-border/70 bg-muted/10 px-2 py-1',
        className,
      )}
    >
      <StateMessage icon={icon} title={title} description={description} action={action} />
    </div>
  );
}
