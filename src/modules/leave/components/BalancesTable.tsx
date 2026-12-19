import { createColumnHelper } from '@tanstack/react-table';
import { CalendarDays, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { TONE_STYLES } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import { LOW_BALANCE_DAYS } from '../constants/leave.constants';
import type { EmployeeBalances, LeavePolicy } from '../types/leave.types';
import { balanceFor, entitledDays, formatDays } from '../utils/leaveBalances';

const column = createColumnHelper<EmployeeBalances>();

const totalAvailable = (employee: EmployeeBalances) =>
  employee.balances.reduce((sum, balance) => sum + balance.available, 0);

interface BalancesTableProps {
  employees: EmployeeBalances[];
  policies: LeavePolicy[];
  departments: Option[];
  onOpen: (employee: EmployeeBalances) => void;
  onAdjust: (employee: EmployeeBalances) => void;
}

export function BalancesTable({
  employees,
  policies,
  departments,
  onOpen,
  onAdjust,
}: BalancesTableProps) {
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState<string>();
  const [leaveType, setLeaveType] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return employees.filter(
      (employee) =>
        (!department || employee.departmentId === department) &&
        (!leaveType || employee.balances.some((balance) => balance.code === leaveType)) &&
        (!needle ||
          employee.employee.fullName.toLowerCase().includes(needle) ||
          employee.employee.code.toLowerCase().includes(needle)),
    );
  }, [employees, search, department, leaveType]);

  const columns = useMemo(
    () => [
      column.accessor((row) => row.employee.fullName, {
        id: 'employee',
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <PersonCell
            className="min-w-52"
            name={original.employee.fullName}
            avatarUrl={original.employee.avatarUrl}
            subtitle={`${original.employee.code} · ${original.departmentName}`}
          />
        ),
      }),
      ...policies
        .filter((policy) => !leaveType || policy.code === leaveType)
        .map((policy) =>
          column.accessor((row) => balanceFor(row, policy.code)?.available ?? 0, {
            id: policy.code,
            header: policy.name,
            meta: { label: policy.name, headerClassName: 'min-w-32' },
            cell: ({ row: { original } }) => {
              const balance = balanceFor(original, policy.code);
              if (!balance) return <span className="text-muted-foreground">—</span>;
              const entitled = entitledDays(balance);
              const low = balance.available < LOW_BALANCE_DAYS;
              return (
                <ProgressCell
                  value={entitled ? (balance.available / entitled) * 100 : 0}
                  label={`${original.employee.fullName} ${policy.name}`}
                  fillClassName={TONE_STYLES[policy.tone].solid}
                  center={
                    <span className={cn('text-[11px]', low && 'text-destructive')}>
                      {balance.available}
                    </span>
                  }
                >
                  <span className="whitespace-nowrap tabular-nums">of {entitled} days</span>
                </ProgressCell>
              );
            },
          }),
        ),
      column.accessor((row) => row.balances.reduce((sum, balance) => sum + balance.pending, 0), {
        id: 'pending',
        header: 'Pending',
        meta: { label: 'Pending', cellClassName: 'whitespace-nowrap text-[13px] tabular-nums' },
        cell: ({ getValue }) =>
          getValue() ? (
            <span className="font-medium text-warning">{formatDays(getValue())}</span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      }),
      column.accessor(totalAvailable, {
        id: 'total',
        header: 'Total available',
        meta: {
          label: 'Total available',
          cellClassName: 'whitespace-nowrap text-[13px] font-semibold tabular-nums',
        },
        cell: ({ getValue }) => formatDays(getValue()),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={original.employee.fullName}
            actions={[
              {
                label: 'Adjust balance',
                icon: SlidersHorizontal,
                onSelect: () => onAdjust(original),
                permission: PERMISSIONS.LEAVE.MANAGE_BALANCES,
              },
            ]}
          />
        ),
      }),
    ],
    [policies, leaveType, onAdjust],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(row) => row.employee.id}
      onRowClick={onOpen}
      empty={
        <EmptyState
          icon={CalendarDays}
          title="No balances found"
          description="Try another name or department."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search by name or code" />}
          filters={
            <>
              <FilterSelect
                label="Departments"
                value={department}
                options={departments}
                onChange={setDepartment}
              />
              <FilterSelect
                label="Leave types"
                value={leaveType}
                options={policies.map((policy) => ({ value: policy.code, label: policy.name }))}
                onChange={setLeaveType}
              />
            </>
          }
        />
      )}
    />
  );
}
