import { createColumnHelper } from '@tanstack/react-table';
import { useMemo, useState } from 'react';

import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { PayrollAuditRow } from '@/services/hrms/payrollAdmin';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { usePayrollAudit } from '../hooks/usePayrollOps';
import { dayLabel, payrollStatusTone } from '../utils/format';

const column = createColumnHelper<PayrollAuditRow>();

export default function PayrollAuditPage() {
  const [search, setSearch] = useState('');
  const filters = useMemo(() => ({ searchTerm: search || undefined }), [search]);
  const list = usePayrollAudit(filters);
  const rows = list.data?.items ?? [];

  const columns = useMemo(
    () => [
      column.accessor('actionType', {
        header: 'Action',
        meta: { label: 'Action' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      column.accessor((row) => row.userName || 'System', {
        id: 'user',
        header: 'User',
        meta: { label: 'User' },
      }),
      column.accessor((row) => row.reason || '—', {
        id: 'reason',
        header: 'Reason',
        meta: { label: 'Reason', cellClassName: 'text-muted-foreground' },
      }),
      column.accessor('createdAt', {
        header: 'When',
        meta: { label: 'When', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => dayLabel(getValue()),
      }),
      column.accessor('actionStatus', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge label={getValue()} tone={payrollStatusTone(getValue())} />
        ),
      }),
    ],
    [],
  );

  return (
    <PayrollOpsShell title="Payroll audit" description="Immutable payroll action history.">
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={list.isLoading}
          isFetching={list.isFetching}
          getRowId={(row) => String(row.id)}
          empty={
            <EmptyState
              title="No audit rows"
              description="Payroll actions will be logged here."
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
