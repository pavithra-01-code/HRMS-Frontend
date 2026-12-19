import { addDays, isWithinInterval, startOfDay } from 'date-fns';
import { BriefcaseBusiness, CalendarClock, FileText, Trophy, UserPlus, Users } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatGrid } from '@/components/common/StatGrid';
import { SortSelect } from '@/components/tables/DataTableSort';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Option } from '@/types/common/common.types';

import { AddCandidateDialog } from '../components/AddCandidateDialog';
import { CandidateSheet } from '../components/CandidateSheet';
import { CandidatesTable } from '../components/CandidatesTable';
import { JobStrip } from '../components/JobStrip';
import { PipelineBoard } from '../components/PipelineBoard';
import {
  PipelineFilters,
  type PipelineFilterOptions,
  type PipelineFilterValues,
} from '../components/PipelineFilters';
import { PipelineViewSwitch } from '../components/PipelineViewSwitch';
import { RejectCandidateDialog } from '../components/RejectCandidateDialog';
import { RECRUITMENT_ROUTES, type PipelineStage } from '../constants/recruitment.constants';
import { useMoveCandidate, usePipeline } from '../hooks/useRecruitment';
import type { Candidate } from '../types/recruitment.types';

const INTERVIEW_WINDOW_DAYS = 7;

type BoardSortField = 'appliedOn' | 'fullName' | 'rating' | 'experienceYears';

/** Picking a field starts in the direction people usually want (newest, best rated first). */
const BOARD_SORT_OPTIONS: readonly { value: BoardSortField; label: string; defaultDesc: boolean }[] =
  [
    { value: 'appliedOn', label: 'Applied date', defaultDesc: true },
    { value: 'fullName', label: 'Name', defaultDesc: false },
    { value: 'rating', label: 'Rating', defaultDesc: true },
    { value: 'experienceYears', label: 'Experience', defaultDesc: true },
  ];

const BOARD_SORT_COMPARE: Record<BoardSortField, (a: Candidate, b: Candidate) => number> = {
  appliedOn: (a, b) => a.appliedOn.localeCompare(b.appliedOn),
  fullName: (a, b) => a.fullName.localeCompare(b.fullName),
  rating: (a, b) => a.rating - b.rating,
  experienceYears: (a, b) => a.experienceYears - b.experienceYears,
};

const byLabel = (options: readonly Option[]): Option[] =>
  [...new Map(options.map((option) => [option.value, option])).values()].sort((a, b) =>
    a.label.localeCompare(b.label),
  );

