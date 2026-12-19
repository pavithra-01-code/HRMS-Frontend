import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { UserAvatar } from './UserAvatar';

interface PersonCellProps {
  name: string;
  avatarUrl?: string;
  /** Second line, e.g. the employee code or designation. */
  subtitle?: ReactNode;
  size?: 'sm' | 'md';
  className?: string;
}

/** Avatar with a name and a muted second line, for table cells and lists. */
export function PersonCell({ name, avatarUrl, subtitle, size = 'md', className }: PersonCellProps) {
  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      <UserAvatar name={name} src={avatarUrl} size={size} />
      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold">{name}</p>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
  );
}
