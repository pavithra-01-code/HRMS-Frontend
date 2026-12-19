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
  type BonusRow,
  type LoanRow,
} from '@/services/hrms/payrollSetup';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { SegmentedTabButton, SegmentedTabList } from '../components/SegmentedTabs';
import { usePayrollAccess } from '../hooks/usePayrollOps';
import { dayLabel, money, payrollStatusTone } from '../utils/format';

const bonusColumn = createColumnHelper<BonusRow>();
const loanColumn = createColumnHelper<LoanRow>();

export default function BonusesLoansPage() {
  const [pane, setPane] = useState<'bonuses' | 'loans'>('bonuses');
  const [search, setSearch] = useState('');
  const access = usePayrollAccess();
  const bonuses = useQuery({
    queryKey: payrollSetupKeys.bonuses({}),
    queryFn: () => payrollSetupApi.bonuses({}),
  });
  const loans = useQuery({
    queryKey: payrollSetupKeys.loans({}),
    queryFn: () => payrollSetupApi.loans({}),
  });
  const show = access.data?.canViewAmounts !== false;
  const active = pane === 'bonuses' ? bonuses : loans;
  const needle = search.trim().toLowerCase();

  const bonusRows = useMemo(() => {
    const rows = bonuses.data?.items ?? [];
    return rows.filter(
      (row) =>
        !needle ||
        `${row.employeeName} ${row.bonusType}`.toLowerCase().includes(needle),
    );
  }, [bonuses.data?.items, needle]);

  const loanRows = useMemo(() => {
    const rows = loans.data?.items ?? [];
    return rows.filter(
      (row) =>
        !needle ||
        `${row.employeeName} ${row.loanType}`.toLowerCase().includes(needle),
    );
  }, [loans.data?.items, needle]);

  const bonusColumns = useMemo(
    () => [
      bonusColumn.accessor('employeeName', {
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      bonusColumn.accessor('bonusType', {
        header: 'Type',
        meta: { label: 'Type' },
      }),
      bonusColumn.accessor('amount', {
        header: 'Amount',
        meta: { label: 'Amount', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      bonusColumn.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge label={getValue()} tone={payrollStatusTone(getValue())} />
        ),
      }),
    ],
    [show],
  );

  const loanColumns = useMemo(
    () => [
      loanColumn.accessor('employeeName', {
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      loanColumn.accessor('loanType', {
        header: 'Type',
        meta: { label: 'Type' },
      }),
      loanColumn.accessor('principalAmount', {
        header: 'Principal',
        meta: { label: 'Principal', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      loanColumn.accessor('monthlyInstallment', {
        header: 'EMI',
        meta: { label: 'EMI', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      loanColumn.accessor('outstandingBalance', {
        header: 'Outstanding',
        meta: { label: 'Outstanding', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      loanColumn.accessor('startDate', {
        header: 'From',
        meta: { label: 'From', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => dayLabel(getValue()),
      }),
      loanColumn.accessor('status', {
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
      title="Bonuses & loans"
      description="Read-only register from payroll setup. Create/edit APIs are not exposed for bonuses/loans."
    >
      <SegmentedTabList>
        <SegmentedTabButton active={pane === 'bonuses'} onClick={() => setPane('bonuses')}>
          Bonuses
        </SegmentedTabButton>
        <SegmentedTabButton active={pane === 'loans'} onClick={() => setPane('loans')}>
          Loans
        </SegmentedTabButton>
      </SegmentedTabList>
      {active.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(active.error)}
        </p>
      ) : pane === 'bonuses' ? (
        <DataTable
          columns={bonusColumns}
          data={bonusRows}
          isLoading={bonuses.isLoading}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="No bonuses"
              description="No bonus rows returned by payroll setup."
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
      ) : (
        <DataTable
          columns={loanColumns}
          data={loanRows}
          isLoading={loans.isLoading}
          getRowId={(row) => row.id}
          empty={
            <EmptyState title="No loans" description="No loan rows returned by payroll setup." />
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
