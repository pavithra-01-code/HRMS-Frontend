import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { MoreHorizontal, Pencil, Plus, Search } from 'lucide-react';
import { useMemo } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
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
import type { GlobalPayrollConfigurationProfileListItem } from '@/services/hrms/globalPayroll';

import { countryFlagEmoji, formatShortDate, templateStatusTone } from '../utils/status';

interface ConfigurationProfileTableProps {
  rows: GlobalPayrollConfigurationProfileListItem[];
  loading?: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  countryFilter: string;
  onCountryFilterChange: (value: string) => void;
  countryOptions: { code: string; name: string }[];
  onAdd: () => void;
  onEdit: (row: GlobalPayrollConfigurationProfileListItem) => void;
  onOpen: (row: GlobalPayrollConfigurationProfileListItem) => void;
  onOpenWorkspace: (row: GlobalPayrollConfigurationProfileListItem) => void;
}

export function ConfigurationProfileTable({
  rows,
  loading,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  countryFilter,
  onCountryFilterChange,
  countryOptions,
  onAdd,
  onEdit,
  onOpen,
  onOpenWorkspace,
}: ConfigurationProfileTableProps) {
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== 'all' && row.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (countryFilter !== 'all' && row.countryCode !== countryFilter) return false;
      if (!q) return true;
      return (
        row.legalEntityName.toLowerCase().includes(q) ||
        row.organizationName.toLowerCase().includes(q) ||
        row.countryPackName.toLowerCase().includes(q) ||
        row.configurationTemplateName.toLowerCase().includes(q) ||
        row.versionLabel.toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter, countryFilter]);

  const columns = useMemo<ColumnDef<GlobalPayrollConfigurationProfileListItem>[]>(
    () => [
      {
        accessorKey: 'legalEntityName',
        header: 'Legal Entity',
        cell: ({ row }) => (
          <div className="min-w-[140px]">
            <p className="font-medium text-foreground">{row.original.legalEntityName}</p>
            <p className="text-xs text-muted-foreground">{row.original.organizationName}</p>
          </div>
        ),
      },
      {
        accessorKey: 'countryCode',
        header: 'Country',
        cell: ({ row }) => (
          <span className="text-sm">
            {countryFlagEmoji(row.original.countryCode)} {row.original.countryCode}
          </span>
        ),
      },
      {
        accessorKey: 'countryPackName',
        header: 'Pack / Template',
        cell: ({ row }) => (
          <div className="min-w-[160px]">
            <p className="truncate text-sm">{row.original.countryPackName}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.original.configurationTemplateName} · {row.original.versionLabel}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'currencyCode',
        header: 'Currency',
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{row.original.currencyCode || '—'}</span>
        ),
      },
      {
        accessorKey: 'readinessPercentage',
        header: 'Readiness',
        cell: ({ row }) => (
          <span className="text-sm font-medium">{row.original.readinessPercentage}%</span>
        ),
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
              <DropdownMenuItem onClick={() => onOpenWorkspace(row.original)}>
                Open in Workspace
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [onEdit, onOpen, onOpenWorkspace],
  );

  const table = useReactTable({
    data: filtered,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search profiles…"
            className="h-9 pl-8"
          />
        </div>
        <Select value={countryFilter} onValueChange={onCountryFilterChange}>
          <SelectTrigger className="h-9 w-[160px]">
            <SelectValue placeholder="Country" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All countries</SelectItem>
            {countryOptions.map((c) => (
              <SelectItem key={c.code} value={c.code}>
                {countryFlagEmoji(c.code)} {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={onStatusFilterChange}>
          <SelectTrigger className="h-9 w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="Draft">Draft</SelectItem>
            <SelectItem value="Validated">Validated</SelectItem>
            <SelectItem value="Published">Published</SelectItem>
          </SelectContent>
        </Select>
        <Button type="button" size="sm" className="h-9" onClick={onAdd}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Add Profile
        </Button>
      </div>

      <div className="overflow-hidden rounded-md border">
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
                  Loading profiles…
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  No configuration profiles found. Create one from org, legal entity, country pack and
                  template.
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
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!table.getCanPreviousPage()}
          onClick={() => table.previousPage()}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!table.getCanNextPage()}
          onClick={() => table.nextPage()}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
