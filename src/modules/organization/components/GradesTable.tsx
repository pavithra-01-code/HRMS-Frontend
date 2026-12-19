import { createColumnHelper } from '@tanstack/react-table';
import { Award, Eye, Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';

import { SearchInput } from '@/components/common/SearchInput';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Badge } from '@/components/ui/badge';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import type { GradeBand } from '../types/orgSettings.types';
import { bandSpread } from '../utils/orgSettings';

const column = createColumnHelper<GradeBand>();

/** Designations shown before "+N more". */
const DESIGNATION_PREVIEW = 3;

interface GradesTableProps {
  grades: GradeBand[];
  onEdit: (grade: GradeBand) => void;
}

export function GradesTable({ grades, onEdit }: GradesTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const sorted = useMemo(() => [...grades].sort((a, b) => a.level - b.level), [grades]);
  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return sorted;
    return sorted.filter((grade) =>
      [grade.code, grade.name, ...grade.designations]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }, [sorted, search]);
  const ceiling = Math.max(1, ...grades.map((grade) => grade.maxCtc));

  const columns = useMemo(
    () => [
      column.accessor('code', {
        header: 'Grade',
        meta: { label: 'Grade' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="flex min-w-40 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[13px] font-semibold text-primary">
              {original.code}
            </span>
            <p className="text-[13px] font-semibold">{original.name}</p>
          </div>
        ),
      }),
      column.accessor((grade) => grade.designations.join(', '), {
        id: 'designations',
        header: 'Designations',
        meta: { label: 'Designations' },
        cell: ({ row: { original } }) => (
          <div className="flex max-w-md min-w-56 flex-wrap gap-1">
            {original.designations.slice(0, DESIGNATION_PREVIEW).map((designation) => (
              <Badge key={designation} variant="secondary" className="font-normal">
                {designation}
              </Badge>
            ))}
            {original.designations.length > DESIGNATION_PREVIEW && (
              <Badge variant="outline" className="font-normal">
                +{original.designations.length - DESIGNATION_PREVIEW} more
              </Badge>
            )}
          </div>
        ),
      }),
      column.accessor('minCtc', {
        header: 'Annual CTC band',
        meta: { label: 'Annual CTC band' },
        cell: ({ row: { original } }) => (
          <div className="w-48 space-y-1.5">
            <p className="text-[13px] font-medium whitespace-nowrap tabular-nums">
              {format.compactCurrency(original.minCtc)} – {format.compactCurrency(original.maxCtc)}
            </p>
            <div className="relative h-1.5 rounded-full bg-muted" aria-hidden>
              <span
                className="absolute inset-y-0 rounded-full bg-primary"
                style={{
                  left: `${(original.minCtc / ceiling) * 100}%`,
                  width: `${Math.max(2, ((original.maxCtc - original.minCtc) / ceiling) * 100)}%`,
                }}
              />
            </div>
          </div>
        ),
      }),
      column.accessor(bandSpread, {
        id: 'spread',
        header: 'Spread',
        meta: { label: 'Spread', cellClassName: 'text-[13px] tabular-nums' },
        cell: ({ getValue }) => `${getValue()}%`,
      }),
      column.accessor('headcount', {
        header: 'Headcount',
        meta: { label: 'Headcount', cellClassName: 'text-[13px] font-semibold tabular-nums' },
        cell: ({ getValue }) => format.number(getValue()),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={`${original.code} ${original.name}`}
            actions={[
              {
                label: 'View',
                icon: Eye,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.ORGANIZATION.MANAGE,
              },
              {
                label: 'Edit',
                icon: Pencil,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.ORGANIZATION.MANAGE,
              },
            ]}
          />
        ),
      }),
    ],
    [format, ceiling, onEdit],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(grade) => grade.id}
      empty={
        <EmptyState
          icon={Award}
          title="No grade bands yet"
          description="Add bands to group designations and set CTC ranges."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search name, code or email" />}
        />
      )}
    />
  );
}
