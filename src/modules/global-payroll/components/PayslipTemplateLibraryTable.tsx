import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import {
  Copy,
  Eye,
  History,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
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
import type { GlobalPayrollPayslipTemplateListItem } from '@/services/hrms/globalPayroll';

import { countryFlagEmoji, formatShortDate, templateStatusTone } from '../utils/status';

interface PayslipTemplateLibraryTableProps {
  rows: GlobalPayrollPayslipTemplateListItem[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  countryFilter: string;
  onCountryFilterChange: (value: string) => void;
  countryOptions: { code: string; name: string }[];
  onCreate: () => void;
  onOpen: (row: GlobalPayrollPayslipTemplateListItem) => void;
  onEdit: (row: GlobalPayrollPayslipTemplateListItem) => void;
  onDuplicate: (row: GlobalPayrollPayslipTemplateListItem) => void;
  onPreview: (row: GlobalPayrollPayslipTemplateListItem) => void;
  onValidate: (row: GlobalPayrollPayslipTemplateListItem) => void;
  onPublish: (row: GlobalPayrollPayslipTemplateListItem) => void;
  onVersionHistory: (row: GlobalPayrollPayslipTemplateListItem) => void;
  onDeactivate: (row: GlobalPayrollPayslipTemplateListItem) => void;
}

export function PayslipTemplateLibraryTable({
  rows,
  loading,
  error,
  onRetry,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  countryFilter,
  onCountryFilterChange,
  countryOptions,
  onCreate,
  onOpen,
  onEdit,
  onDuplicate,
  onPreview,
  onValidate,
  onPublish,
  onVersionHistory,
  onDeactivate,
}: PayslipTemplateLibraryTableProps) {
  const columns = useMemo<ColumnDef<GlobalPayrollPayslipTemplateListItem>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => (
          <div className="min-w-[100px]">
            <p className="font-medium text-foreground">{row.original.code}</p>
            <p className="text-xs text-muted-foreground">{row.original.name}</p>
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
        accessorKey: 'currencyCode',
        header: 'Currency',
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{row.original.currencyCode || '—'}</span>
        ),
      },
      {
        id: 'scope',
        header: 'Applicability',
        cell: ({ row }) => (
          <div className="min-w-[140px] text-sm">
            <p>{row.original.organizationName || 'All organizations'}</p>
            <p className="text-xs text-muted-foreground">
              {row.original.legalEntityName || 'All legal entities'}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'currentVersionLabel',
        header: 'Version',
        cell: ({ row }) => (
          <span className="text-sm">{row.original.currentVersionLabel}</span>
        ),
      },
      {
        accessorKey: 'effectiveFrom',
        header: 'Effective From',
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.effectiveFrom ? formatShortDate(row.original.effectiveFrom) : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const statusText = `${row.original.status}${!row.original.isActive ? ' · Inactive' : ''}`;
          return (
            <StatusBadge
              label={statusText}
              tone={templateStatusTone(row.original.status)}
            />
          );
        },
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
                onClick={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onOpen(row.original)}>
                <Eye className="mr-2 h-3.5 w-3.5" />
                View
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(row.original)}>
                <Pencil className="mr-2 h-3.5 w-3.5" />
                Edit Draft
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDuplicate(row.original)}>
                <Copy className="mr-2 h-3.5 w-3.5" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onPreview(row.original)}>Preview</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onValidate(row.original)}>
                <ShieldCheck className="mr-2 h-3.5 w-3.5" />
                Validate
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onPublish(row.original)}>
                <Upload className="mr-2 h-3.5 w-3.5" />
                Publish
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onVersionHistory(row.original)}>
                <History className="mr-2 h-3.5 w-3.5" />
                Version History
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => onDeactivate(row.original)}
              >
                Deactivate
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [
      onDeactivate,
      onDuplicate,
      onEdit,
      onOpen,
      onPreview,
      onPublish,
      onValidate,
      onVersionHistory,
    ],
  );

  const table = useReactTable({
    data: rows,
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
            placeholder="Search templates…"
            className="h-9 pl-8"
          />
        </div>
        <Select value={countryFilter} onValueChange={onCountryFilterChange}>
          <SelectTrigger className="h-9 w-[150px]">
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
            <SelectItem value="Inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <Button type="button" size="sm" className="h-9" onClick={onCreate}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Create Template
        </Button>
      </div>

      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-6 text-center">
          <p className="text-sm text-destructive">{error}</p>
          {onRetry ? (
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={onRetry}>
              Retry
            </Button>
          ) : null}
        </div>
      ) : (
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
                    Loading payslip templates…
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                    No payslip templates yet. Create a draft template for a country and configuration
                    profile.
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
      )}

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
