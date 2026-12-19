import type { Column } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

interface DataTableColumnHeaderProps<TData, TValue> {
  column: Column<TData, TValue>;
  title: string;
}

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) return <span>{title}</span>;

  const sorted = column.getIsSorted();
  const Icon = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ChevronsUpDown;

  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-2 h-7 gap-1 px-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase hover:text-foreground"
      onClick={() => column.toggleSorting(sorted === 'asc')}
      aria-label={`Sort by ${title}${sorted === 'asc' ? ', ascending' : sorted === 'desc' ? ', descending' : ''}`}
    >
      {title}
      <Icon
        className={cn(
          'size-3.5 shrink-0',
          sorted ? 'text-primary' : 'text-muted-foreground',
        )}
        aria-hidden
      />
    </Button>
  );
}
