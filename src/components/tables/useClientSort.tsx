import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

export type SortDir = false | 'asc' | 'desc';

function compareValues(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

/** Client-side column sort for pages that still use raw HTML tables. */
export function useClientSort<T>(
  rows: readonly T[],
  getValue: (row: T, columnId: string) => unknown,
) {
  const [sorting, setSorting] = useState<{ id: string; desc: boolean } | null>(null);

  const sortedRows = useMemo(() => {
    if (!sorting) return [...rows];
    return [...rows].sort((left, right) => {
      const result = compareValues(getValue(left, sorting.id), getValue(right, sorting.id));
      return sorting.desc ? -result : result;
    });
  }, [rows, sorting, getValue]);

  const toggle = (id: string) => {
    setSorting((previous) => {
      if (!previous || previous.id !== id) return { id, desc: false };
      if (!previous.desc) return { id, desc: true };
      return null;
    });
  };

  const sortedDir = (id: string): SortDir => {
    if (!sorting || sorting.id !== id) return false;
    return sorting.desc ? 'desc' : 'asc';
  };

  return { sortedRows, toggle, sortedDir };
}

/** Clickable table header with ↑ / ↓ / ⇅ — matches DataTableColumnHeader. */
export function SortableTh({
  label,
  sorted,
  onSort,
  className,
}: {
  label: string;
  sorted: SortDir;
  onSort: () => void;
  className?: string;
}) {
  const Icon = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ChevronsUpDown;

  return (
    <th className={cn('px-3 py-2 font-medium', className)}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="-ml-2 h-7 gap-1 px-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase hover:text-foreground"
        onClick={onSort}
        aria-label={`Sort by ${label}${sorted === 'asc' ? ', ascending' : sorted === 'desc' ? ', descending' : ''}`}
      >
        {label}
        <Icon
          className={cn('size-3.5 shrink-0', sorted ? 'text-primary' : 'text-muted-foreground')}
          aria-hidden
        />
      </Button>
    </th>
  );
}
