import { createColumnHelper } from '@tanstack/react-table';
import { CalendarDays, Check, Eye, Pencil, X } from 'lucide-react';
import { useMemo } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';

import {
  ACTIVE_META,
  LEAVE_ACCRUAL_LABELS,
  LEAVE_EMPLOYMENT_LABELS,
  LEAVE_GENDER_LABELS,
} from '../constants/time.constants';
import type { LeaveType } from '../types/time.types';
import { leaveQuotaLabel } from '../utils/timeMasters';

const column = createColumnHelper<LeaveType>();

function YesNo({ value, label }: { value: boolean; label: string }) {
  return value ? (
    <Check className="size-4 text-success" aria-label={`${label}: yes`} />
  ) : (
    <X className="size-4 text-muted-foreground" aria-label={`${label}: no`} />
  );
}

interface LeaveTypesTableProps {
  leaveTypes: LeaveType[];
  onEdit: (leaveType: LeaveType) => void;
}

export function LeaveTypesTable({ leaveTypes, onEdit }: LeaveTypesTableProps) {
  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Leave type',
        meta: { label: 'Leave type' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="flex min-w-48 items-center gap-3">
            <span
              className={cn(
                'flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg px-1.5 font-mono text-xs font-semibold',
                TONE_STYLES[original.tone].soft,
              )}
            >
              {original.code}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold">{original.name}</p>
              <p className="text-xs text-muted-foreground">
                {original.paid ? 'Paid' : 'Unpaid'} · {LEAVE_GENDER_LABELS[original.gender]}
              </p>
            </div>
          </div>
        ),
      }),
      column.accessor('annualQuota', {
        header: 'Quota / year',
        meta: { label: 'Quota / year', cellClassName: 'whitespace-nowrap text-[13px] font-medium' },
        cell: ({ row: { original } }) => leaveQuotaLabel(original),
      }),
      column.accessor('accrual', {
        header: 'Accrual',
        meta: { label: 'Accrual', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => LEAVE_ACCRUAL_LABELS[getValue()],
      }),
      column.accessor('carryForwardCap', {
        header: 'Carry forward',
        meta: { label: 'Carry forward', cellClassName: 'text-[13px] tabular-nums' },
        cell: ({ getValue }) =>
          getValue() ? (
            `Up to ${getValue()} days`
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      }),
      column.accessor('encashable', {
        header: 'Encashable',
        meta: { label: 'Encashable' },
        cell: ({ getValue }) => <YesNo value={getValue()} label="Encashable" />,
      }),
      column.accessor('employmentScope', {
        header: 'Applies to',
        meta: { label: 'Applies to', cellClassName: 'text-[13px] min-w-36' },
        cell: ({ getValue }) => LEAVE_EMPLOYMENT_LABELS[getValue()],
      }),
      column.accessor((leave) => (leave.active ? 'ACTIVE' : 'INACTIVE'), {
        id: 'status',
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge tone={ACTIVE_META[getValue()].tone} label={ACTIVE_META[getValue()].label} />
        ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={original.name}
            actions={[
              {
                label: 'View',
                icon: Eye,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.TIME_CONFIG.MANAGE,
              },
              {
                label: 'Edit',
                icon: Pencil,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.TIME_CONFIG.MANAGE,
              },
            ]}
          />
        ),
      }),
    ],
    [onEdit],
  );

  return (
    <DataTable
      columns={columns}
      data={leaveTypes}
      getRowId={(leave) => leave.id}
      empty={
        <EmptyState
          icon={CalendarDays}
          title="No leave types yet"
          description="Add earned, casual and sick leave to get started."
        />
      }
    />
  );
}
