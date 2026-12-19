import { createColumnHelper } from '@tanstack/react-table';
import { ClipboardList, Undo2 } from 'lucide-react';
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

import { SectionCard } from '../components/SectionCard';
import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { Field, NativeSelect } from './Field';

interface RequestRow {
  id: string;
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

const APPROVER = 'Arjun Mehta';

const INITIAL: RequestRow[] = [];

const column = createColumnHelper<RequestRow>();

const optionsOf = (values: readonly string[]): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

const todayIso = () => new Date().toISOString().slice(0, 10);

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

  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!type || row.kind === type) &&
      (!status || row.status === status) &&
      `${row.kind} ${row.note}`.toLowerCase().includes(needle),
  );

  const withdraw = useCallback((id: string) => {
    setRows((current) => current.filter((item) => item.id !== id));
    notify.success('Request withdrawn');
  }, []);

  const columns = useMemo(
    () => [
      column.accessor('kind', {
        header: 'Type',
        meta: { label: 'Type' },
        cell: ({ getValue }) => <span className="font-medium whitespace-nowrap">{getValue()}</span>,
      }),
      column.accessor('date', {
        header: 'Date',
        meta: { label: 'Date' },
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap">{format.date(`${getValue()}T00:00:00`)}</span>
        ),
      }),
      column.accessor('note', {
        header: 'Note',
        meta: { label: 'Note' },
        enableSorting: false,
        cell: ({ getValue }) => (
          <span className="block max-w-64 truncate text-[13px]" title={getValue()}>
            {getValue() || '—'}
          </span>
        ),
      }),
      column.accessor('submitted', {
        header: 'Submitted',
        meta: { label: 'Submitted' },
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap">{format.date(`${getValue()}T00:00:00`)}</span>
        ),
      }),
      column.accessor('approver', {
        header: 'Approver',
        meta: { label: 'Approver' },
        cell: ({ getValue }) => (
          <span className="flex min-w-0 items-center gap-2">
            <PersonAvatar name={getValue()} size="sm" />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-medium">{getValue()}</span>
              <span className="block truncate text-xs text-muted-foreground">Manager</span>
            </span>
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
            <Button variant="outline" size="sm" onClick={() => withdraw(row.original.id)}>
              <Undo2 aria-hidden />
              Withdraw
            </Button>
          ) : null,
      }),
    ],
    [format, withdraw],
  );

  return (
    <TeamLeadScreen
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
                kind,
                date,
                note: note.trim(),
                submitted: todayIso(),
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
            Regularizations, work from home and on-duty days you have asked for
          </p>
        </div>
        <DataTable
          columns={columns}
          data={visible}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              icon={ClipboardList}
              title="No requests match"
              description="Try another type or status, or submit a new request above."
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
                  activeCount={[type, status].filter(Boolean).length}
                  onReset={() => {
                    setType(undefined);
                    setStatus(undefined);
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
                </FilterPanel>
              }
            />
          )}
        />
      </section>
    </TeamLeadScreen>
  );
}
