import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
} from '@tanstack/react-table';
import { MoreHorizontal, Pencil, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import type { GlobalPayrollLegalEntityListItem } from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  configurationStatusLabel,
  configurationStatusTone,
  countryFlagEmoji,
  formatShortDate,
} from '../utils/status';

interface LegalEntityTableProps {
  rows: GlobalPayrollLegalEntityListItem[];
  loading?: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  countryFilter: string;
  onCountryFilterChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  onAdd: () => void;
  onEdit: (row: GlobalPayrollLegalEntityListItem) => void;
  onOpen: (row: GlobalPayrollLegalEntityListItem) => void;
}

export function LegalEntityTable({
  rows,
  loading,
  search,
  onSearchChange,
  countryFilter,
  onCountryFilterChange,
  statusFilter,
  onStatusFilterChange,
  onAdd,
  onEdit,
  onOpen,
}: LegalEntityTableProps) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const countries = useMemo(
    () =>
      Array.from(new Map(rows.map((row) => [row.countryCode, row.countryName])).entries()).sort(
        (a, b) => a[1].localeCompare(b[1]),
      ),
    [rows],
  );

  const columns = useMemo<ColumnDef<GlobalPayrollLegalEntityListItem>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && 'indeterminate')
            }
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(Boolean(value))}
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
            aria-label="Select row"
            onClick={(event) => event.stopPropagation()}
          />
        ),
        enableSorting: false,
        size: 36,
      },
      {
        accessorKey: 'name',
        header: 'Legal Entity',
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{row.original.name}</p>
            <p className="truncate text-xs text-muted-foreground">{row.original.code}</p>
          </div>
        ),
      },
      {
        accessorKey: 'organizationName',
        header: 'Organization',
        cell: ({ row }) => (
          <span className="text-sm text-foreground">{row.original.organizationName}</span>
        ),
      },
      {
        accessorKey: 'countryName',
        header: 'Country',
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 text-sm">
            <span className="text-base leading-none">
              {countryFlagEmoji(row.original.countryCode)}
            </span>
            {row.original.countryName}
          </span>
        ),
      },
      {
        accessorKey: 'currencyCode',
        header: 'Currency',
        cell: ({ row }) => (
          <span className="text-sm font-medium tabular-nums">{row.original.currencyCode}</span>
        ),
      },
      {
        accessorKey: 'configurationStatus',
        header: 'Configuration Status',
        cell: ({ row }) => (
          <StatusBadge
            label={configurationStatusLabel(row.original.configurationStatus)}
            tone={configurationStatusTone(row.original.configurationStatus)}
          />
        ),
      },
      {
        accessorKey: 'lastUpdated',
        header: 'Last Updated',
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
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8"
              onClick={() => onEdit(row.original)}
              aria-label="Edit legal entity"
            >
              <Pencil className="size-3.5" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" size="icon" variant="ghost" className="size-8">
                  <MoreHorizontal className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onOpen(row.original)}>
                  Open configuration
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEdit(row.original)}>Edit</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      },
    ],
    [onEdit, onOpen],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId: (row) => row.id,
    initialState: { pagination: { pageSize: 8 } },
  });

  const pageRows = table.getRowModel().rows;
  const total = rows.length;
  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const from = total === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min(total, (pageIndex + 1) * pageSize);

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-foreground">
            Legal Entities{total ? ` (${total})` : ''}
          </h2>
          <p className="text-xs text-muted-foreground">
            All legal entities across your organizations and countries.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search legal entity, company, country..."
              className="h-8 pl-8 text-sm"
            />
          </div>
          <Select value={countryFilter} onValueChange={onCountryFilterChange}>
            <SelectTrigger className="h-8 w-[140px]">
              <SelectValue placeholder="Country" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All countries</SelectItem>
              {countries.map(([code, name]) => (
                <SelectItem key={code} value={code}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
            <SelectTrigger className="h-8 w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="Configured">Configured</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="NotConfigured">Not Configured</SelectItem>
            </SelectContent>
          </Select>
          <Button type="button" size="sm" className="h-8" onClick={onAdd}>
            <Plus className="size-3.5" />
            Add Legal Entity
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="h-9 px-3 text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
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
            {loading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-sm">
                  Loading legal entities…
                </TableCell>
              </TableRow>
            ) : pageRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-sm">
                  No legal entities found.
                </TableCell>
              </TableRow>
            ) : (
              pageRows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  className={cn('cursor-pointer', row.getIsSelected() && 'bg-muted/40')}
                  onClick={() => onOpen(row.original)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="px-3 py-2.5">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs text-muted-foreground">
        <span>
          Showing {from} - {to} of {total}
        </span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            Prev
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
