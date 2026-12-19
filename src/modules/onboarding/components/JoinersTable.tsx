import { createColumnHelper } from '@tanstack/react-table';
import { AlertTriangle, BellRing, ClipboardList, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressRing } from '@/components/common/ProgressRing';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { useFormatters } from '@/hooks/ui/useFormatters';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import {
  ONBOARDING_STAGE_META,
  ONBOARDING_STAGES,
  TASK_OWNER_META,
  TASK_OWNERS,
} from '../constants/onboarding.constants';
import type { Joiner } from '../types/onboarding.types';
import { joiningLabel, type JoinerProgress } from '../utils/onboardingProgress';

export interface JoinerRow {
  joiner: Joiner;
  progress: JoinerProgress;
}

interface JoinersTableProps {
  rows: JoinerRow[];
  onOpen: (joiner: Joiner) => void;
  onRemind: (joiner: Joiner) => void;
}

const column = createColumnHelper<JoinerRow>();

const optionsOf = (values: readonly string[]): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

function PendingTasks({ joiner, progress }: JoinerRow) {
  const pending = TASK_OWNERS.map((owner) => ({
    owner,
    count: joiner.tasks.filter((task) => task.owner === owner && !task.done).length,
  })).filter((item) => item.count > 0);

  if (pending.length === 0 && progress.overdue === 0) {
    return <span className="text-[11px] text-success">All tasks done</span>;
  }
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {progress.overdue > 0 && (
        <span className="flex items-center gap-1 rounded-md bg-destructive/10 px-1.5 py-0.5 text-[11px] font-medium text-destructive">
          <AlertTriangle className="size-3" aria-hidden />
          {progress.overdue} overdue
        </span>
      )}
      {pending.map(({ owner, count }) => (
        <span
          key={owner}
          className={cn(
            'rounded-md px-1.5 py-0.5 text-[11px] font-medium',
            TONE_STYLES[TASK_OWNER_META[owner].tone].soft,
          )}
        >
          {TASK_OWNER_META[owner].label} · {count}
        </span>
      ))}
    </span>
  );
}

