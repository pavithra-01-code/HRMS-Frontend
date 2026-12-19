import { createColumnHelper } from '@tanstack/react-table';
import { Eye, FileSpreadsheet, Play, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';

import {
  BUILDER_SOURCE_META,
  REPORT_SCHEDULE_META,
  REPORT_SCHEDULE_OPTIONS,
  SHAREABLE_ROLE_LABELS,
} from '../../constants/reports.constants';
import type { CustomReport } from '../../types/reports.types';

const column = createColumnHelper<CustomReport>();

interface SavedReportsTableProps {
  reports: CustomReport[];
  runningId?: string;
  onOpen: (report: CustomReport) => void;
  onRun: (report: CustomReport) => void;
  onDelete: (report: CustomReport) => void;
}

export function SavedReportsTable({
  reports,
  runningId,
  onOpen,
  onRun,
  onDelete,
}: SavedReportsTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [schedule, setSchedule] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return reports.filter(
      (report) =>
        (!schedule || report.schedule === schedule) &&
        (!needle || report.name.toLowerCase().includes(needle)),
    );
  }, [reports, search, schedule]);

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Report',
        meta: { label: 'Report' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const source = BUILDER_SOURCE_META[original.config.source];
          return (
            <div className="flex min-w-56 items-center gap-3">
              <span
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-lg',
                  TONE_STYLES[source.tone].soft,
                )}
              >
                <FileSpreadsheet className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold">{original.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {source.label} · {original.config.columns.length} columns
                  {original.config.filters.length
                    ? ` · ${original.config.filters.length} filters`
                    : ''}
                </p>
              </div>
            </div>
          );
        },
      }),
      column.accessor('owner', {
        header: 'Owner',
        meta: { label: 'Owner', cellClassName: 'text-[13px] whitespace-nowrap' },
      }),
      column.accessor('schedule', {
        header: 'Schedule',
        meta: { label: 'Schedule' },
        cell: ({ row: { original } }) => (
          <div className="space-y-0.5">
            <StatusBadge
              tone={REPORT_SCHEDULE_META[original.schedule].tone}
              label={REPORT_SCHEDULE_META[original.schedule].label}
            />
            {original.recipients.length > 0 && (
              <p
                className="max-w-48 truncate text-xs text-muted-foreground"
                title={original.recipients.join(', ')}
              >
                To {original.recipients.join(', ')}
              </p>
            )}
          </div>
        ),
      }),
      column.accessor((report) => report.sharedWith.length, {
        id: 'shared',
        header: 'Shared with',
        meta: { label: 'Shared with', cellClassName: 'text-[13px]' },
        cell: ({ row: { original } }) =>
          original.sharedWith.length ? (
            <span className="line-clamp-2 min-w-32">
              {original.sharedWith.map((role) => SHAREABLE_ROLE_LABELS[role]).join(', ')}
            </span>
          ) : (
            <span className="text-muted-foreground">Only the owner</span>
          ),
      }),
      column.accessor((report) => report.lastRunAt ?? '', {
        id: 'lastRun',
        header: 'Last run',
        meta: { label: 'Last run', cellClassName: 'text-[13px] whitespace-nowrap' },
        cell: ({ row: { original } }) =>
          original.lastRunAt ? (
            <div>
              <p>{format.dateTime(original.lastRunAt)}</p>
              <p className="text-xs text-muted-foreground">
                {format.number(original.lastRunRows ?? 0)} rows
              </p>
            </div>
          ) : (
            <span className="text-muted-foreground">Never</span>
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
              { label: 'View', icon: Eye, onSelect: () => onOpen(original) },
              {
                label: runningId === original.id ? 'Running…' : 'Run & download CSV',
                icon: Play,
                onSelect: () => onRun(original),
                permission: PERMISSIONS.REPORT.BUILD,
              },
              {
                label: 'Delete',
                icon: Trash2,
                onSelect: () => onDelete(original),
                permission: PERMISSIONS.REPORT.BUILD,
                destructive: true,
              },
            ]}
          />
        ),
      }),
    ],
    [format, onDelete, onOpen, onRun, runningId],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(report) => report.id}
      onRowClick={onOpen}
      empty={
        <EmptyState
          icon={FileSpreadsheet}
          title={reports.length ? 'No reports match' : 'No saved reports yet'}
          description={
            reports.length
              ? 'Clear the search or schedule filter.'
              : 'Build a report above and choose Save report.'
          }
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search saved reports" />}
          filters={
            <FilterSelect
              label="Schedules"
              value={schedule}
              options={REPORT_SCHEDULE_OPTIONS}
              onChange={setSchedule}
            />
          }
        />
      )}
    />
  );
}
