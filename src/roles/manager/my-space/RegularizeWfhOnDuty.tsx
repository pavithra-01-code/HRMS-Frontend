import { createColumnHelper } from '@tanstack/react-table';
import { CalendarCheck, Clock3, House, MapPin, type LucideIcon } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

import { ManagerScreen } from '../components/ManagerScreen';
import { SectionCard } from '../components/SectionCard';
import { Field, NativeSelect } from './Field';

interface RequestRow {
  id: string;
  ref: string;
  kind: string;
  /** yyyy-MM-dd */
  date: string;
  note: string;
  /** yyyy-MM-dd */
  submitted: string;
  approver: string;
  status: string;
  tone: StatusTone;
}

const APPROVER = 'Ramesh V';

const KIND_ICONS: Record<string, LucideIcon> = {
  Regularize: Clock3,
  'Work from home': House,
  'On duty': MapPin,
};

const INITIAL: RequestRow[] = [];

const REF_PREFIX: Record<string, string> = {
  Regularize: 'REG',
  'Work from home': 'WFH',
  'On duty': 'OD',
};

const column = createColumnHelper<RequestRow>();

const optionsOf = (values: readonly string[]): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

const monthOf = (date: string) => date.slice(0, 7);

/** E-5 · Regularize, work from home and on duty. */
export default function RegularizeWfhOnDuty() {
  const format = useFormatters();
  const [rows, setRows] = useState(INITIAL);
  const [kind, setKind] = useState('Work from home');
  const [date, setDate] = useState('2026-10-16');
  const [note, setNote] = useState('');
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [type, setType] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [month, setMonth] = useState<string>();

  const withdraw = useCallback((row: RequestRow) => {
    setRows((current) => current.filter((item) => item.id !== row.id));
    notify.success('Request withdrawn');
  }, []);

  const monthOptions: Option[] = [...new Set(rows.map((row) => monthOf(row.date)))]
    .sort()
    .map((value) => ({ value, label: format.pattern(`${value}-01T00:00:00`, 'MMMM yyyy') }));

  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!type || row.kind === type) &&
      (!status || row.status === status) &&
      (!month || monthOf(row.date) === month) &&
      `${row.kind} ${row.ref} ${row.note}`.toLowerCase().includes(needle),
  );

  const columns = useMemo(
    () => [
      column.accessor('kind', {
        header: 'Type',
        meta: { label: 'Type' },
        cell: ({ row }) => {
          const Icon = KIND_ICONS[row.original.kind] ?? CalendarCheck;
          return (
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{row.original.kind}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {row.original.ref}
                </span>
              </span>
            </span>
          );
        },
      }),
      column.accessor('date', {
        header: 'When',
        meta: { label: 'When' },
        cell: ({ getValue }) => (
          <span className="text-[13px] whitespace-nowrap">
            {format.date(`${getValue()}T00:00:00`)}
            <span className="block text-xs text-muted-foreground">
              {format.pattern(`${getValue()}T00:00:00`, 'EEEE')}
            </span>
          </span>
        ),
      }),
      column.accessor('note', {
        header: 'Note',
        meta: { label: 'Note', gridStacked: true },
        enableSorting: false,
        cell: ({ getValue }) =>
          getValue() ? (
            <span className="text-[13px]">{getValue()}</span>
          ) : (
            <span className="text-xs text-muted-foreground">No note</span>
          ),
      }),
      column.accessor('submitted', {
        header: 'Submitted',
        meta: { label: 'Submitted' },
        cell: ({ getValue }) => (
          <span className="text-[13px] whitespace-nowrap">
            {format.date(`${getValue()}T00:00:00`)}
          </span>
        ),
      }),
      column.accessor('approver', {
        header: 'Approver',
        meta: { label: 'Approver' },
        cell: ({ getValue }) => (
          <span className="flex min-w-0 items-center gap-2">
            <PersonAvatar name={getValue()} size="sm" />
            <span className="truncate text-[13px]">{getValue()}</span>
          </span>
        ),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ row }) => <StatusBadge label={row.original.status} tone={row.original.tone} />,
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) =>
          row.original.status === 'Pending' ? (
            <Button variant="outline" size="sm" onClick={() => withdraw(row.original)}>
              Withdraw
            </Button>
          ) : null,
      }),
    ],
    [format, withdraw],
  );

  return (
    <ManagerScreen
      title="Regularize · WFH · On duty"
      description="Fix a missed punch, or record a day you worked from home or on duty."
    >
      <SectionCard title="New request">
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            setRows((current) => [
              {
                id: `r-${Date.now()}`,
                ref: `${REF_PREFIX[kind] ?? 'REQ'}-2026-${String(300 + current.length)}`,
                kind,
                date,
                note: note.trim(),
                submitted: '2026-10-13',
                approver: APPROVER,
                status: 'Pending',
                tone: 'warning',
              },
              ...current,
            ]);
            setNote('');
            notify.success('Request submitted');
          }}
        >
          <Field label="Type">
            <NativeSelect value={kind} onChange={(event) => setKind(event.target.value)}>
              <option>Regularize</option>
              <option>Work from home</option>
              <option>On duty</option>
            </NativeSelect>
          </Field>
          <Field label="Date">
            <Input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </Field>
          <Field label="Note" className="sm:col-span-2">
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Client visit, missed punch, or the reason for working from home"
            />
          </Field>
          <div>
            <Button type="submit">Submit request</Button>
          </div>
        </form>
      </SectionCard>

      <section className="space-y-3" aria-labelledby="your-requests-heading">
        <div className="space-y-0.5">
          <h2 id="your-requests-heading" className="text-base font-semibold">
            Your requests
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Regularizations, work from home and on-duty days you have raised
          </p>
        </div>
        <DataTable
          columns={columns}
          data={visible}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              icon={CalendarCheck}
              title="No requests match"
              description="Try another type, status, month or search."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput key={searchKey} onSearch={setQuery} placeholder="Search requests" />
              }
              filters={
                <FilterPanel
                  activeCount={[type, status, month].filter(Boolean).length}
                  onReset={() => {
                    setType(undefined);
                    setStatus(undefined);
                    setMonth(undefined);
                    setQuery('');
                    setSearchKey((key) => key + 1);
                  }}
                >
                  <FilterSelect
                    label="Types"
                    value={type}
                    options={optionsOf(rows.map((row) => row.kind))}
                    onChange={setType}
                  />
                  <FilterSelect
                    label="Statuses"
                    value={status}
                    options={optionsOf(rows.map((row) => row.status))}
                    onChange={setStatus}
                  />
                  <FilterSelect
                    label="Months"
                    value={month}
                    options={monthOptions}
                    onChange={setMonth}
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
