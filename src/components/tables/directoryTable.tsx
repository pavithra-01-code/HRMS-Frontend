import type { ComponentProps, ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';

import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody as Body,
  TableCaption,
  TableCell as Cell,
  TableFooter,
  TableHead as Head,
  TableHeader as Header,
  TableRow,
} from '@/components/ui/table';
import type { SortDir } from '@/components/tables/useClientSort';
import { cn } from '@/utils/cn';

export { useClientSort, type SortDir } from '@/components/tables/useClientSort';

const EDGE = 'px-3 first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5';

/** Header band used by the HR Admin directory table. */
function TableHeader({ className, ...props }: ComponentProps<typeof Header>) {
  return (
    <Header className={cn('[&_tr]:bg-muted/60 [&_tr]:hover:bg-muted/60', className)} {...props} />
  );
}

/** Column label in the HR Admin directory table. */
function TableHead({ className, ...props }: ComponentProps<typeof Head>) {
  return (
    <Head
      className={cn(
        'h-11 text-[11px] font-medium tracking-wide text-muted-foreground uppercase',
        EDGE,
        className,
      )}
      {...props}
    />
  );
}

/** Body rows use the directory row height. Header rows stay in the column band. */
function TableBody({ className, ...props }: ComponentProps<typeof Body>) {
  return <Body className={cn('[&_tr]:h-16', className)} {...props} />;
}

/** Body cell with the same inset as the HR Admin directory table. */
function TableCell({ className, ...props }: ComponentProps<typeof Cell>) {
  return <Cell className={cn(EDGE, 'py-2', className)} {...props} />;
}

/** Toolbar strip for legacy directory tables (search, filters). */
function DirectoryTableToolbar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-3 flex flex-wrap items-center gap-2', className)}>{children}</div>
  );
}

function DirectoryTableSearch({
  onSearch,
  placeholder = 'Search',
}: {
  onSearch: (value: string) => void;
  placeholder?: string;
}) {
  return <SearchInput onSearch={onSearch} placeholder={placeholder} className="max-w-xs" />;
}

/** Sortable directory column header — matches DataTable sort affordance. */
function DirectorySortableHead({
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
    <TableHead className={className}>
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
    </TableHead>
  );
}

export {
  DirectorySortableHead,
  DirectoryTableSearch,
  DirectoryTableToolbar,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
};
