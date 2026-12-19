import { createColumnHelper } from '@tanstack/react-table';
import { CheckCircle2, CircleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import type { Option } from '@/types/common/common.types';

import type { ImportRow } from '../../utils/importEmployees';

const column = createColumnHelper<ImportRow>();
const RESULT_FILTERS = { READY: 'READY', ERRORS: 'ERRORS' } as const;
const RESULT_OPTIONS: Option[] = [
  { value: RESULT_FILTERS.READY, label: 'Ready to import' },
  { value: RESULT_FILTERS.ERRORS, label: 'Has errors' },
];

const columns = [
  column.accessor('line', {
    header: 'Row',
    meta: { headerClassName: 'w-16', cellClassName: 'text-[13px] text-muted-foreground' },
  }),
  column.display({
    id: 'employee',
    header: 'Employee',
    cell: ({ row: { original } }) => (
      <div className="min-w-44">
        <p className="truncate text-sm font-medium">
          {`${original.values.firstName} ${original.values.lastName}`.trim() || '—'}
        </p>
        <p className="truncate text-xs text-muted-foreground">{original.values.workEmail}</p>
      </div>
    ),
  }),
  column.display({
    id: 'position',
    header: 'Position',
    cell: ({ row: { original } }) => (
      <div className="min-w-40 text-[13px]">
        <p className="truncate">{original.values.designation || '—'}</p>
        <p className="truncate text-xs text-muted-foreground">{original.values.department}</p>
      </div>
    ),
  }),
  column.display({
    id: 'result',
    header: 'Result',
    meta: { headerClassName: 'min-w-56' },
    cell: ({ row: { original } }) =>
      original.errors.length === 0 ? (
        <StatusBadge tone="success" label="Ready" />
      ) : (
        <ul className="space-y-0.5 py-2 text-xs text-destructive">
          {original.errors.map((error) => (
            <li key={error} className="flex gap-1.5">
              <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
              {error}
            </li>
          ))}
        </ul>
      ),
  }),
];

/** Per-row validation outcome; rows with errors are skipped on import. */
export function ImportReviewStep({ rows }: { rows: readonly ImportRow[] }) {
  const [result, setResult] = useState<string>();
  const ready = rows.filter((row) => row.errors.length === 0).length;
  const visible = useMemo(
    () =>
      rows.filter(
        (row) => !result || (result === RESULT_FILTERS.READY) === (row.errors.length === 0),
      ),
    [rows, result],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-success/10 px-3 py-1.5 font-medium text-success">
            <CheckCircle2 className="size-4" aria-hidden />
            {ready} ready
          </span>
          {rows.length > ready && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-destructive/10 px-3 py-1.5 font-medium text-destructive">
              <CircleAlert className="size-4" aria-hidden />
              {rows.length - ready} will be skipped
            </span>
          )}
        </div>
        <FilterSelect label="Rows" value={result} options={RESULT_OPTIONS} onChange={setResult} />
      </div>
      <DataTable
        columns={columns}
        data={visible}
        getRowId={(row) => String(row.line)}
        empty={<EmptyState title="No rows match this filter" />}
      />
    </div>
  );
}
