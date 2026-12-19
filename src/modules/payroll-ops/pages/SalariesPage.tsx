import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { useMemo, useState } from 'react';

import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  payrollSetupApi,
  payrollSetupKeys,
  type EmployeeSalaryRow,
} from '@/services/hrms/payrollSetup';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { usePayrollAccess } from '../hooks/usePayrollOps';
import { dayLabel, money, payrollStatusTone } from '../utils/format';

const column = createColumnHelper<EmployeeSalaryRow>();

export default function SalariesPage() {
  const [search, setSearch] = useState('');
  const access = usePayrollAccess();
  const filters = useMemo(() => ({ searchTerm: search || undefined }), [search]);
  const list = useQuery({
    queryKey: payrollSetupKeys.salaries(filters),
    queryFn: () => payrollSetupApi.salaries(filters),
  });
  const show = access.data?.canViewAmounts !== false;
  const rows = list.data?.items ?? [];

  const columns = useMemo(
    () => [
      column.accessor('employeeName', {
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-medium">{original.employeeName}</p>
            <p className="text-xs text-muted-foreground">{original.employeeCode}</p>
          </div>
        ),
      }),
      column.accessor((row) => row.departmentName || '—', {
        id: 'department',
        header: 'Department',
        meta: { label: 'Department' },
      }),
      column.accessor('basicSalary', {
        header: 'Basic',
        meta: { label: 'Basic', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      column.accessor('grossSalary', {
        header: 'Gross',
        meta: { label: 'Gross', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      column.accessor('netSalary', {
        header: 'Net',
        meta: { label: 'Net', cellClassName: 'tabular-nums font-medium' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      column.accessor('effectiveFrom', {
        header: 'Effective from',
        meta: { label: 'Effective from', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => dayLabel(getValue()),
      }),
      column.accessor('salaryStatus', {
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
    <PayrollOpsShell title="Employee salaries" description="Salary register from payroll setup.">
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
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="No salaries"
              description="Map employees to salary structures first."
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
