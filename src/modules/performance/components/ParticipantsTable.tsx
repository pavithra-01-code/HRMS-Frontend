import { createColumnHelper } from '@tanstack/react-table';
import { BellRing, Scale, Target } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import {
  MIN_GOALS,
  PROGRESS_FILTER_OPTIONS,
  RATING_META,
  REVIEW_STATUS_META,
  type CyclePhase,
} from '../constants/performance.constants';
import type { CycleParticipant } from '../types/performance.types';
import { finalRating, isDoneIn } from '../utils/cycleProgress';

const column = createColumnHelper<CycleParticipant>();

function scoreOf(participant: CycleParticipant): number {
  const rating = finalRating(participant);
  return rating ? RATING_META[rating].score : 0;
}

interface ParticipantsTableProps {
  phase: CyclePhase;
  participants: CycleParticipant[];
  departments: Option[];
  onRemind: (participant: CycleParticipant) => void;
  onCalibrate: (participant: CycleParticipant) => void;
}

export function ParticipantsTable({
  phase,
  participants,
  departments,
  onRemind,
  onCalibrate,
}: ParticipantsTableProps) {
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState<string>();
  const [progress, setProgress] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return participants.filter(
      (item) =>
        (!department || item.departmentId === department) &&
        (!progress || (progress === 'DONE') === isDoneIn(phase, item)) &&
        (!needle ||
          item.employee.fullName.toLowerCase().includes(needle) ||
          item.manager.fullName.toLowerCase().includes(needle)),
    );
  }, [participants, search, department, progress, phase]);

  const columns = useMemo(
    () => [
      column.accessor((item) => item.employee.fullName, {
        id: 'employee',
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <PersonCell
            className="min-w-52"
            name={original.employee.fullName}
            avatarUrl={original.employee.avatarUrl}
            subtitle={`${original.designation} · ${original.departmentName}`}
          />
        ),
      }),
      column.accessor((item) => item.manager.fullName, {
        id: 'manager',
        header: 'Reviewer',
        meta: { label: 'Reviewer', cellClassName: 'whitespace-nowrap text-[13px]' },
      }),
      column.accessor('goals', {
        header: 'Goals',
        meta: { label: 'Goals', cellClassName: 'whitespace-nowrap text-[13px] tabular-nums' },
        cell: ({ getValue }) => (
          <span
            className={cn(
              'inline-flex items-center gap-1.5',
              getValue() < MIN_GOALS && 'text-warning',
            )}
          >
            <Target className="size-3.5" aria-hidden />
            {getValue()}
          </span>
        ),
      }),
      column.accessor('selfReview', {
        header: 'Self review',
        meta: { label: 'Self review' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={REVIEW_STATUS_META[getValue()].tone}
            label={REVIEW_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.accessor('managerReview', {
        header: 'Manager review',
        meta: { label: 'Manager review' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={REVIEW_STATUS_META[getValue()].tone}
            label={REVIEW_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.accessor(scoreOf, {
        id: 'rating',
        header: 'Rating',
        meta: { label: 'Rating', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) => {
          const rating = finalRating(original);
          if (!rating) return <span className="text-muted-foreground">—</span>;
          const moved =
            original.calibratedRating !== undefined &&
            original.rating !== undefined &&
            original.calibratedRating !== original.rating;
          return (
            <div>
              <p className="font-medium">
                {RATING_META[rating].score} · {RATING_META[rating].label}
              </p>
              {moved && original.rating && (
                <p className="text-xs text-muted-foreground">
                  Proposed {RATING_META[original.rating].label}
                </p>
              )}
            </div>
          );
        },
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const actions: RowAction[] = [];
          if (phase !== 'CLOSED' && !isDoneIn(phase, original)) {
            actions.push({
              label: 'Send reminder',
              icon: BellRing,
              onSelect: () => onRemind(original),
              permission: PERMISSIONS.PERFORMANCE.MANAGE_CYCLES,
            });
          }
          if (phase === 'CALIBRATION') {
            actions.push({
              label: 'Calibrate rating',
              icon: Scale,
              onSelect: () => onCalibrate(original),
              permission: PERMISSIONS.PERFORMANCE.MANAGE_CYCLES,
            });
          }
          return <DataTableRowActions label={original.employee.fullName} actions={actions} />;
        },
      }),
    ],
    [phase, onRemind, onCalibrate],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(item) => item.employee.id}
      empty={
        <EmptyState
          icon={Target}
          title="No participants match"
          description="Try another department or clear the progress filter."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search employee or reviewer" />}
          filters={
            <>
              {phase !== 'CLOSED' && (
                <FilterSelect
                  label="Progress"
                  value={progress}
                  options={PROGRESS_FILTER_OPTIONS}
                  onChange={setProgress}
                />
              )}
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
