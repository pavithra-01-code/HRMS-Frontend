import { createColumnHelper } from '@tanstack/react-table';
import { useMemo, useState } from 'react';

import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { PayrollRunRow } from '@/services/hrms/payrollAdmin';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import {
  usePayrollAccess,
  usePayrollRunAction,
  usePayrollRuns,
} from '../hooks/usePayrollOps';
import { dayLabel, money, payrollStatusTone } from '../utils/format';

const column = createColumnHelper<PayrollRunRow>();

export default function PayrollApprovalsPage() {
  const [search, setSearch] = useState('');
  const access = usePayrollAccess();
  const list = usePayrollRuns({});
  const act = usePayrollRunAction();
  const show = access.data?.canViewAmounts !== false;
  const queue = useMemo(
    () =>
      (list.data?.items ?? []).filter(
        (row) =>
          /process|hrverif|finance|approv|lock|validated/i.test(row.status) &&
          !/releas|cancel|draft/i.test(row.status),
      ),
    [list.data?.items],
  );
  const needle = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      queue.filter(
        (row) => !needle || row.runCode.toLowerCase().includes(needle) || row.status.toLowerCase().includes(needle),
      ),
    [queue, needle],
  );

  const columns = useMemo(
    () => [
      column.accessor('runCode', {
        header: 'Run',
        meta: { label: 'Run' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      column.accessor('periodStart', {
        header: 'Period',
        meta: { label: 'Period', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) =>
          `${dayLabel(original.periodStart)} – ${dayLabel(original.periodEnd)}`,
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
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <div className="flex flex-wrap justify-end gap-2">
            {access.data?.canApprove &&
            /process/i.test(original.status) &&
            !/hrverif|finance|lock/i.test(original.status) ? (
              <Button
                type="button"
                size="sm"
                disabled={act.isPending}
                onClick={() => act.mutate({ id: original.id, mode: 'verify' })}
              >
                HR verify
              </Button>
            ) : null}
            {access.data?.canApprove && /hrverif|processed|validated/i.test(original.status) ? (
              <Button
                type="button"
                size="sm"
                disabled={act.isPending}
                onClick={() => act.mutate({ id: original.id, mode: 'finance' })}
              >
                Finance approve
              </Button>
            ) : null}
            {access.data?.canApprove && /^approved$/i.test(original.status) ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="gap-1.5"
                disabled={act.isPending}
                onClick={() => act.mutate({ id: original.id, mode: 'lock' })}
              >
                Lock Period
              </Button>
            ) : null}
            {access.data?.canApprove && /lock/i.test(original.status) ? (
              <Button
                type="button"
                size="sm"
                disabled={act.isPending}
                onClick={() => act.mutate({ id: original.id, mode: 'release' })}
              >
                Release
              </Button>
            ) : null}
          </div>
        ),
      }),
    ],
    [access.data?.canApprove, act, show],
  );

  return (
    <PayrollOpsShell
      title="Payroll approvals"
      description="Runs waiting for HR verification, finance approval, lock, or release."
    >
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={visible}
          isLoading={list.isLoading}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="Nothing pending"
              description="Processed runs that need action will appear here."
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
