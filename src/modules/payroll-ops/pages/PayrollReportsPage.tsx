import { createColumnHelper } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';

import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { payrollAdminApi, type PayrollMonthSummary } from '@/services/hrms/payrollAdmin';
import { notify } from '@/services/notification/toast.service';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { usePayrollAccess, usePayrollMonthly } from '../hooks/usePayrollOps';
import { money, payrollStatusTone } from '../utils/format';

const column = createColumnHelper<PayrollMonthSummary>();

export default function PayrollReportsPage() {
  const year = new Date().getFullYear();
  const [filters, setFilters] = useState({ year });
  const [search, setSearch] = useState('');
  const access = usePayrollAccess();
  const monthly = usePayrollMonthly(filters);
  const show = access.data?.canViewAmounts !== false;
  const rows = monthly.data ?? [];
  const needle = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      rows.filter(
        (row) =>
          !needle ||
          (row.periodLabel || `${row.month}/${row.year}`).toLowerCase().includes(needle) ||
          row.status.toLowerCase().includes(needle),
      ),
    [rows, needle],
  );

  const columns = useMemo(
    () => [
      column.accessor((row) => row.periodLabel || `${row.month}/${row.year}`, {
        id: 'period',
        header: 'Period',
        meta: { label: 'Period' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      column.accessor('runCount', {
        header: 'Runs',
        meta: { label: 'Runs', cellClassName: 'tabular-nums' },
      }),
      column.accessor('totalGross', {
        header: 'Gross',
        meta: { label: 'Gross', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      column.accessor('totalDeductions', {
        header: 'Deductions',
        meta: { label: 'Deductions', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      column.accessor('totalNet', {
        header: 'Net',
        meta: { label: 'Net', cellClassName: 'tabular-nums font-medium' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge label={getValue()} tone={payrollStatusTone(getValue())} />
        ),
      }),
    ],
    [show],
  );

  return (
    <PayrollOpsShell
      title="Payroll reports"
      description="Monthly payroll summaries and filtered dumps."
      actions={
        access.data?.canExport ? (
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              try {
                await payrollAdminApi.filteredDump(filters);
                notify.success('Report downloaded');
              } catch (error) {
                notify.error(error, 'Download failed');
              }
            }}
          >
            <Download />
            Export dump
          </Button>
        ) : null
      }
    >
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label>Year</Label>
          <Input
            className="w-28"
            type="number"
            value={filters.year}
            onChange={(e) => setFilters({ year: Number(e.target.value) || year })}
          />
        </div>
      </div>

      {monthly.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(monthly.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={visible}
          isLoading={monthly.isLoading}
          getRowId={(row) => `${row.year}-${row.month}`}
          empty={
            <EmptyState
              title="No monthly data"
              description="Processed runs will roll up here by month."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput onSearch={setSearch} placeholder="Search name, code or email" />
              }
            />
          )}
        />
      )}
    </PayrollOpsShell>
  );
}