/** Everyone joining or recently joined, with search, filters and the grid/table switch. */
export function JoinersTable({ rows, onOpen, onRemind }: JoinersTableProps) {
  const format = useFormatters();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [stage, setStage] = useState<string>();
  const [department, setDepartment] = useState<string>();
  const [location, setLocation] = useState<string>();

  const stageOptions: Option[] = ONBOARDING_STAGES.map((value) => ({
    value,
    label: `${ONBOARDING_STAGE_META[value].label} (${
      rows.filter(({ progress }) => progress.stage === value).length
    })`,
  }));

  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    ({ joiner, progress }) =>
      (!stage || progress.stage === stage) &&
      (!department || joiner.departmentName === department) &&
      (!location || joiner.location === location) &&
      `${joiner.fullName} ${joiner.designation} ${joiner.departmentName} ${joiner.location}`
        .toLowerCase()
        .includes(needle),
  );

  const columns = useMemo(
    () => [
      column.accessor(({ joiner }) => joiner.fullName, {
        id: 'joiner',
        header: 'Joiner',
        cell: ({ row }) => {
          const { joiner, progress } = row.original;
          const stage = ONBOARDING_STAGE_META[progress.stage];
          return (
            <span className="flex min-w-0 items-center gap-2.5">
              <PreviewableEmployeeAvatar
                name={joiner.fullName}
                src={joiner.avatarUrl}
                designation={joiner.designation}
              />
              <span className="min-w-0 space-y-1">
                <span className="block">
                  <span className="block truncate font-semibold">{joiner.fullName}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {joiner.designation}
                  </span>
                </span>
                <StatusBadge tone={stage.tone} label={stage.label} />
              </span>
            </span>
          );
        },
      }),
      column.accessor(({ joiner }) => joiner.departmentName, {
        id: 'department',
        header: 'Department',
        cell: ({ row }) => (
          <span className="text-[13px]">
            {row.original.joiner.departmentName}
            <span className="block text-xs text-muted-foreground">
              {row.original.joiner.location}
            </span>
          </span>
        ),
      }),
      column.accessor(({ joiner }) => joiner.joiningDate, {
        id: 'joiningDate',
        header: 'Joining date',
        cell: ({ row }) => {
          const { joiner, progress } = row.original;
          return (
            <span className="text-[13px] whitespace-nowrap">
              <span className="font-medium">{format.date(joiner.joiningDate)}</span>
              <span
                className={cn(
                  'block text-xs text-muted-foreground',
                  progress.daysToJoin >= 0 && progress.daysToJoin <= 3 && 'font-medium text-primary',
                )}
              >
                {joiningLabel(progress.daysToJoin)}
              </span>
            </span>
          );
        },
      }),
      column.accessor(({ progress }) => progress.percent, {
        id: 'checklist',
        header: 'Checklist',
        cell: ({ row }) => {
          const { joiner, progress } = row.original;
          return (
            <span className="inline-flex items-center gap-2.5">
              <ProgressRing
                value={progress.percent}
                label={`${joiner.fullName} onboarding progress`}
                className="size-11"
                indicatorClassName={
                  progress.stage === 'COMPLETED' ? 'stroke-success' : 'stroke-primary'
                }
              >
                <span className="text-[10px] font-semibold tabular-nums">{progress.percent}%</span>
              </ProgressRing>
              <span className="text-xs whitespace-nowrap text-muted-foreground">
                {progress.done}/{progress.total} tasks
              </span>
            </span>
          );
        },
      }),
      column.accessor(({ progress }) => progress.overdue, {
        id: 'pending',
        header: 'Pending with',
        meta: { gridStacked: true },
        cell: ({ row }) => <PendingTasks {...row.original} />,
      }),
      column.accessor(({ joiner }) => joiner.manager?.fullName ?? '', {
        id: 'manager',
        header: 'Manager',
        cell: ({ row }) => {
          const person = row.original.joiner.manager;
          return person ? (
            <span className="flex min-w-0 items-center gap-2">
              <PreviewableEmployeeAvatar name={person.fullName} src={person.avatarUrl} size="sm" employee={person} />
              <span className="truncate text-[13px]">{person.fullName}</span>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Not assigned</span>
          );
        },
      }),
      column.accessor(({ joiner }) => joiner.buddy?.fullName ?? '', {
        id: 'buddy',
        header: 'Buddy',
        cell: ({ row }) => {
          const person = row.original.joiner.buddy;
          return person ? (
            <span className="flex min-w-0 items-center gap-2">
              <PreviewableEmployeeAvatar name={person.fullName} src={person.avatarUrl} size="sm" employee={person} />
              <span className="truncate text-[13px]">{person.fullName}</span>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Not assigned</span>
          );
        },
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right', label: 'Actions' },
        cell: ({ row }) => (
          <DataTableRowActions
            label={row.original.joiner.fullName}
            actions={[
              {
                label: 'Open checklist',
                icon: ClipboardList,
                onSelect: () => onOpen(row.original.joiner),
              },
              {
                label: 'Remind owners',
                icon: BellRing,
                onSelect: () => onRemind(row.original.joiner),
              },
            ]}
          />
        ),
      }),
    ],
    [format, onOpen, onRemind],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(row) => row.joiner.id}
      onRowClick={(row) => onOpen(row.joiner)}
      empty={
        <EmptyState
          icon={Users}
          title="No joiners here"
          description="Try another filter, or add a new joiner to start their checklist."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={
            <SearchInput
              key={searchKey}
              onSearch={setQuery}
              placeholder="Search name, code or email"
            />
          }
          filters={
            <FilterPanel
              activeCount={[stage, department, location].filter(Boolean).length}
              onReset={() => {
                setStage(undefined);
                setDepartment(undefined);
                setLocation(undefined);
                setQuery('');
                setSearchKey((key) => key + 1);
              }}
            >
              <FilterSelect label="Stages" value={stage} options={stageOptions} onChange={setStage} />
              <FilterSelect
                label="Departments"
                value={department}
                options={optionsOf(rows.map(({ joiner }) => joiner.departmentName))}
                onChange={setDepartment}
              />
              <FilterSelect
                label="Locations"
                value={location}
                options={optionsOf(rows.map(({ joiner }) => joiner.location))}
                onChange={setLocation}
              />
            </FilterPanel>
          }
        />
      )}
    />
  );
}
