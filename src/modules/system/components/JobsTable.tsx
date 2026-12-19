import { createColumnHelper } from '@tanstack/react-table';
import { History, Loader2, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import { formatTimeAgo } from '@/utils/date/formatDate';

import { JOB_STATUS_META, JOB_STATUS_OPTIONS } from '../constants/system.constants';
import type { BackgroundJob } from '../types/system.types';
import { cronToWords, formatDuration } from '../utils/systemHealth';

const column = createColumnHelper<BackgroundJob>();

interface JobsTableProps {
  jobs: readonly BackgroundJob[];
  onOpen: (job: BackgroundJob) => void;
  onRun: (job: BackgroundJob) => void;
  onRetry: (job: BackgroundJob) => void;
  onTogglePause: (job: BackgroundJob) => void;
}

export function JobsTable({ jobs, onOpen, onRun, onRetry, onTogglePause }: JobsTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return jobs.filter(
      (job) =>
        (!status || job.status === status) && (!needle || job.name.toLowerCase().includes(needle)),
    );
  }, [jobs, search, status]);

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Job',
        meta: { label: 'Job' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="min-w-52">
            <p className="text-[13px] font-semibold">{original.name}</p>
            <p className="line-clamp-1 text-xs text-muted-foreground">{original.description}</p>
          </div>
        ),
      }),
      column.accessor('cron', {
        header: 'Schedule',
        enableSorting: false,
        meta: { label: 'Schedule', cellClassName: 'whitespace-nowrap' },
        cell: ({ getValue }) => (
          <div>
            <p className="text-[13px]">{cronToWords(getValue())}</p>
            <p className="font-mono text-[11px] text-muted-foreground">{getValue()}</p>
          </div>
        ),
      }),
      column.accessor((job) => job.lastRunAt ?? '', {
        id: 'lastRun',
        header: 'Last run',
        meta: { label: 'Last run', cellClassName: 'text-[13px] whitespace-nowrap' },
        cell: ({ row: { original } }) =>
          original.lastRunAt ? (
            <div>
              <p>{format.dateTime(original.lastRunAt)}</p>
              <p className="text-xs text-muted-foreground">{formatTimeAgo(original.lastRunAt)}</p>
            </div>
          ) : (
            <span className="text-muted-foreground">Never</span>
          ),
      }),
      column.accessor((job) => job.lastDurationSec ?? 0, {
        id: 'duration',
        header: 'Duration',
        meta: { label: 'Duration', cellClassName: 'text-[13px] tabular-nums whitespace-nowrap' },
        cell: ({ row: { original } }) =>
          original.lastDurationSec === undefined ? '—' : formatDuration(original.lastDurationSec),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ row: { original } }) => (
          <div className="flex flex-col items-start gap-1">
            <span className="inline-flex items-center gap-1.5">
              {original.status === 'RUNNING' && (
                <Loader2 className="size-3.5 animate-spin text-info" aria-hidden />
              )}
              <StatusBadge
                tone={JOB_STATUS_META[original.status].tone}
                label={JOB_STATUS_META[original.status].label}
              />
            </span>
            {original.status === 'RUNNING' && original.startedAt && (
              <span className="text-xs text-muted-foreground">
                Started {formatTimeAgo(original.startedAt)}
              </span>
            )}
          </div>
        ),
      }),
      column.accessor((job) => (job.paused ? '' : (job.nextRunAt ?? '')), {
        id: 'nextRun',
        header: 'Next run',
        meta: { label: 'Next run', cellClassName: 'text-[13px] whitespace-nowrap' },
        cell: ({ row: { original } }) => {
          if (original.paused) {
            return <StatusBadge tone="neutral" label="Paused" dot={false} />;
          }
          return original.nextRunAt ? (
            <div>
              <p>{format.dateTime(original.nextRunAt)}</p>
              <p className="text-xs text-muted-foreground">{formatTimeAgo(original.nextRunAt)}</p>
            </div>
          ) : (
            <span className="text-muted-foreground">Not scheduled</span>
          );
        },
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const actions: RowAction[] = [
            { label: 'View run history', icon: History, onSelect: () => onOpen(original) },
          ];
          if (original.status !== 'RUNNING') {
            actions.push({
              label: 'Run now',
              icon: Play,
              onSelect: () => onRun(original),
              permission: PERMISSIONS.SYSTEM.MANAGE,
            });
          }
          if (original.status === 'FAILED') {
            actions.push({
              label: 'Retry failed run',
              icon: RotateCcw,
              onSelect: () => onRetry(original),
              permission: PERMISSIONS.SYSTEM.MANAGE,
            });
          }
          actions.push({
            label: original.paused ? 'Resume schedule' : 'Pause schedule',
            icon: original.paused ? Timer : Pause,
            onSelect: () => onTogglePause(original),
            permission: PERMISSIONS.SYSTEM.MANAGE,
          });
          return <DataTableRowActions label={original.name} actions={actions} />;
        },
      }),
    ],
    [format, onOpen, onRetry, onRun, onTogglePause],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(job) => job.id}
      onRowClick={onOpen}
      empty={
        <EmptyState
          icon={Timer}
          title="No jobs match"
          description="Clear the search or status filter."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search jobs" />}
          filters={
            <FilterSelect
              label="Statuses"
              value={status}
              options={JOB_STATUS_OPTIONS}
              onChange={setStatus}
            />
          }
        />
      )}
    />
  );
}