/** HR-7: every open requisition's candidates on one drag-and-drop board. */
export default function PipelinePage() {
  const title = useNavItemLabel(RECRUITMENT_ROUTES.pipeline, 'Recruitment Pipeline');
  usePageTitle(title);

  const { can } = usePermission();
  const pipeline = usePipeline();
  const move = useMoveCandidate();
  const format = useFormatters();
  const [filters, setFilters] = useState<PipelineFilterValues>({});
  const [sort, setSort] = useState<{ field?: BoardSortField; desc: boolean }>({ desc: false });
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Candidate | null>(null);
  const [board, setBoard] = useState(true);
  const { jobId } = filters;

  const jobs = useMemo(() => pipeline.data?.jobs ?? [], [pipeline.data]);
  const candidates = useMemo(() => pipeline.data?.candidates ?? [], [pipeline.data]);
  const jobsById = useMemo(() => new Map(jobs.map((job) => [job.id, job])), [jobs]);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const candidate of candidates) {
      map.set(candidate.jobId, (map.get(candidate.jobId) ?? 0) + 1);
    }
    return map;
  }, [candidates]);

  const filterOptions = useMemo<PipelineFilterOptions>(() => {
    const months = new Map(
      candidates.map((candidate) => [
        format.pattern(candidate.appliedOn, 'yyyy-MM'),
        format.pattern(candidate.appliedOn, 'MMM yyyy'),
      ]),
    );
    return {
      jobs: byLabel(jobs.map((job) => ({ value: job.id, label: job.title }))),
      departments: byLabel(jobs.map((job) => ({ value: job.departmentId, label: job.departmentName }))),
      hiringManagers: byLabel(
        jobs.map((job) => ({ value: job.hiringManager.id, label: job.hiringManager.fullName })),
      ),
      appliedMonths: [...months]
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([value, label]) => ({ value, label })),
    };
  }, [candidates, format, jobs]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const matching = candidates.filter((candidate) => {
      const job = jobsById.get(candidate.jobId);
      return (
        (!filters.stage || candidate.stage === filters.stage) &&
        (!filters.jobId || candidate.jobId === filters.jobId) &&
        (!filters.departmentId || job?.departmentId === filters.departmentId) &&
        (!filters.hiringManagerId || job?.hiringManager.id === filters.hiringManagerId) &&
        (!filters.source || candidate.source === filters.source) &&
        (!filters.appliedMonth ||
          format.pattern(candidate.appliedOn, 'yyyy-MM') === filters.appliedMonth) &&
        (!needle ||
          candidate.fullName.toLowerCase().includes(needle) ||
          candidate.skills.some((skill) => skill.toLowerCase().includes(needle)) ||
          candidate.currentCompany?.toLowerCase().includes(needle))
      );
    });
    const { field } = sort;
    if (!field) return matching;
    const direction = sort.desc ? -1 : 1;
    return [...matching].sort((a, b) => direction * BOARD_SORT_COMPARE[field](a, b));
  }, [candidates, filters, format, jobsById, search, sort]);

  const setFilter = useCallback(
    (key: keyof PipelineFilterValues, value: string | undefined) =>
      setFilters((previous) => ({ ...previous, [key]: value })),
    [],
  );
  const pipelineFilters = (
    <PipelineFilters values={filters} options={filterOptions} onChange={setFilter} />
  );

  const openJobs = jobs.filter((job) => job.status === 'OPEN');
  const openings = openJobs.reduce((sum, job) => sum + job.openings, 0);
  const today = startOfDay(new Date());
  const upcoming = { start: today, end: addDays(today, INTERVIEW_WINDOW_DAYS) };
  const interviews = candidates.filter(
    (candidate) =>
      candidate.nextInterview && isWithinInterval(new Date(candidate.nextInterview.at), upcoming),
  ).length;
  const hired = candidates.filter((candidate) => candidate.stage === 'HIRED').length;

  const opened = candidates.find((candidate) => candidate.id === openedId) ?? null;
  const { mutate: moveTo } = move;
  const moveCandidate = useCallback(
    (candidate: Candidate, stage: PipelineStage) => moveTo({ candidate, stage }),
    [moveTo],
  );
  const openCandidate = useCallback((candidate: Candidate) => setOpenedId(candidate.id), []);
  const viewSwitch = <PipelineViewSwitch board={board} onBoardChange={setBoard} />;

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Track every candidate from application to hire. Drag cards between stages to move them."
        actions={
          <>
            {can(PERMISSIONS.RECRUITMENT.MANAGE_OFFERS) && (
              <Button variant="outline" asChild>
                <Link to={RECRUITMENT_ROUTES.offers}>
                  <FileText aria-hidden />
                  Offer letters
                </Link>
              </Button>
            )}
            <Button onClick={() => setAdding(true)} disabled={!pipeline.data}>
              <UserPlus aria-hidden />
              Add candidate
            </Button>
          </>
        }
      />

      <StatGrid>
        <KpiCard
          label="Open jobs"
          value={String(openJobs.length)}
          icon={BriefcaseBusiness}
          tone="primary"
          footnote={`${openings} openings to fill`}
        />
        <KpiCard
          label="Active candidates"
          value={String(candidates.length)}
          icon={Users}
          tone="violet"
          footnote={`${pipeline.data?.rejectedThisMonth ?? 0} rejected this month`}
        />
        <KpiCard
          label="Interviews"
          value={String(interviews)}
          icon={CalendarClock}
          tone="info"
          footnote={`Scheduled in the next ${INTERVIEW_WINDOW_DAYS} days`}
        />
        <KpiCard
          label="Hired"
          value={String(hired)}
          suffix={`/ ${openings}`}
          icon={Trophy}
          tone="success"
          footnote="Offers accepted against openings"
        />
      </StatGrid>

      <QueryState query={pipeline} loading={<LoadingState rows={8} />}>
        {() => (
          <div className="space-y-4">
            <JobStrip
              jobs={jobs}
              counts={counts}
              total={candidates.length}
              selected={jobId}
              onSelect={(id) => setFilter('jobId', id)}
            />
            {board ? (
              <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
                <div className="border-b p-4 sm:px-5">
                  <DataTableToolbar
                    search={
                      <SearchInput
                        defaultValue={search}
                        onSearch={setSearch}
                        placeholder="Search by name, skill or company"
                      />
                    }
                    filters={
                      <>
                        <SortSelect
                          options={BOARD_SORT_OPTIONS}
                          value={sort.field}
                          descending={sort.desc}
                          onChange={(field, desc) => {
                            const next = BOARD_SORT_OPTIONS.find((option) => option.value === field);
                            setSort({
                              field: next?.value,
                              desc:
                                next !== undefined && next.value !== sort.field
                                  ? next.defaultDesc
                                  : desc,
                            });
                          }}
                        />
                        {pipelineFilters}
                      </>
                    }
                    viewSwitch={viewSwitch}
                  />
                </div>
                <div className="p-4 sm:p-5">
                  <PipelineBoard
                    candidates={visible}
                    jobsById={jobsById}
                    showJob={!jobId}
                    onOpen={openCandidate}
                    onMove={moveCandidate}
                    onReject={setRejecting}
                  />
                </div>
                <p
                  className="border-t px-4 py-3 text-sm text-muted-foreground sm:px-5"
                  aria-live="polite"
                >
                  Showing {visible.length} of {candidates.length} candidates
                </p>
              </div>
            ) : (
              <CandidatesTable
                candidates={visible}
                jobsById={jobsById}
                showJob={!jobId}
                search={search}
                onSearch={setSearch}
                filters={pipelineFilters}
                viewSwitch={viewSwitch}
                onOpen={openCandidate}
                onMove={moveCandidate}
                onReject={setRejecting}
              />
            )}
          </div>
        )}
      </QueryState>

      <CandidateSheet
        candidate={opened}
        job={opened ? jobsById.get(opened.jobId) : undefined}
        onOpenChange={(open) => !open && setOpenedId(null)}
        onMove={moveCandidate}
        onReject={setRejecting}
      />
      <AddCandidateDialog open={adding} onOpenChange={setAdding} jobs={openJobs} jobId={jobId} />
      <RejectCandidateDialog
        candidate={rejecting}
        onOpenChange={(open) => !open && setRejecting(null)}
        onRejected={(candidate) => candidate.id === openedId && setOpenedId(null)}
      />
    </PageTransition>
  );
}
