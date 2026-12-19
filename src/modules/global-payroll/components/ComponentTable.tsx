import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { Copy, History, MoreHorizontal, Pencil, Plus, Power, Search, Sigma } from 'lucide-react';
import { useMemo } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { GlobalPayrollComponentListItem } from '@/services/hrms/globalPayroll';

import { COMPONENT_CATEGORIES } from '../constants/globalPayroll.constants';
import { categoryBadgeClass } from '../utils/categoryBadge';
import {
  countryFlagEmoji,
  formatShortDate,
  templateStatusTone,
} from '../utils/status';

interface ComponentTableProps {
  rows: GlobalPayrollComponentListItem[];
  loading?: boolean;
  /** When set, show API failure instead of the ordinary empty catalog message. */
  errorMessage?: string | null;
  onRetry?: () => void;
  countryOptions: { code: string; name: string }[];
  search: string;
  onSearchChange: (value: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  countryFilter: string;
  onCountryFilterChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  onAdd: () => void;
  onEdit: (row: GlobalPayrollComponentListItem) => void;
  onOpen: (row: GlobalPayrollComponentListItem) => void;
  onDuplicate: (row: GlobalPayrollComponentListItem) => void;
  onActivate: (row: GlobalPayrollComponentListItem) => void;
  onDeactivate: (row: GlobalPayrollComponentListItem) => void;
  onVersionHistory: (row: GlobalPayrollComponentListItem) => void;
  onEditFormula: (row: GlobalPayrollComponentListItem) => void;
}

export function ComponentTable({
  rows,
  loading,
  errorMessage,
  onRetry,
  countryOptions,
  search,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  countryFilter,
  onCountryFilterChange,
  statusFilter,
  onStatusFilterChange,
  onAdd,
  onEdit,
  onOpen,
  onDuplicate,
  onActivate,
  onDeactivate,
  onVersionHistory,
  onEditFormula,
}: ComponentTableProps) {
  const columns = useMemo<ColumnDef<GlobalPayrollComponentListItem>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Component',
        cell: ({ row }) => (
          <div className="min-w-[160px] max-w-[240px]">
            <p className="truncate font-medium text-foreground">{row.original.name}</p>
            <p className="truncate text-xs text-muted-foreground">{row.original.code}</p>
          </div>
        ),
      },
      {
        accessorKey: 'category',
        header: 'Category',
        cell: ({ row }) => (
          <span className={categoryBadgeClass(row.original.category)}>{row.original.category}</span>
        ),
      },
      {
        accessorKey: 'calculationType',
        header: 'Calculation',
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.calculationType || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'formulaReference',
        header: 'Formula',
        cell: ({ row }) => {
          const ref = row.original.formulaReference?.trim();
          const formulaStatus = row.original.formulaStatus?.trim();
          if (!ref) {
            return <span className="text-sm text-muted-foreground">Not set</span>;
          }
          const isPublished = formulaStatus?.toLowerCase() === 'published';
          return (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="max-w-[155px] truncate text-left font-mono text-xs text-primary hover:underline"
                title={`Open formula ${ref}${formulaStatus ? ` (${formulaStatus})` : ''}`}
                onClick={(event) => {
                  event.stopPropagation();
                  onEditFormula(row.original);
                }}
              >
                {ref}
              </button>
              {formulaStatus ? (
                <span
                  className={
                    isPublished
                      ? 'inline-flex items-center rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400'
                      : 'inline-flex items-center rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-400'
                  }
                >
                  {formulaStatus}
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        id: 'countries',
        header: 'Countries',
        cell: ({ row }) => {
          const codes = row.original.countryCodes ?? [];
          if (codes.length === 0) return <span className="text-sm text-muted-foreground">All</span>;
          return (
            <div className="flex flex-wrap gap-1">
              {codes.slice(0, 3).map((code) => (
                <span key={code} className="text-sm" title={code}>
                  {countryFlagEmoji(code)}
                </span>
              ))}
              {codes.length > 3 ? (
                <span className="text-xs text-muted-foreground">+{codes.length - 3}</span>
              ) : null}
            </div>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.status}
            tone={templateStatusTone(row.original.status)}
          />
        ),
      },
      {
        accessorKey: 'lastUpdated',
        header: 'Updated',
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {formatShortDate(row.original.lastUpdated)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={(event) => event.stopPropagation()}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onOpen(row.original)}>Open</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(row.original)}>
                <Pencil className="mr-2 h-3.5 w-3.5" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEditFormula(row.original)}>
                <Sigma className="mr-2 h-3.5 w-3.5" />
                {row.original.formulaReference ? 'Edit formula' : 'Create formula'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDuplicate(row.original)}>
                <Copy className="mr-2 h-3.5 w-3.5" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onVersionHistory(row.original)}>
                <History className="mr-2 h-3.5 w-3.5" />
                Version history
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {row.original.status.toLowerCase() === 'active' ? (
                <DropdownMenuItem onClick={() => onDeactivate(row.original)}>
                  <Power className="mr-2 h-3.5 w-3.5" />
                  Deactivate
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => onActivate(row.original)}>
                  <Power className="mr-2 h-3.5 w-3.5" />
                  Activate
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [onActivate, onDeactivate, onDuplicate, onEdit, onEditFormula, onOpen, onVersionHistory],
  );

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search components…"
            className="h-9 pl-8"
          />
        </div>
        <Select value={categoryFilter} onValueChange={onCategoryFilterChange}>
          <SelectTrigger className="h-9 w-[150px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {COMPONENT_CATEGORIES.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={countryFilter} onValueChange={onCountryFilterChange}>
          <SelectTrigger className="h-9 w-[140px]">
            <SelectValue placeholder="Country" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All countries</SelectItem>
            {countryOptions.map((country) => (
              <SelectItem key={country.code} value={country.code}>
                {countryFlagEmoji(country.code)} {country.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={onStatusFilterChange}>
          <SelectTrigger className="h-9 w-[130px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Draft">Draft</SelectItem>
            <SelectItem value="Inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <Button
          type="button"
          size="sm"
          className="bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={onAdd}
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Add Component
        </Button>
      </div>

      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                Loading components…
              </TableCell>
            </TableRow>
          ) : errorMessage ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-28 text-center">
                <div className="mx-auto flex max-w-lg flex-col items-center gap-2 px-4">
                  <p className="text-sm font-medium text-destructive">Could not load components</p>
                  <p className="text-xs text-muted-foreground">{errorMessage}</p>
                  {onRetry ? (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-1 inline-flex h-8 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                    >
                      Retry
                    </button>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          ) : table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                No components found. Add a company component to get started.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className="cursor-pointer"
                onClick={() => onOpen(row.original)}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
        <span>
          Showing{' '}
          {rows.length === 0
            ? '0'
            : `${table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} – ${Math.min(
                (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                rows.length,
              )}`}{' '}
          of {rows.length}
        </span>
        {table.getPageCount() > 1 ? (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              Previous
            </Button>
            {Array.from({ length: table.getPageCount() }, (_, index) => index + 1)
              .slice(0, 5)
              .map((page) => (
                <Button
                  key={page}
                  type="button"
                  variant={
                    table.getState().pagination.pageIndex + 1 === page ? 'default' : 'outline'
                  }
                  size="sm"
                  className={
                    table.getState().pagination.pageIndex + 1 === page
                      ? 'h-8 bg-primary hover:bg-primary/90'
                      : 'h-8'
                  }
                  onClick={() => table.setPageIndex(page - 1)}
                >
                  {page}
                </Button>
              ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              Next
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
