import { createColumnHelper } from '@tanstack/react-table';
import { UserMinus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  EXIT_STAGE_META,
  EXIT_STAGE_OPTIONS,
  EXIT_TYPE_META,
  EXIT_TYPE_OPTIONS,
  SETTLEMENT_STATUS_META,
  type ExitStage,
} from '../constants/offboarding.constants';
import type { ExitCase } from '../types/offboarding.types';
import type { NoticeProgress, SettlementTotals } from '../utils/exitProgress';
import { ClearanceDots } from './ClearanceDots';

export interface ExitRow {
  exit: ExitCase;
  stage: ExitStage;
  notice: NoticeProgress;
  totals: SettlementTotals;
}

const column = createColumnHelper<ExitRow>();

function daysLeftLabel(daysLeft: number) {
  if (daysLeft > 1) return `${daysLeft} days left`;
  if (daysLeft === 1) return 'Tomorrow';
  if (daysLeft === 0) return 'Today';
  return `${-daysLeft} days ago`;
}

interface ExitsTableProps {
  rows: ExitRow[];
  onOpen: (exit: ExitCase) => void;
}

export function ExitsTable({ rows, onOpen }: ExitsTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState<string>();
  const [type, setType] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter(
      (row) =>
        (!stage || row.stage === stage) &&
        (!type || row.exit.exitType === type) &&
        (!needle ||
          row.exit.employee.fullName.toLowerCase().includes(needle) ||
          row.exit.employee.code.toLowerCase().includes(needle)),
    );
  }, [rows, search, stage, type]);

  const columns = useMemo(
    () => [
      column.accessor((row) => row.exit.employee.fullName, {
        id: 'employee',
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const { employee } = original.exit;
          return (
            <div className="flex min-w-52 items-center gap-3">
              <PreviewableEmployeeAvatar
                name={employee.fullName}
                src={employee.avatarUrl}
                employee={employee}
              />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold">{employee.fullName}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {employee.designation} · {employee.departmentName}
                </p>
              </div>
            </div>
          );
        },
      }),
      column.accessor((row) => row.exit.exitType, {
        id: 'type',
        header: 'Exit type',
        meta: { label: 'Exit type' },
        cell: ({ row: { original } }) => (
          <div className="space-y-1">
            <StatusBadge
              tone={EXIT_TYPE_META[original.exit.exitType].tone}
              label={EXIT_TYPE_META[original.exit.exitType].label}
              dot={false}
            />
            <p className="truncate text-xs text-muted-foreground">{original.exit.reason}</p>
          </div>
        ),
      }),
      column.accessor((row) => row.exit.lastWorkingDay, {
        id: 'lastWorkingDay',
        header: 'Last working day',
        meta: { label: 'Last working day', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-medium">{format.date(original.exit.lastWorkingDay)}</p>
            <p
              className={cn(
                'text-xs text-muted-foreground',
                original.notice.daysLeft >= 0 &&
                  original.notice.daysLeft <= 7 &&
                  'font-medium text-warning',
              )}
            >
              {daysLeftLabel(original.notice.daysLeft)}
            </p>
          </div>
        ),
      }),
      column.accessor(
        (row) =>
          row.notice.planned === 0
            ? 1
            : row.notice.served / Math.max(1, row.notice.planned),
        {
          id: 'notice',
          header: 'Notice served',
          meta: { label: 'Notice served', headerClassName: 'min-w-36' },
          cell: ({ row: { original } }) => {
            const { served, planned, shortfall } = original.notice;
            if (planned === 0) {
              return <p className="text-xs text-muted-foreground">No notice period</p>;
            }
            return (
              <ProgressCell
                value={planned ? (served / planned) * 100 : 100}
                label={`${original.exit.employee.fullName} notice served`}
              >
                <span className="block whitespace-nowrap">
                  <span className="font-medium text-foreground">{served}</span> of {planned} days
                </span>
                {shortfall > 0 && original.exit.exitType === 'RESIGNATION' && (
                  <span className="block text-warning">{shortfall}d short</span>
                )}
              </ProgressCell>
            );
          },
        },
      ),
      column.accessor(
        (row) => row.exit.clearances.filter((item) => item.status === 'CLEARED').length,
        {
          id: 'clearance',
          header: 'Clearance',
          meta: { label: 'Clearance' },
          cell: ({ row: { original } }) => <ClearanceDots clearances={original.exit.clearances} />,
        },
      ),
      column.accessor((row) => row.totals.net, {
        id: 'settlement',
        header: 'F&F payable',
        meta: { label: 'F&F payable', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) => {
          const recoverable = original.totals.net < 0;
          return (
            <div>
              <p className={cn('font-semibold tabular-nums', recoverable && 'text-destructive')}>
                {format.currency(Math.abs(original.totals.net))}
              </p>
              <p className="text-xs text-muted-foreground">
                {recoverable ? 'Recoverable · ' : ''}
                {SETTLEMENT_STATUS_META[original.exit.settlement.status].label}
              </p>
            </div>
          );
        },
      }),
      column.accessor('stage', {
        header: 'Stage',
        meta: { label: 'Stage' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={EXIT_STAGE_META[getValue()].tone}
            label={EXIT_STAGE_META[getValue()].label}
          />
        ),
      }),
    ],
    [format],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(row) => row.exit.id}
      onRowClick={(row) => onOpen(row.exit)}
      empty={
        <EmptyState
          icon={UserMinus}
          title="No exits found"
          description="Exits you initiate appear here until the employee is relieved."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search name, code or email" />}
          filters={
            <>
              <FilterSelect
                label="Stages"
                value={stage}
                options={EXIT_STAGE_OPTIONS}
                onChange={setStage}
              />
              <FilterSelect
                label="Exit types"
                value={type}
                options={EXIT_TYPE_OPTIONS}
                onChange={setType}
              />
            </>
          }
        />
      )}
    />
  );
}
