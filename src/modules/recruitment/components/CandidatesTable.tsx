import { createColumnHelper } from '@tanstack/react-table';
import { differenceInCalendarDays } from 'date-fns';
import { ArrowRight, Users, UserX } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';

import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  CANDIDATE_SOURCE_LABELS,
  PIPELINE_STAGE_META,
  PIPELINE_STAGES,
  STALE_STAGE_DAYS,
  type PipelineStage,
} from '../constants/recruitment.constants';
import type { Candidate, Job } from '../types/recruitment.types';

import { RatingStars } from './RatingStars';

const column = createColumnHelper<Candidate>();
const MUTED_CELL = 'text-[13px] text-muted-foreground';

const daysInStage = (candidate: Candidate) =>
  differenceInCalendarDays(new Date(), new Date(candidate.stageChangedAt));

interface CandidatesTableProps {
  candidates: Candidate[];
  jobsById: ReadonlyMap<string, Job>;
  /** Show each candidate's job, for the "all jobs" view. */
  showJob: boolean;
  search: string;
  onSearch: (search: string) => void;
  /** Applied by the page, so the board and the list stay in step. */
  filters: ReactNode;
  viewSwitch: ReactNode;
  onOpen: (candidate: Candidate) => void;
  onMove: (candidate: Candidate, stage: PipelineStage) => void;
  onReject: (candidate: Candidate) => void;
}

/** The pipeline as a list: every candidate with their stage, rating and next step. */
export function CandidatesTable({
  candidates,
  jobsById,
  showJob,
  search,
  onSearch,
  filters,
  viewSwitch,
  onOpen,
  onMove,
  onReject,
}: CandidatesTableProps) {
  const format = useFormatters();

  const columns = useMemo(
    () => [
      column.accessor('fullName', {
        header: 'Candidate',
        meta: { label: 'Candidate' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="flex min-w-48 items-center gap-3">
            <UserAvatar name={original.fullName} src={original.avatarUrl} />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">{original.fullName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {original.currentTitle ?? 'Candidate'}
                {original.currentCompany && ` · ${original.currentCompany}`}
              </p>
            </div>
          </div>
        ),
      }),
      ...(showJob
        ? [
            column.accessor((candidate) => jobsById.get(candidate.jobId)?.title ?? '', {
              id: 'job',
              header: 'Job',
              meta: { label: 'Job', cellClassName: 'text-[13px] font-medium' },
            }),
          ]
        : []),
      column.accessor('stage', {
        header: 'Stage',
        meta: { label: 'Stage' },
        cell: ({ getValue }) => {
          const meta = PIPELINE_STAGE_META[getValue()];
          return <StatusBadge tone={meta.tone} label={meta.label} />;
        },
      }),
      column.accessor('rating', {
        header: 'Rating',
        meta: { label: 'Rating' },
        cell: ({ getValue }) => <RatingStars value={getValue()} />,
      }),
      column.accessor('experienceYears', {
        header: 'Experience',
        meta: { label: 'Experience', cellClassName: MUTED_CELL },
        cell: ({ getValue }) => `${getValue()} yrs`,
      }),
      column.accessor('source', {
        header: 'Source',
        meta: { label: 'Source', cellClassName: MUTED_CELL },
        cell: ({ getValue }) => CANDIDATE_SOURCE_LABELS[getValue()],
      }),
      column.accessor((candidate) => candidate.nextInterview?.at ?? '', {
        id: 'nextInterview',
        header: 'Next interview',
        meta: { label: 'Next interview', cellClassName: MUTED_CELL },
        cell: ({ row: { original } }) =>
          original.nextInterview ? (
            <span className="font-medium text-primary">
              {format.pattern(original.nextInterview.at, 'EEE d MMM, h:mm a')}
            </span>
          ) : (
            '—'
          ),
      }),
      column.accessor((candidate) => daysInStage(candidate), {
        id: 'inStage',
        header: 'In stage',
        meta: { label: 'In stage', cellClassName: MUTED_CELL },
        cell: ({ row: { original }, getValue }) => (
          <span
            className={cn(
              getValue() > STALE_STAGE_DAYS && original.stage !== 'HIRED' && 'text-warning',
            )}
          >
            {getValue() === 0 ? 'Today' : `${getValue()}d`}
          </span>
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        enableHiding: false,
        meta: { headerClassName: 'w-12' },
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={original.fullName}
            actions={[
              ...PIPELINE_STAGES.filter((next) => next !== original.stage).map((next) => ({
                label: `Move to ${PIPELINE_STAGE_META[next].label}`,
                icon: ArrowRight,
                onSelect: () => onMove(original, next),
              })),
              {
                label: 'Reject',
                icon: UserX,
                destructive: true,
                onSelect: () => onReject(original),
              },
            ]}
          />
        ),
      }),
    ],
    [format, jobsById, onMove, onReject, showJob],
  );

  return (
    <DataTable
      columns={columns}
      data={candidates}
      getRowId={(candidate) => candidate.id}
      onRowClick={onOpen}
      empty={
        <EmptyState
          icon={Users}
          title="No candidates match"
          description="Try a different search or clear the filters."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={
            <SearchInput
              defaultValue={search}
              onSearch={onSearch}
              placeholder="Search by name, skill or company"
            />
          }
          filters={filters}
          viewSwitch={viewSwitch}
        />
      )}
    />
  );
}
