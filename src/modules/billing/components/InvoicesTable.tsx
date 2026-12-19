import { createColumnHelper } from '@tanstack/react-table';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { Download, FileText, ReceiptText } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import { INVOICE_STATUS_META, INVOICE_STATUS_OPTIONS } from '../constants/billing.constants';
import type { Invoice } from '../types/billing.types';

const column = createColumnHelper<Invoice>();

interface InvoicesTableProps {
  invoices: Invoice[];
  onDownload: (invoice: Invoice) => void;
  onExport: () => void;
}

export function InvoicesTable({ invoices, onDownload, onExport }: InvoicesTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return invoices.filter(
      (invoice) =>
        (!status || invoice.status === status) &&
        (!needle ||
          invoice.number.toLowerCase().includes(needle) ||
          invoice.lines.some((line) => line.description.toLowerCase().includes(needle))),
    );
  }, [invoices, search, status]);

  const columns = useMemo(
    () => [
      column.accessor('number', {
        header: 'Invoice',
        meta: { label: 'Invoice' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="flex min-w-60 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ReceiptText className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold tabular-nums">{original.number}</p>
              <p className="max-w-72 truncate text-xs text-muted-foreground">
                {original.lines[0]?.description}
                {original.lines.length > 1 && ` +${original.lines.length - 1} more`}
              </p>
            </div>
          </div>
        ),
      }),
      column.accessor('periodStart', {
        header: 'Period',
        meta: { label: 'Period', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) =>
          `${format.date(original.periodStart)} – ${format.date(original.periodEnd)}`,
      }),
      column.accessor('issuedOn', {
        header: 'Issued',
        meta: { label: 'Issued', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => format.date(getValue()),
      }),
      column.accessor('dueOn', {
        header: 'Due',
        meta: { label: 'Due', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) => {
          if (original.status === 'PAID') {
            return (
              <div>
                <p>{format.date(original.dueOn)}</p>
                {original.paidOn && (
                  <p className="text-xs text-muted-foreground">
                    Paid {format.date(original.paidOn)}
                  </p>
                )}
              </div>
            );
          }
          const days = differenceInCalendarDays(new Date(), parseISO(original.dueOn));
          return (
            <div>
              <p>{format.date(original.dueOn)}</p>
              <p
                className={days > 0 ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}
              >
                {days > 0 ? `${days} days overdue` : days === 0 ? 'Due today' : `In ${-days} days`}
              </p>
            </div>
          );
        },
      }),
      column.accessor('total', {
        header: 'Amount',
        meta: {
          label: 'Amount',
          headerClassName: 'text-right',
          cellClassName: 'whitespace-nowrap text-right text-[13px]',
        },
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-semibold tabular-nums">{format.currency(original.total)}</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              incl. GST {format.currency(original.gst)}
            </p>
          </div>
        ),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={INVOICE_STATUS_META[getValue()].tone}
            label={INVOICE_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={original.number}
            actions={[
              {
                label: 'Download line items',
                icon: Download,
                onSelect: () => onDownload(original),
                permission: PERMISSIONS.BILLING.MANAGE,
              },
            ]}
          />
        ),
      }),
    ],
    [format, onDownload],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(invoice) => invoice.id}
      empty={
        <EmptyState
          icon={FileText}
          title="No invoices match"
          description="Clear the search or status filter."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search invoices" />}
          filters={
            <FilterSelect
              label="Statuses"
              value={status}
              options={INVOICE_STATUS_OPTIONS}
              onChange={setStatus}
            />
          }
          actions={
            invoices.length > 0 && (
              <Button variant="outline" size="sm" onClick={onExport}>
                <Download aria-hidden />
                Export
              </Button>
            )
          }
        />
      )}
    />
  );
}
