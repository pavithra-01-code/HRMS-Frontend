import { createColumnHelper } from '@tanstack/react-table';
import { CircleCheck, CircleSlash, Clock, MapPin, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import {
  ATTENDANCE_FLAG_LABELS,
  ATTENDANCE_STATUS_META,
  ATTENDANCE_STATUS_OPTIONS,
  PUNCH_SOURCE_LABELS,
  type MarkableStatus,
} from '../constants/attendance.constants';
import type { AttendanceRecord } from '../types/attendance.types';
import { durationLabel } from '../utils/attendanceSummary';

const column = createColumnHelper<AttendanceRecord>();

interface AttendanceTableProps {
  records: AttendanceRecord[];
  departments: Option[];
  onMark: (record: AttendanceRecord, status: MarkableStatus) => void;
}

export function AttendanceTable({ records, departments, onMark }: AttendanceTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();
  const [department, setDepartment] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return records.filter(
      (record) =>
        (!status || record.status === status) &&
        (!department || record.departmentId === department) &&
        (!needle ||
          record.employee.fullName.toLowerCase().includes(needle) ||
          record.employee.code.toLowerCase().includes(needle)),
    );
  }, [records, search, status, department]);

  const columns = useMemo(
    () => [
      column.accessor((record) => record.employee.fullName, {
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
      column.accessor((record) => record.shift?.name ?? '', {
        id: 'shift',
        header: 'Shift',
        meta: { label: 'Shift', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) =>
          original.shift ? (
            <div>
              <p className="font-medium">{original.shift.name}</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {original.shift.start} – {original.shift.end}
              </p>
            </div>
          ) : (
            <span className="text-muted-foreground">Off</span>
          ),
      }),
      column.accessor((record) => record.checkIn ?? '', {
        id: 'checkIn',
        header: 'Check-in',
        meta: { label: 'Check-in', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) =>
          original.checkIn ? (
            <div>
              <p className="font-medium tabular-nums">{format.time(original.checkIn)}</p>
              {original.lateByMinutes > 0 && (
                <p className="text-xs font-medium text-warning">
                  {durationLabel(original.lateByMinutes)} late
                </p>
              )}
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      }),
      column.accessor((record) => record.checkOut ?? '', {
        id: 'checkOut',
        header: 'Check-out',
        meta: { label: 'Check-out', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) => (
          <span className={cn('tabular-nums', !original.checkOut && 'text-muted-foreground')}>
            {original.checkOut
              ? format.time(original.checkOut)
              : original.checkIn
                ? 'In office'
                : '—'}
          </span>
        ),
      }),
      column.accessor('workedMinutes', {
        header: 'Worked',
        meta: { label: 'Worked', cellClassName: 'whitespace-nowrap text-[13px] tabular-nums' },
        cell: ({ getValue }) => durationLabel(getValue()),
      }),
      column.accessor((record) => record.source ?? '', {
        id: 'source',
        header: 'Source',
        meta: { label: 'Source', cellClassName: 'text-[13px]' },
        cell: ({ row: { original } }) =>
          original.source ? (
            <div className="min-w-32">
              <p>{PUNCH_SOURCE_LABELS[original.source]}</p>
              {original.location && (
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3" aria-hidden />
                  {original.location}
                </p>
              )}
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ row: { original } }) => (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge
              tone={ATTENDANCE_STATUS_META[original.status].tone}
              label={ATTENDANCE_STATUS_META[original.status].label}
            />
            {original.flags.map((flag) => (
              <span key={flag} className="flex items-center gap-1 text-xs text-warning">
                <TriangleAlert className="size-3" aria-hidden />
                {ATTENDANCE_FLAG_LABELS[flag]}
              </span>
            ))}
            {original.correction && (
              <span className="text-xs text-muted-foreground">
                Corrected by {original.correction.by}
              </span>
            )}
          </div>
        ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) =>
          original.status === 'ON_LEAVE' || original.status === 'WEEKLY_OFF' ? null : (
            <DataTableRowActions
              label={original.employee.fullName}
              actions={[
                {
                  label: 'Mark present',
                  icon: CircleCheck,
                  onSelect: () => onMark(original, 'PRESENT'),
                  permission: PERMISSIONS.ATTENDANCE.MANAGE,
                },
                {
                  label: 'Mark half day',
                  icon: Clock,
                  onSelect: () => onMark(original, 'HALF_DAY'),
                  permission: PERMISSIONS.ATTENDANCE.MANAGE,
                },
                {
                  label: 'Mark absent',
                  icon: CircleSlash,
                  onSelect: () => onMark(original, 'ABSENT'),
                  permission: PERMISSIONS.ATTENDANCE.MANAGE,
                  destructive: true,
                },
              ]}
            />
          ),
      }),
    ],
    [format, onMark],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(record) => record.id}
      empty={
        <EmptyState
          icon={Clock}
          title="No attendance records"
          description="Try a different status or department."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search by name or code" />}
          filters={
            <>
              <FilterSelect
                label="Statuses"
                value={status}
                options={ATTENDANCE_STATUS_OPTIONS}
                onChange={setStatus}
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
