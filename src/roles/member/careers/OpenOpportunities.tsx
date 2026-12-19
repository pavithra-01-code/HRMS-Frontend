import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  Briefcase,
  Building2,
  CalendarDays,
  Eye,
  Laptop,
  MapPin,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { SearchInput } from '@/components/common/SearchInput';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage, isRequestCancelled } from '@/services/api/apiErrorHandler';
import { sessionService } from '@/services/auth/session.service';
import {
  internalCareersApi,
  internalCareersKeys,
  type OpportunityQuery,
} from '@/services/hrms/internalCareers';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

import { formatApplyBy, openingsLabel } from './careers.utils';
import { OpportunityDrawer, type OpportunityDrawerView } from './OpportunityDrawer';

const ALL = 'All';

function OpenOpportunitiesScreen() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [drawerJobId, setDrawerJobId] = useState<string | null>(null);
  const [drawerView, setDrawerView] = useState<OpportunityDrawerView>('details');
  const department = searchParams.get('department') ?? ALL;
  const location = searchParams.get('location') ?? ALL;
  const workMode = searchParams.get('workMode') ?? ALL;
  const employmentType = searchParams.get('employmentType') ?? ALL;
  const experience = searchParams.get('experience') ?? ALL;
  const page = Number(searchParams.get('page') ?? '1') || 1;

  useEffect(
    () =>
      sessionService.onEntityChanged(() => {
        setDrawerJobId(null);
      }),
    [],
  );

  const query: OpportunityQuery = useMemo(
    () => ({
      search: search || undefined,
      department,
      location,
      workMode,
      employmentType,
      experience,
      page,
      pageSize: 20,
    }),
    [search, department, location, workMode, employmentType, experience, page],
  );

  const filters = useQuery({
    queryKey: internalCareersKeys.filters,
    queryFn: ({ signal }) => internalCareersApi.filters(signal),
  });
  const list = useQuery({
    queryKey: internalCareersKeys.opportunities(query),
    queryFn: ({ signal }) => internalCareersApi.opportunities(query, signal),
  });

  const bookmark = useMutation({
    mutationFn: async ({ id, bookmarked }: { id: string; bookmarked: boolean }) => {
      if (bookmarked) await internalCareersApi.removeBookmark(id);
      else await internalCareersApi.addBookmark(id);
    },
    onSuccess: async (_, variables) => {
      notify.success(variables.bookmarked ? 'Bookmark removed' : 'Opportunity bookmarked');
      await queryClient.invalidateQueries({ queryKey: internalCareersKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not update bookmark'),
  });

  const patchFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === ALL) next.delete(key);
    else next.set(key, value);
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearch('');
    setSearchParams({}, { replace: true });
  };

  const items = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const opportunityCount = list.data?.opportunityCount ?? 0;
  const pageSize = list.data?.pageSize ?? 20;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const hasActiveFilters =
    Boolean(search) ||
    [department, location, workMode, employmentType, experience].some((value) => value !== ALL);

  return (
    <MemberScreen
      title="Internal Careers"
      titleAdornment={<Briefcase className="size-5 text-primary" aria-hidden />}
      description="Explore internal job opportunities and grow your career at AETRAM."
      toolbar={
        <div className="flex w-full flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Showing <span className="text-foreground">{opportunityCount}</span> open{' '}
              {opportunityCount === 1 ? 'opportunity' : 'opportunities'}
            </p>
            {hasActiveFilters ? (
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={resetFilters}>
                Reset filters
              </Button>
            ) : null}
          </div>

          <div className="w-full">
            <SearchInput
              key={searchParams.toString()}
              defaultValue={search}
              className="w-full max-w-none sm:max-w-none"
              inputClassName="w-full"
              onSearch={(value) => {
                setSearch(value);
                const next = new URLSearchParams(searchParams);
                if (value) next.set('q', value);
                else next.delete('q');
                next.delete('page');
                setSearchParams(next, { replace: true });
              }}
              placeholder="Search by job title, skills or keywords..."
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            <FilterSelect
              label="Department"
              value={department}
              options={filters.data?.departments ?? []}
              onChange={(value) => patchFilter('department', value)}
            />
            <FilterSelect
              label="Location"
              value={location}
              options={filters.data?.locations ?? []}
              onChange={(value) => patchFilter('location', value)}
            />
            <FilterSelect
              label="Work Mode"
              value={workMode}
              options={filters.data?.workModes ?? []}
              onChange={(value) => patchFilter('workMode', value)}
            />
            <FilterSelect
              label="Employment Type"
              value={employmentType}
              options={filters.data?.employmentTypes ?? []}
              onChange={(value) => patchFilter('employmentType', value)}
            />
            <FilterSelect
              label="Experience"
              value={experience}
              options={filters.data?.experienceRanges ?? []}
              onChange={(value) => patchFilter('experience', value)}
            />
          </div>
        </div>
      }
    >
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError && !isRequestCancelled(list.error) ? (
        <div className="space-y-2">
          <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice>
          <Button type="button" variant="outline" onClick={() => void list.refetch()}>
            <RefreshCw />
            Retry
          </Button>
        </div>
      ) : null}

      {!list.isLoading && !(list.isError && !isRequestCancelled(list.error)) && items.length === 0 ? (
        <EmptyState
          icon={Search}
          title={
            hasActiveFilters
              ? 'No jobs match your search criteria. Try adjusting your filters.'
              : 'No internal job opportunities are currently available.'
          }
          description={
            hasActiveFilters
              ? 'Clear filters to see all eligible openings.'
              : 'Check back soon for newly published internal roles.'
          }
          action={
            hasActiveFilters ? (
              <Button type="button" onClick={resetFilters}>
                Reset Filters
              </Button>
            ) : null
          }
        />
      ) : null}

      <ul className="flex flex-col gap-3">
        {items.map((job) => {
          const applyBy = formatApplyBy(job.closingDate);
          return (
            <li
              key={job.id}
              className="cursor-pointer rounded-xl border border-border/70 bg-card/70 p-4 shadow-sm transition-colors hover:border-primary/50"
              onClick={() => {
                setDrawerJobId(job.id);
                setDrawerView('details');
              }}
            >
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
                      <Briefcase className="size-4" aria-hidden />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-foreground">{job.title}</h3>
                        {job.isNew ? (
                          <span className="rounded-md border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                            New
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        <span className="font-mono">{job.jobCode}</span>
                        {job.department ? ` · ${job.department}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={job.isBookmarked ? 'Remove bookmark' : 'Bookmark opportunity'}
                      onClick={(event) => {
                        event.stopPropagation();
                        bookmark.mutate({ id: job.id, bookmarked: job.isBookmarked });
                      }}
                      disabled={bookmark.isPending}
                    >
                      <Bookmark
                        className={cn('size-4', job.isBookmarked && 'fill-primary text-primary')}
                      />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="View details"
                      title="View details"
                      onClick={() => {
                        setDrawerJobId(job.id);
                        setDrawerView('details');
                      }}
                    >
                      <Eye className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/50 pt-3 text-xs text-muted-foreground">
                  {job.location ? <Meta icon={MapPin} label={job.location} /> : null}
                  {job.experienceRange ? <Meta icon={Briefcase} label={job.experienceRange} /> : null}
                  {job.workMode ? <Meta icon={Laptop} label={job.workMode} /> : null}
                  <Meta icon={Users} label={openingsLabel(job.openings)} />
                  <Meta icon={CalendarDays} label={applyBy ? `Apply by ${applyBy}` : 'Open until filled'} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {pageCount > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card/60 px-3 py-2 text-sm">
          <span className="text-muted-foreground">
            Showing {items.length} of {total} result{total === 1 ? '' : 's'}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={page <= 1}
              onClick={() => patchFilter('page', String(page - 1))}
            >
              Previous
            </Button>
            <span>
              Page {page} / {pageCount}
            </span>
            <Button
              type="button"
              variant="outline"
              disabled={page >= pageCount}
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.set('page', String(page + 1));
                setSearchParams(next, { replace: true });
              }}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <OpportunityDrawer
        jobPostingId={drawerJobId}
        view={drawerView}
        onViewChange={setDrawerView}
        onClose={() => setDrawerJobId(null)}
      />
    </MemberScreen>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full bg-background/60" aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{label}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Meta({
  icon: Icon,
  label,
  className,
}: {
  icon: typeof Building2;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 items-center gap-1.5', className)}>
      <Icon className="size-3.5 shrink-0 text-primary/80" aria-hidden />
      <span className="truncate">{label}</span>
    </div>
  );
}

export default memberOnly(OpenOpportunitiesScreen);
