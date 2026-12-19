import { createColumnHelper } from '@tanstack/react-table';
import { BadgeCheck, Clock3, Download, UserRound, Users, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { exportTable } from '@/roles/common/demoExport';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';
import { OVERTIME, type OvertimeRow } from '../data/managerDemo';

const column = createColumnHelper<OvertimeRow>();

const optionsOf = (values: readonly string[]): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

/** dd/MM/yyyy → yyyy-MM-dd, so dates sort in calendar order. */
const sortableDate = (date: string) => date.split('/').reverse().join('-');

/** M-6 · Overtime & Expense Review. */
export default function OvertimeAndExpenseReview() {
  const [rows, setRows] = useState(OVERTIME);
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [status, setStatus] = useState<string>();
  const [squad, setSquad] = useState<string>();
  const [date, setDate] = useState<string>();

  const decide = useCallback((row: OvertimeRow, approved: boolean) => {
    setRows((current) => current.filter((item) => item.id !== row.id));
    notify.success(`${row.name}'s overtime ${approved ? 'approved' : 'rejected'}`);
  }, []);

  const dateOptions: Option[] = [...new Set(rows.map((row) => row.date))]
    .sort((a, b) => sortableDate(a).localeCompare(sortableDate(b)))
    .map((value) => ({ value, label: value }));

  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!status || row.status === status) &&
      (!squad || row.squad === squad) &&
      (!date || row.date === date) &&
      `${row.name} ${row.code} ${row.department} ${row.squad} ${row.reason} ${row.location}`
        .toLowerCase()
        .includes(needle),
  );

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Employee',
        meta: { label: 'Employee' },
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <PersonAvatar name={row.original.name} size="sm" />
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.original.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {row.original.code}
              </span>
            </span>
          </span>
        ),
      }),
      column.accessor((row) => sortableDate(row.date), {
        id: 'date',
        header: 'Date',
        meta: { label: 'Date' },
        cell: ({ row }) => (
          <span className="text-[13px] whitespace-nowrap">{row.original.date}</span>
        ),
      }),
      column.accessor(() => 'Aetram Infotech', {
        id: 'organization',
        header: 'Organization',
        meta: { label: 'Organization' },
        enableSorting: false,
        cell: ({ getValue }) => <span className="text-[13px]">{getValue()}</span>,
      }),
      column.accessor('department', {
        header: 'Department',
        meta: { label: 'Department' },
        cell: ({ row }) => (
          <span className="text-[13px]">
            {row.original.department}
            <span className="block text-xs text-muted-foreground">{row.original.squad} squad</span>
          </span>
        ),
      }),
      column.accessor('reason', {
        header: 'Reason',
        meta: { label: 'Reason', gridStacked: true },
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-[13px]">
            {row.original.reason}
            <span className="block text-xs text-muted-foreground">{row.original.location}</span>
          </span>
        ),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ row }) => (
          <StatusBadge tone={row.original.statusTone} label={row.original.status} />
        ),
      }),
      column.accessor('in', {
        header: 'Check in',
        meta: { label: 'Check in' },
        cell: ({ getValue }) => <span className="text-[13px] tabular-nums">{getValue()}</span>,
      }),
      column.accessor('out', {
        header: 'Check out',
        meta: { label: 'Check out' },
        cell: ({ getValue }) => <span className="text-[13px] tabular-nums">{getValue()}</span>,
      }),
      column.accessor((row) => Number.parseFloat(row.hours), {
        id: 'hours',
        header: 'Hours',
        meta: { label: 'Hours' },
        cell: ({ row }) => <span className="text-[13px] tabular-nums">{row.original.hours}</span>,
      }),
      column.accessor((row) => Number.parseFloat(row.ot.replace('+', '')) || 0, {
        id: 'ot',
        header: 'OT',
        meta: { label: 'Overtime' },
        cell: ({ row }) => (
          <span className="text-[13px] font-medium tabular-nums">{row.original.ot}</span>
        ),
      }),
      column.accessor('payout', {
        header: 'OT pay',
        meta: { label: 'OT pay' },
        enableSorting: false,
        cell: ({ getValue }) => (
          <span className="text-[13px] whitespace-nowrap tabular-nums">{getValue()}</span>
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Approve ${row.original.name}`}
              onClick={() => decide(row.original, true)}
            >
              <BadgeCheck aria-hidden />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Reject ${row.original.name}`}
              onClick={() => decide(row.original, false)}
            >
              <X aria-hidden />
            </Button>
          </div>
        ),
      }),
    ],
    [decide],
  );

  return (
    <ManagerScreen
      title="Overtime & expense review"
      documentTitle="Overtime & Expense Review"
      description="Engineering overtime and expense claims that need your Level 2 approval before payroll."
      actions={
        <Button
          variant="outline"
          onClick={() =>
            exportTable(
              'overtime-log.csv',
              visible,
              [
                { header: 'Employee', value: (row) => row.name },
                { header: 'Squad', value: (row) => row.squad },
                { header: 'Date', value: (row) => row.date },
                { header: 'Hours', value: (row) => row.hours },
                { header: 'Reason', value: (row) => row.reason },
                { header: 'Status', value: (row) => row.status },
              ],
              'Overtime log exported',
            )
          }
        >
          <Download aria-hidden /> Export
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-7">
        <ManagerStat label="Engineering staff" value="42" icon={Users} />
        <ManagerStat label="Clocked in" value="1" icon={Clock3} tone="info" />
        <ManagerStat label="Present" value="1" icon={BadgeCheck} tone="success" />
        <ManagerStat label="Absent" value="0" icon={X} tone="danger" />
        <ManagerStat label="Late" value="0" icon={Clock3} tone="warning" />
        <ManagerStat label="On leave" value="1" icon={UserRound} tone="info" />
        <ManagerStat label="Unmarked" value="2" icon={UserRound} />
      </div>

      <section className="space-y-3" aria-labelledby="overtime-log-heading">
        <div className="space-y-0.5">
          <h2 id="overtime-log-heading" className="text-base font-semibold">
            Overtime log
          </h2>
          <p className="text-[13px] text-muted-foreground">OT above 9h shift length</p>
        </div>
        <DataTable
          columns={columns}
          data={visible}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              icon={Clock3}
              title="No overtime to review"
              description="Try another status, squad, date or search."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput key={searchKey} onSearch={setQuery} placeholder="Search overtime" />
              }
              filters={
                <FilterPanel
                  activeCount={[status, squad, date].filter(Boolean).length}
                  onReset={() => {
                    setStatus(undefined);
                    setSquad(undefined);
                    setDate(undefined);
                    setQuery('');
                    setSearchKey((key) => key + 1);
                  }}
                >
                  <FilterSelect
                    label="Statuses"
                    value={status}
                    options={optionsOf(rows.map((row) => row.status))}
                    onChange={setStatus}
                  />
                  <FilterSelect
                    label="Squads"
                    value={squad}
                    options={optionsOf(rows.map((row) => row.squad))}
                    onChange={setSquad}
                  />
                  <FilterSelect
                    label="Dates"
                    value={date}
                    options={dateOptions}
                    onChange={setDate}
                  />
                </FilterPanel>
              }
            />
          )}
        />
      </section>
    </ManagerScreen>
  );
}
