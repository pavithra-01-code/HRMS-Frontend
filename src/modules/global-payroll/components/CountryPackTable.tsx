import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
} from '@tanstack/react-table';
import { History, MoreHorizontal, Pencil, Plus, Search } from 'lucide-react';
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
import type { GlobalPayrollCountryPack } from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  countryFlagEmoji,
  countryPackStatusTone,
  formatShortDate,
  frequencyLabel,
} from '../utils/status';

const REGIONS = ['Asia', 'Americas', 'Europe', 'Middle East', 'Oceania'] as const;

interface CountryPackTableProps {
  rows: GlobalPayrollCountryPack[];
  loading?: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  regionFilter: string;
  onRegionFilterChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  onAdd: () => void;
  onEdit: (row: GlobalPayrollCountryPack) => void;
  onOpen: (row: GlobalPayrollCountryPack) => void;
  onVersionHistory: (row: GlobalPayrollCountryPack) => void;
  onAssignedEntities?: (row: GlobalPayrollCountryPack) => void;
}

export function CountryPackTable({
  rows,
  loading,
  search,
  onSearchChange,
  regionFilter,
  onRegionFilterChange,
  statusFilter,
  onStatusFilterChange,
  onAdd,
  onEdit,
  onOpen,
  onVersionHistory,
  onAssignedEntities,
}: CountryPackTableProps) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const columns = useMemo<ColumnDef<GlobalPayrollCountryPack>[]>(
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
      },
      {
        accessorKey: 'countryName',
        header: 'Country',
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-base leading-none" aria-hidden>
              {countryFlagEmoji(row.original.countryCode)}
            </span>
            <span className="truncate text-sm font-medium">{row.original.countryName}</span>
          </div>
        ),
      },
      {
        accessorKey: 'countryCode',
        header: 'Code',
        cell: ({ row }) => (
          <span className="text-sm font-medium tabular-nums">
            {row.original.countryCode === 'GB' ? 'UK' : row.original.countryCode}
          </span>
        ),
      },
      {
        accessorKey: 'currencyCode',
        header: 'Currency',
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">{row.original.currencyCode}</span>
        ),
      },
      {
        accessorKey: 'defaultPayrollFrequency',
        header: 'Payroll Frequency',
        cell: ({ row }) => (
          <span className="text-sm">{frequencyLabel(row.original.defaultPayrollFrequency)}</span>
        ),
      },
      {
        accessorKey: 'currentVersionLabel',
        header: 'Current Version',
        cell: ({ row }) => (
          <button
            type="button"
            className="text-sm font-medium text-primary hover:underline"
            onClick={(event) => {
              event.stopPropagation();
              onVersionHistory(row.original);
            }}
          >
            {row.original.currentVersionLabel || '—'}
          </button>
        ),
      },
      {
        accessorKey: 'assignedLegalEntityCount',
        header: 'Assigned Entities',
        cell: ({ row }) => (
          <button
            type="button"
            className="text-sm font-medium tabular-nums text-primary hover:underline"
            onClick={(event) => {
              event.stopPropagation();
              (onAssignedEntities ?? onOpen)(row.original);
            }}
          >
            {row.original.assignedLegalEntityCount}
          </button>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.status}
            tone={countryPackStatusTone(row.original.status)}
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
        header: 'Actions',
        cell: ({ row }) => (
          <div
            className="flex items-center gap-0.5"
            onClick={(event) => event.stopPropagation()}
          >
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8"
              onClick={() => onEdit(row.original)}
              aria-label="Edit country pack"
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
                <DropdownMenuItem onClick={() => onOpen(row.original)}>View</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEdit(row.original)}>Edit</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onVersionHistory(row.original)}>
                  <History className="size-3.5" />
                  Version History
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      },
    ],
    [onAssignedEntities, onEdit, onOpen, onVersionHistory],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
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
            Country Packs{total ? ` (${total})` : ''}
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage country payroll packs with default configurations, statutory templates and
            versioning.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by country, code or currency..."
              className="h-8 pl-8 text-sm"
            />
          </div>
          <Select value={regionFilter} onValueChange={onRegionFilterChange}>
            <SelectTrigger className="h-8 w-[140px]">
              <SelectValue placeholder="Region" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>
              {REGIONS.map((region) => (
                <SelectItem key={region} value={region}>
                  {region}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
            <SelectTrigger className="h-8 w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Published">Published</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Draft">Draft</SelectItem>
              <SelectItem value="Approved">Approved</SelectItem>
            </SelectContent>
          </Select>
          <Button type="button" size="sm" className="h-8" onClick={onAdd}>
            <Plus className="size-3.5" />
            Add Country Pack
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
                  Loading country packs…
                </TableCell>
              </TableRow>
            ) : pageRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-sm">
                  No country packs found.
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
