import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Table as TanstackTable,
} from '@tanstack/react-table';
import { useMemo, type ReactNode } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useUiStore } from '@/stores/ui/ui.store';
import { cn } from '@/utils/cn';

import { DataTableColumnHeader } from './DataTableColumnHeader';
import { DataTableGrid } from './DataTableGrid';
import { DataTablePagination } from './DataTablePagination';
import { DataTableViewToggle } from './DataTableViewToggle';
import { ACTIONS_COLUMN_ID } from './table.constants';
import './table.types';
import type { ServerTableState } from './useDataTable';

const EDGE_PADDING = 'px-3 first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5';
const HEAD_CLASSES = cn(
  'h-11 text-[11px] font-medium tracking-wide text-muted-foreground uppercase',
  EDGE_PADDING,
);

/** Turns plain string headers into clickable ↑/↓ sort controls for every DataTable. */
function withSortableHeaders<TData>(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<TData, any>[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): ColumnDef<TData, any>[] {
  return columns.map((column) => {
    const { header } = column;
    if (typeof header !== 'string') return column;

    const id =
      column.id ??
      ('accessorKey' in column && column.accessorKey != null
        ? String(column.accessorKey)
        : undefined);
    const isActions = id === ACTIONS_COLUMN_ID;

    return {
      ...column,
      // Non-action columns always expose ↑/↓ sort affordance unless explicitly disabled.
      enableSorting: isActions ? false : (column.enableSorting ?? true),
      meta: {
        ...column.meta,
        label: column.meta?.label ?? (header || undefined),
      },
      header: header
        ? ({ column: col }) => <DataTableColumnHeader column={col} title={header} />
        : () => null,
      // Spread column defs lose TanStack's id discriminant under noUncheckedIndexedAccess.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as ColumnDef<TData, any>;
  });
}

interface DataTableProps<TData> {
  // TanStack column definitions are invariant in their value type, so `any` is required here.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<TData, any>[];
  data: TData[];
  /** Server mode (pagination/sorting by the API). Omit for client-side mode. */
  serverState?: ServerTableState;
  totalRows?: number;
  isLoading?: boolean;
  /** True while showing previous page data during a refetch. */
  isFetching?: boolean;
  getRowId?: (row: TData) => string;
  onRowClick?: (row: TData) => void;
  /** Optional per-row class (e.g. selected highlight). */
  rowClassName?: (row: TData) => string | undefined;
  empty?: ReactNode;
  toolbar?: (table: TanstackTable<TData>) => ReactNode;
  pageSizeOptions?: readonly number[];
}

/** Generic table: modules supply columns and data; pagination, sorting and states live here. */
export function DataTable<TData>({
  columns,
  data,
  serverState,
  totalRows,
  isLoading = false,
  isFetching = false,
  getRowId,
  onRowClick,
  rowClassName,
  empty = <EmptyState title="No records found" />,
  toolbar,
  pageSizeOptions,
}: DataTableProps<TData>) {
  const view = useUiStore((state) => state.tableView);
  const sortableColumns = useMemo(() => withSortableHeaders(columns), [columns]);
  // TanStack Table returns functions that the React Compiler cannot memoise safely.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns: sortableColumns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    ...(serverState
      ? {
          manualPagination: true,
          manualSorting: true,
          pageCount: serverState.pageCount,
          state: {
            pagination: serverState.pagination,
            sorting: serverState.sorting,
            columnVisibility: serverState.columnVisibility,
          },
          onPaginationChange: serverState.onPaginationChange,
          onSortingChange: serverState.onSortingChange,
          onColumnVisibilityChange: serverState.onColumnVisibilityChange,
        }
      : {
          getPaginationRowModel: getPaginationRowModel(),
          getSortedRowModel: getSortedRowModel(),
        }),
  });

  const rows = table.getRowModel().rows;
  const visibleColumnCount = table.getVisibleLeafColumns().length;

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      {toolbar ? (
        <div className="border-b p-4 sm:px-5">{toolbar(table)}</div>
      ) : (
        <div className="flex justify-end border-b px-4 py-2 sm:px-5">
          <DataTableViewToggle />
        </div>
      )}
      <div
        className={cn('transition-opacity', isFetching && 'opacity-60')}
        aria-busy={isLoading || isFetching}
      >
        {view === 'grid' ? (
          isLoading ? (
            <LoadingState rows={5} />
          ) : rows.length === 0 ? (
            <div className="p-4">{empty}</div>
          ) : (
            <DataTableGrid rows={rows} onRowClick={onRowClick} />
          )
        ) : (
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="bg-muted/60 hover:bg-muted/60">
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={cn(HEAD_CLASSES, header.column.columnDef.meta?.headerClassName)}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={visibleColumnCount} className="p-0">
                    <LoadingState rows={5} />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={visibleColumnCount}>{empty}</TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={cn(
                      'h-16',
                      onRowClick && 'cursor-pointer',
                      rowClassName?.(row.original),
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={cn(EDGE_PADDING, cell.column.columnDef.meta?.cellClassName)}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>
      <div className="border-t px-4 py-3 sm:px-5">
        <DataTablePagination
          table={table}
          totalRows={totalRows ?? data.length}
          pageSizeOptions={pageSizeOptions}
        />
      </div>
    </div>
  );
}
