import { createColumnHelper } from '@tanstack/react-table';
import { format, parseISO } from 'date-fns';
import { CalendarClock, CheckCircle2, Clock3, Plus, Timer, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';

import { MemberStat } from '../../components/MemberStat';

import {
  HOURLY_MONTHLY_QUOTA,
  REQUEST_META,
  STATUS_TONE,
  minutesOfTime,
  type AttendanceRequest,
  type RequestKind,
} from './attendanceRequests';
import { clockOf, durationOf } from './attendanceData';
import { requestHeading } from './requestDisplay';

const column = createColumnHelper<AttendanceRequest>();

const dateText = (value: string) => format(parseISO(value), 'dd MMM yyyy');

interface RequestsTabProps {
  kind: RequestKind;
  rows: AttendanceRequest[];
  onNew: () => void;
  onWithdraw?: (row: AttendanceRequest) => void;
  /** Closed work minutes by yyyy-MM-dd, used as "Hours old" on regularization. */
  hoursByDate?: Record<string, number>;
}

/** One request type: totals, then the history with withdraw for anything still pending. */
export function RequestsTab({ kind, rows, onNew, onWithdraw, hoursByDate }: RequestsTabProps) {
  const [query, setQuery] = useState('');
  const meta = REQUEST_META[kind];
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) =>
    `${requestHeading(row.kind, row.date, row.reason)} ${row.reason} ${row.location ?? ''} ${row.status} ${row.date}`
      .toLowerCase()
      .includes(needle),
  );
  const count = (status: AttendanceRequest['status']) =>
    rows.filter((row) => row.status === status).length;
  const thisMonth = format(new Date(), 'yyyy-MM');
  const usedThisMonth = rows.filter(
    (row) => row.date.startsWith(thisMonth) && row.status !== 'Rejected',
  ).length;

  const columns = useMemo(
    () => [
      column.accessor('id', {
        header: 'Request',
        meta: { label: 'Request' },
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarClock className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">
                {requestHeading(row.original.kind, row.original.date, row.original.reason)}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                Submitted {dateText(row.original.submitted)}
              </span>
            </span>
          </span>
        ),
      }),
      column.accessor('date', {
        header: 'Date',
        meta: { label: 'Date' },
        cell: ({ getValue }) => (
          <span className="text-[13px] whitespace-nowrap">{dateText(getValue())}</span>
        ),
      }),
      column.accessor((row) => `${row.from}-${row.to}`, {
        id: 'window',
        header:
          kind === 'regularization'
            ? 'Check-in – Check-out'
            : kind === 'wfh'
              ? 'Dates'
              : 'Window',
        meta: { label: kind === 'wfh' ? 'Dates' : 'Window' },
        enableSorting: false,
        cell: ({ row }) =>
          kind === 'wfh' ? (
            <span className="text-[13px] whitespace-nowrap">
              {dateText(row.original.date)}
              {row.original.endDate && row.original.endDate !== row.original.date
                ? ` – ${dateText(row.original.endDate)}`
                : ''}
            </span>
          ) : (
            <span className="text-[13px] whitespace-nowrap tabular-nums">
              {clockOf(minutesOfTime(row.original.from))} – {clockOf(minutesOfTime(row.original.to))}
            </span>
          ),
      }),
      ...(kind === 'regularization'
        ? [
            column.accessor((row) => hoursByDate?.[row.date] ?? 0, {
              id: 'hoursOld',
              header: 'Hours old',
              meta: { label: 'Hours old' },
              cell: ({ getValue }) => (
                <span className="text-[13px] tabular-nums">{durationOf(getValue())}</span>
              ),
            }),
            column.accessor(
              (row) => Math.max(0, minutesOfTime(row.to) - minutesOfTime(row.from)),
              {
                id: 'hoursNew',
                header: 'Hours new',
                meta: { label: 'Hours new' },
                cell: ({ getValue }) => (
                  <span className="text-[13px] tabular-nums">{durationOf(getValue())}</span>
                ),
              },
            ),
            column.display({
              id: 'statusOld',
              header: 'Status old',
              meta: { label: 'Status old' },
              cell: () => <span className="text-[13px]">Present</span>,
            }),
            column.display({
              id: 'statusNew',
              header: 'Status new',
              meta: { label: 'Status new' },
              cell: () => <span className="text-[13px]">Present</span>,
            }),
          ]
        : []),
      column.accessor('reason', {
        header: kind === 'onduty' ? 'Reason & location' : 'Reason',
        meta: { label: 'Reason', gridStacked: true },
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-[13px]">
            {row.original.reason}
            {row.original.location && (
              <span className="block text-xs text-muted-foreground">{row.original.location}</span>
            )}
          </span>
        ),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => <StatusBadge label={getValue()} tone={STATUS_TONE[getValue()]} />,
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right', label: 'Actions' },
        cell: ({ row }) =>
          row.original.status === 'Pending' && onWithdraw ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onWithdraw(row.original)}
            >
              Withdraw
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">{row.original.status}</span>
          ),
      }),
    ],
    [hoursByDate, kind, onWithdraw],
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MemberStat label="Pending" value={String(count('Pending'))} icon={Clock3} tone="warning" />
        <MemberStat
          label="Approved"
          value={String(count('Approved'))}
          icon={CheckCircle2}
          tone="success"
        />
        <MemberStat label="Rejected" value={String(count('Rejected'))} icon={X} tone="danger" />
        {kind === 'hourly' ? (
          <MemberStat
            label="Quota left this month"
            value={`${Math.max(0, HOURLY_MONTHLY_QUOTA - usedThisMonth)} of ${HOURLY_MONTHLY_QUOTA}`}
            footnote="Up to 2 hours each"
            icon={Timer}
          />
        ) : (
          <MemberStat
            label="This month"
            value={String(usedThisMonth)}
            footnote="Requests raised"
            icon={Timer}
          />
        )}
      </div>
      <DataTable
        columns={columns}
        data={visible}
        getRowId={(row) => row.id}
        empty={
          <EmptyState
            icon={CalendarClock}
            title={needle ? 'No requests match' : `No ${meta.tab.toLowerCase()} requests yet`}
            description={meta.empty}
          />
        }
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={<SearchInput onSearch={setQuery} placeholder="Search requests" />}
            actions={
              <Button type="button" onClick={onNew}>
                <Plus />
                {meta.action}
              </Button>
            }
          />
        )}
      />
    </div>
  );
}
