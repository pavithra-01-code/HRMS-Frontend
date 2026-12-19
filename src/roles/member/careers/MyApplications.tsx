import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  Eye,
  Info,
  MoreHorizontal,
  RefreshCw,
  Search,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  internalCareersApi,
  internalCareersKeys,
  type ApplicationsQuery,
  type InternalApplicationDetail,
  type InternalApplicationRow,
} from '@/services/hrms/internalCareers';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

import {
  SUMMARY_FILTERS,
  categoryTone,
  formatAppliedOn,
  formatDateTime,
  summaryCardMeta,
  type SummaryFilter,
} from './applicationCategories';

const PAGE_SIZE = 8;

function summaryValue(
  filter: SummaryFilter,
  summary?: {
    total: number;
    underReview: number;
    interview: number;
    offer: number;
    selected: number;
    closed: number;
  },
) {
  if (!summary) return 0;
  switch (filter) {
    case 'All':
      return summary.total;
    case 'Under Review':
      return summary.underReview;
    case 'Interview':
      return summary.interview;
    case 'Offer':
      return summary.offer;
    case 'Selected':
      return summary.selected;
    case 'Closed':
      return summary.closed;
  }
}

function MyApplicationsScreen() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const category = (searchParams.get('category') as SummaryFilter | null) ?? 'All';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const selectedId = searchParams.get('id');
  const [detailTab, setDetailTab] = useState('progress');
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const query: ApplicationsQuery = useMemo(
    () => ({
      search: search || undefined,
      category: category === 'All' ? undefined : category,
      page,
      pageSize: PAGE_SIZE,
    }),
    [search, category, page],
  );

  const list = useQuery({
    queryKey: internalCareersKeys.applications(query),
    queryFn: () => internalCareersApi.applications(query),
  });

  const rows = list.data?.items ?? [];
  const summary = list.data?.summary;
  const total = list.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const activeId = selectedId ?? undefined;

  const detail = useQuery({
    queryKey: internalCareersKeys.application(activeId ?? ''),
    queryFn: () => internalCareersApi.application(activeId!),
    enabled: Boolean(activeId),
  });

  const withdraw = useMutation({
    mutationFn: (id: string) => internalCareersApi.withdraw(id),
    onSuccess: async () => {
      notify.success('Application withdrawn');
      await queryClient.invalidateQueries({ queryKey: internalCareersKeys.all });
      setWithdrawOpen(false);
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  const setCategory = (next: SummaryFilter) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'All') params.delete('category');
    else params.set('category', next);
    params.set('page', '1');
    setSearchParams(params);
  };

  const setPage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(next));
    setSearchParams(params);
  };

  const selectRow = (row: InternalApplicationRow) => {
    const params = new URLSearchParams(searchParams);
    params.set('id', row.id);
    setSearchParams(params);
    setDetailTab('progress');
  };

  const closeDrawer = () => {
    if (!selectedId) return;
    const params = new URLSearchParams(searchParams);
    params.delete('id');
    setSearchParams(params, { replace: true });
  };

  const resetFilters = () => {
    setSearch('');
    setSearchParams({});
  };

  const selectedRow = rows.find((row) => row.id === activeId) ?? null;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <MemberScreen
      title="My Applications"
      description="Track the status of your internal job applications and hiring progress."
      actions={
        <Button asChild variant="outline">
          <Link to="/me/careers">Browse Opportunities</Link>
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {SUMMARY_FILTERS.map((filter) => {
          const meta = summaryCardMeta(filter);
          const Icon = meta.icon;
          const active = category === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setCategory(filter)}
              className={cn(
                'rounded-xl border bg-card/80 px-4 py-3 text-left transition-colors',
                active ? 'border-primary ring-1 ring-primary/40' : 'border-border/70 hover:border-primary/40',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">{meta.label}</p>
                <Icon className={cn('size-4 shrink-0', meta.iconClass)} aria-hidden />
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums">{summaryValue(filter, summary)}</p>
            </button>
          );
        })}
      </div>

      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}

      <section className="overflow-hidden rounded-xl border border-border/70 bg-card/70">
          <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  const params = new URLSearchParams(searchParams);
                  if (event.target.value) params.set('q', event.target.value);
                  else params.delete('q');
                  params.set('page', '1');
                  setSearchParams(params);
                }}
                placeholder="Search by job title or Job ID..."
                className="pl-9"
              />
            </div>
            <Select value={category} onValueChange={(value) => setCategory(value as SummaryFilter)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                {SUMMARY_FILTERS.map((filter) => (
                  <SelectItem key={filter} value={filter}>
                    {filter === 'All' ? 'All Status' : filter}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="button" variant="outline" onClick={resetFilters}>
              <RefreshCw className="size-4" />
              Reset
            </Button>
          </div>

          {list.isLoading ? <LoadingState variant="rows" /> : null}

          {!list.isLoading && rows.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No applications match"
              description="Try another search, clear filters, or apply from Open Opportunities."
              action={
                <Button asChild>
                  <Link to="/me/careers">Open Opportunities</Link>
                </Button>
              }
            />
          ) : null}

          {rows.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="bg-muted/40 text-left text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Job Title / Job ID</th>
                      <th className="px-4 py-3 font-medium">Applied On</th>
                      <th className="px-4 py-3 font-medium">Current Status</th>
                      <th className="px-4 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const active = row.id === activeId;
                      return (
                        <tr
                          key={row.id}
                          className={cn(
                            'cursor-pointer border-t border-border/50 transition-colors',
                            active ? 'bg-primary/10 ring-1 ring-inset ring-primary/50' : 'hover:bg-muted/30',
                          )}
                          onClick={() => selectRow(row)}
                        >
                          <td className="px-4 py-3">
                            <div className="font-medium text-foreground">{row.title}</div>
                            <div className="text-xs text-muted-foreground">
                              {row.jobCode}
                              {row.department ? ` · ${row.department}` : ''}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{formatAppliedOn(row.appliedOn)}</td>
                          <td className="px-4 py-3">
                            <StatusBadge label={row.category || row.stage} tone={categoryTone(row.category || row.stage)} />
                          </td>
                          <td className="px-4 py-3" onClick={(event) => event.stopPropagation()}>
                            <div className="flex items-center gap-1">
                              <Button type="button" size="icon" variant="ghost" onClick={() => selectRow(row)} aria-label="View details">
                                <Eye className="size-4" />
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button type="button" size="icon" variant="ghost" aria-label="More actions">
                                    <MoreHorizontal className="size-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onSelect={() => selectRow(row)}>View details</DropdownMenuItem>
                                  {row.jobPostingId ? (
                                    <DropdownMenuItem asChild>
                                      <Link to={`/me/careers/jobs/${row.jobPostingId}`}>View job</Link>
                                    </DropdownMenuItem>
                                  ) : null}
                                  {row.canWithdraw ? (
                                    <DropdownMenuItem
                                      onSelect={() => {
                                        selectRow(row);
                                        setWithdrawOpen(true);
                                      }}
                                    >
                                      Withdraw
                                    </DropdownMenuItem>
                                  ) : null}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-4 py-3 text-sm text-muted-foreground">
                <span>
                  Showing {from} – {to} of {total} applications
                </span>
                <div className="flex items-center gap-1">
                  <Button type="button" size="icon" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    <ChevronLeft className="size-4" />
                  </Button>
                  <span className="min-w-8 text-center font-medium text-foreground">{page}</span>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </section>

      <Sheet
        open={Boolean(activeId)}
        onOpenChange={(open) => {
          if (!open) closeDrawer();
        }}
      >
        <SheetContent side="right" className="w-full sm:max-w-xl">
          {detail.isLoading && !detail.data ? (
            <>
              <SheetHeader>
                <SheetTitle>Application Details</SheetTitle>
                <SheetDescription>Loading application progress and details...</SheetDescription>
              </SheetHeader>
              <SheetBody>
                <LoadingState variant="rows" />
              </SheetBody>
            </>
          ) : detail.isError ? (
            <>
              <SheetHeader>
                <SheetTitle>Application Details</SheetTitle>
                <SheetDescription>Unable to load application details.</SheetDescription>
              </SheetHeader>
              <SheetBody>
                <PageNotice tone="danger">{getErrorMessage(detail.error)}</PageNotice>
              </SheetBody>
            </>
          ) : detail.data ? (
            <ApplicationDetailPanel
              detail={detail.data}
              tab={detailTab}
              onTabChange={setDetailTab}
              onWithdraw={() => setWithdrawOpen(true)}
            />
          ) : null}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={withdrawOpen}
        onOpenChange={setWithdrawOpen}
        title="Withdraw application?"
        destructive
        confirmLabel={withdraw.isPending ? 'Withdrawing…' : 'Withdraw Application'}
        description={
          <span>
            Withdraw your application for{' '}
            <strong>{detail.data?.title ?? selectedRow?.title}</strong> ({detail.data?.jobCode ?? selectedRow?.jobCode})?
            This cannot be undone.
          </span>
        }
        onConfirm={async () => {
          if (!activeId) return;
          await withdraw.mutateAsync(activeId);
        }}
      />
    </MemberScreen>
  );
}

function ApplicationDetailPanel({
  detail,
  tab,
  onTabChange,
  onWithdraw,
}: {
  detail: InternalApplicationDetail;
  tab: string;
  onTabChange: (value: string) => void;
  onWithdraw: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <SheetHeader>
        <div className="flex items-start justify-between gap-3 pr-8">
          <div>
            <SheetTitle>{detail.title}</SheetTitle>
            <SheetDescription className="mt-1">
              {detail.jobCode}
              {detail.department ? ` · ${detail.department}` : ''}
            </SheetDescription>
          </div>
          <StatusBadge label={detail.statusLabel || detail.category} tone={categoryTone(detail.category)} />
        </div>
      </SheetHeader>

      <SheetBody className="p-0">
        <Tabs value={tab} onValueChange={onTabChange} className="flex flex-1 flex-col">
        <TabsList className="mx-4 mt-3 h-auto w-auto flex-wrap justify-start gap-1 bg-transparent p-0">
          {(
            [
              ['progress', 'Application Progress'],
              ['details', 'Application Details'],
              ['documents', 'Documents'],
              ['activity', 'Activity'],
            ] as const
          ).map(([value, label]) => (
            <TabsTrigger
              key={value}
              value={value}
              className="rounded-lg border border-transparent px-3 py-1.5 data-[state=active]:border-primary/40 data-[state=active]:bg-primary/10"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="progress" className="mt-0 flex-1 space-y-4 p-4">
          <ProgressTracker steps={detail.progress} />
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4">
            <div className="flex gap-2">
              <Info className="mt-0.5 size-4 shrink-0 text-sky-400" />
              <div>
                <p className="font-medium text-foreground">{detail.statusLabel}</p>
                <p className="mt-1 text-sm text-muted-foreground">{detail.statusMessage}</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border/70 p-4">
            <h3 className="mb-3 font-medium">Application Information</h3>
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <InfoItem label="Applied On" value={formatAppliedOn(detail.appliedOn)} />
              <InfoItem label="Department" value={detail.department ?? '—'} />
              <InfoItem label="Openings" value={detail.openings != null ? String(detail.openings) : '—'} />
              <InfoItem label="Location" value={detail.location ?? '—'} />
              <InfoItem label="Work Mode" value={detail.workMode ?? '—'} />
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="details" className="mt-0 flex-1 p-4">
          <div className="rounded-xl border border-border/70 p-4">
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <InfoItem label="Candidate / Employee Name" value={detail.employeeName ?? '—'} />
              <InfoItem label="Employee ID" value={detail.employeeCode ?? '—'} />
              <InfoItem label="Job ID" value={detail.jobCode} />
              <InfoItem label="Job Title" value={detail.title} />
              <InfoItem label="Department" value={detail.department ?? '—'} />
              {detail.currentDesignation ? <InfoItem label="Current Designation" value={detail.currentDesignation} /> : null}
              {detail.experienceYears != null ? (
                <InfoItem label="Relevant Experience" value={`${detail.experienceYears} yrs`} />
              ) : null}
              {detail.skills ? <InfoItem label="Key Skills" value={detail.skills} /> : null}
              <InfoItem label="Application Date" value={formatAppliedOn(detail.appliedOn)} />
              {detail.remarks ? <InfoItem label="Application Remarks" value={detail.remarks} /> : null}
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="documents" className="mt-0 flex-1 p-4">
          {detail.documents.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
              No documents are available for this application.
            </p>
          ) : (
            <ul className="space-y-2">
              {detail.documents.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/70 px-3 py-3">
                  <div>
                    <p className="font-medium">{doc.documentName}</p>
                    <p className="text-xs text-muted-foreground">
                      {doc.documentType}
                      {doc.contentType ? ` · ${doc.contentType}` : ''} · {formatAppliedOn(doc.uploadedOn)}
                    </p>
                  </div>
                  {doc.canDownload ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        internalCareersApi
                          .downloadDocument(detail.id, doc.id, doc.documentName)
                          .catch((error) => notify.error(getErrorMessage(error)))
                      }
                    >
                      <Download className="size-4" />
                      Download
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="activity" className="mt-0 flex-1 p-4">
          {detail.activity.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
          ) : (
            <ol className="space-y-3">
              {detail.activity.map((item, index) => (
                <li key={`${item.at}-${index}`} className="rounded-xl border border-border/70 px-3 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{item.title}</p>
                      {item.detail ? <p className="mt-1 text-sm text-muted-foreground">{item.detail}</p> : null}
                    </div>
                    <time className="shrink-0 text-xs text-muted-foreground">{formatDateTime(item.at)}</time>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </TabsContent>
        </Tabs>
      </SheetBody>

      <SheetFooter>
        {detail.canWithdraw ? (
          <Button type="button" variant="destructive" className="w-full" onClick={onWithdraw}>
            <X className="size-4" />
            Withdraw Application
          </Button>
        ) : (
          <div className="flex w-full items-center gap-2 rounded-lg border border-border/70 px-3 py-2 text-sm text-muted-foreground">
            <TriangleAlert className="size-4 shrink-0 text-amber-500" />
            Withdrawal is not available for this application status.
          </div>
        )}
      </SheetFooter>
    </div>
  );
}

function ProgressTracker({
  steps,
}: {
  steps: InternalApplicationDetail['progress'];
}) {
  return (
    <ol className="grid grid-cols-5 gap-2">
      {steps.map((step, index) => {
        const complete = step.state === 'complete';
        const current = step.state === 'current';
        return (
          <li key={step.key} className="relative flex flex-col items-center text-center">
            {index < steps.length - 1 ? (
              <span
                className={cn(
                  'absolute left-[calc(50%+14px)] right-[calc(-50%+14px)] top-3 h-0.5',
                  complete ? 'bg-emerald-500' : 'bg-border',
                )}
                aria-hidden
              />
            ) : null}
            <span
              className={cn(
                'relative z-10 flex size-7 items-center justify-center rounded-full border',
                complete && 'border-emerald-500 bg-emerald-500/20 text-emerald-400',
                current && 'border-primary bg-primary/20 text-primary',
                !complete && !current && 'border-border bg-muted/40 text-muted-foreground',
              )}
            >
              {complete ? <CheckCircle2 className="size-4" /> : <Circle className="size-3.5" />}
            </span>
            <span className="mt-2 text-xs font-medium">{step.label}</span>
            <span className="mt-0.5 text-[11px] text-muted-foreground">
              {complete && step.completedOn
                ? formatAppliedOn(step.completedOn)
                : current
                  ? 'In Progress'
                  : '—'}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium text-foreground">{value}</dd>
    </div>
  );
}

export default memberOnly(MyApplicationsScreen);
