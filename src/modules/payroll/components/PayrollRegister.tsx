import { createColumnHelper } from '@tanstack/react-table';
import { Eye, PauseCircle, PlayCircle, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import { PAYROLL_FLAG_META, PAYROLL_FLAG_OPTIONS } from '../constants/payroll.constants';
import type { PayrollEntry } from '../types/payroll.types';
import { isUnusualVariance, percentLabel, variance } from '../utils/payrollTotals';

const column = createColumnHelper<PayrollEntry>();

interface PayrollRegisterProps {
  entries: PayrollEntry[];
  departments: Option[];
  flag?: string;
  onFlagChange: (flag: string | undefined) => void;
  /** Holds can change until the run is approved. */
  editable: boolean;
  onOpen: (entry: PayrollEntry) => void;
  onToggleHold: (entry: PayrollEntry) => void;
}

export function PayrollRegister({
  entries,
  departments,
  flag,
  onFlagChange,
  editable,
  onOpen,
  onToggleHold,
}: PayrollRegisterProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return entries.filter(
      (entry) =>
        (!department || entry.departmentId === department) &&
        (!flag || entry.flags.some((item) => item === flag)) &&
        (!needle ||
          entry.employee.fullName.toLowerCase().includes(needle) ||
          entry.employee.code.toLowerCase().includes(needle)),
    );
  }, [entries, search, department, flag]);

  const columns = useMemo(
    () => [
      column.accessor((entry) => entry.employee.fullName, {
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
      column.accessor('payDays', {
        header: 'Pay days',
        meta: { label: 'Pay days', cellClassName: 'whitespace-nowrap text-[13px] tabular-nums' },
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-medium">{original.payDays}</p>
            {original.lopDays > 0 && <p className="text-xs text-warning">{original.lopDays} LOP</p>}
          </div>
        ),
      }),
      column.accessor('gross', {
        header: 'Gross',
        meta: { label: 'Gross', cellClassName: 'whitespace-nowrap text-[13px] tabular-nums' },
        cell: ({ getValue }) => format.currency(getValue()),
      }),
      column.accessor('totalDeductions', {
        header: 'Deductions',
        meta: {
          label: 'Deductions',
          cellClassName: 'whitespace-nowrap text-[13px] text-muted-foreground tabular-nums',
        },
        cell: ({ getValue }) => `− ${format.currency(getValue())}`,
      }),
      column.accessor('net', {
        header: 'Net pay',
        meta: {
          label: 'Net pay',
          cellClassName: 'whitespace-nowrap text-[13px] font-semibold tabular-nums',
        },
        cell: ({ getValue }) => format.currency(getValue()),
      }),
      column.accessor((entry) => variance(entry) ?? 0, {
        id: 'variance',
        header: 'vs last month',
        meta: {
          label: 'vs last month',
          cellClassName: 'whitespace-nowrap text-[13px] tabular-nums',
        },
        cell: ({ row: { original } }) => {
          const change = variance(original);
          if (change === undefined) return <span className="text-muted-foreground">New</span>;
          return (
            <span
              className={cn(
                'font-medium',
                isUnusualVariance(change)
                  ? 'text-violet'
                  : change === 0
                    ? 'text-muted-foreground'
                    : 'text-foreground',
              )}
            >
              {change === 0 ? 'No change' : percentLabel(change)}
            </span>
          );
        },
      }),
      column.display({
        id: 'flags',
        header: 'Flags',
        meta: { label: 'Flags' },
        cell: ({ row: { original } }) =>
          original.flags.length ? (
            <div className="flex max-w-56 flex-wrap gap-1">
              {original.flags.map((item) => (
                <StatusBadge
                  key={item}
                  tone={PAYROLL_FLAG_META[item].tone}
                  label={PAYROLL_FLAG_META[item].label}
                  dot={false}
                />
              ))}
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const actions: RowAction[] = [
            { label: 'View', icon: Eye, onSelect: () => onOpen(original) },
          ];
          if (editable) {
            actions.push({
              label: original.held ? 'Release salary' : 'Hold salary',
              icon: original.held ? PlayCircle : PauseCircle,
              onSelect: () => onToggleHold(original),
              permission: PERMISSIONS.PAYROLL.PROCESS,
              destructive: !original.held,
            });
          }
          return <DataTableRowActions label={original.employee.fullName} actions={actions} />;
        },
      }),
    ],
    [format, editable, onOpen, onToggleHold],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(entry) => entry.employee.id}
      onRowClick={onOpen}
      empty={
        <EmptyState
          icon={Wallet}
          title="No payslips match"
          description="Clear the flag or department filter to see everyone."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search name, code or email" />}
          filters={
            <>
              <FilterSelect
                label="Flags"
                value={flag}
                options={PAYROLL_FLAG_OPTIONS}
                onChange={onFlagChange}
              />
              <FilterSelect
                label="Departments"
                value={department}
                options={departments}
                onChange={setDepartment}
              />
            </>
          }
        />
      )}
    />
  );
}
