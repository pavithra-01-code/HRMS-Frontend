import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  MoreHorizontal,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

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
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  internalCareersApi,
  internalCareersKeys,
  type InternalReferralDetail,
  type InternalReferralRow,
  type ReferralsQuery,
} from '@/services/hrms/internalCareers';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

import { formatAppliedOn, formatDateTime } from './applicationCategories';

const PAGE_SIZE = 8;

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
}

function MyReferralsScreen() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const selectedId = searchParams.get('id');
  const [detailTab, setDetailTab] = useState('details');

  const query: ReferralsQuery = useMemo(
    () => ({
      search: search || undefined,
      page,
      pageSize: PAGE_SIZE,
    }),
    [search, page],
  );

  const list = useQuery({
    queryKey: internalCareersKeys.referrals(query),
    queryFn: () => internalCareersApi.referrals(query),
  });

  const rows = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeId = selectedId;

  const detail = useQuery({
    queryKey: internalCareersKeys.referral(activeId ?? ''),
    queryFn: () => internalCareersApi.referral(activeId!),
    enabled: Boolean(activeId),
  });

  const setPage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(next));
    setSearchParams(params);
  };

  const selectRow = (row: InternalReferralRow) => {
    const params = new URLSearchParams(searchParams);
    params.set('id', row.id);
    setSearchParams(params);
    setDetailTab('details');
  };

  const closeDetail = () => {
    const params = new URLSearchParams(searchParams);
    params.delete('id');
    setSearchParams(params);
  };

  const resetFilters = () => {
    setSearch('');
    setSearchParams({});
  };

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <MemberScreen
      title="My Referrals"
      titleAdornment={<Users className="size-5 text-primary" aria-hidden />}
      description="Track the candidates you have referred for internal opportunities."
      actions={
        <Button asChild variant="outline">
          <Link to="/me/careers">Browse Opportunities</Link>
        </Button>
      }
    >
      <div className="max-w-xs rounded-xl border border-primary/40 bg-card/80 px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">Total Referrals</p>
          <Users className="size-4 text-primary" aria-hidden />
        </div>
        <p className="mt-2 text-2xl font-semibold tabular-nums">{total}</p>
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
                placeholder="Search by candidate name, job title or Job ID..."
                className="pl-9"
              />
            </div>
            <Button type="button" variant="outline" onClick={resetFilters}>
              <RefreshCw className="size-4" />
              Reset
            </Button>
          </div>

          {list.isLoading ? <LoadingState variant="rows" /> : null}

          {!list.isLoading && rows.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No referrals yet"
              description="Refer a candidate from a job details page."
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
                      <th className="px-4 py-3 font-medium">Candidate / Job ID</th>
                      <th className="px-4 py-3 font-medium">Job Title</th>
                      <th className="px-4 py-3 font-medium">Referred On</th>
                      <th className="px-4 py-3 font-medium">Status</th>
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
                            <div className="flex items-center gap-3">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                                {initials(row.candidateName)}
                              </span>
                              <div>
                                <div className="font-medium text-foreground">{row.candidateName}</div>
                                <div className="text-xs text-muted-foreground">{row.jobCode || '—'}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">{row.title}</td>
                          <td className="px-4 py-3 text-muted-foreground">{formatAppliedOn(row.referredOn)}</td>
                          <td className="px-4 py-3">{row.linkStatus || 'Submitted'}</td>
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
                                  <DropdownMenuItem onSelect={() => selectRow(row)}>View referral details</DropdownMenuItem>
                                  {row.jobPostingId ? (
                                    <DropdownMenuItem asChild>
                                      <Link to={`/me/careers/jobs/${row.jobPostingId}`}>View job</Link>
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
                  Showing {from} – {to} of {total} referrals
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
          if (!open) closeDetail();
        }}
      >
        <SheetContent side="right" showCloseButton={false} className="w-full overflow-y-auto p-0 sm:max-w-xl">
          {!activeId || (!detail.data && detail.isLoading) ? (
            <div className="p-6">
              {detail.isLoading ? (
                <LoadingState variant="rows" />
              ) : (
                <p className="text-sm text-muted-foreground">Select a referral to view details.</p>
              )}
            </div>
          ) : detail.isError ? (
            <div className="p-4">
              <PageNotice tone="danger">{getErrorMessage(detail.error)}</PageNotice>
            </div>
          ) : detail.data ? (
            <ReferralDetailPanel
              detail={detail.data}
              tab={detailTab}
              onTabChange={setDetailTab}
              onClose={closeDetail}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </MemberScreen>
  );
}

function ReferralDetailPanel({
  detail,
  tab,
  onTabChange,
  onClose,
}: {
  detail: InternalReferralDetail;
  tab: string;
  onTabChange: (value: string) => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [sharedLink, setSharedLink] = useState<string | null>(null);
  const resend = useMutation({
    mutationFn: () => internalCareersApi.resendReferral(detail.id),
    onSuccess: async (result) => {
      if (result.invitationUrl) {
        setSharedLink(result.invitationUrl);
        notify.success('The previous link no longer works. Share the new application link below.');
      } else {
        setSharedLink(null);
        notify.success('A new application link was sent. The previous link no longer works.');
      }
      await queryClient.invalidateQueries({ queryKey: internalCareersKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not resend the invitation'),
  });
  const canResend = ['Invitation not sent', 'Invitation expired', 'Invitation sent'].includes(detail.linkStatus ?? '');
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-border/60 p-4">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
            {initials(detail.candidateName)}
          </span>
          <div>
            <h2 className="text-lg font-semibold">{detail.candidateName}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {detail.jobCode || '—'}
              {detail.title ? ` | ${detail.title}` : ''}
            </p>
          </div>
        </div>
        <Button type="button" size="icon" variant="ghost" onClick={onClose} aria-label="Close details">
          <X className="size-4" />
        </Button>
      </div>

      <Tabs value={tab} onValueChange={onTabChange} className="flex flex-1 flex-col">
        <TabsList className="mx-4 mt-3 h-auto w-auto flex-wrap justify-start gap-1 bg-transparent p-0">
          {(
            [
              ['details', 'Referral Details'],
              ['profile', 'Candidate Profile'],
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

        <TabsContent value="details" className="mt-0 flex-1 p-4">
          <div className="rounded-xl border border-border/70 p-4">
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <InfoItem label="Candidate Name" value={detail.candidateName} />
              <InfoItem label="Job ID" value={detail.jobCode || '—'} />
              <InfoItem label="Job Title" value={detail.title} />
              <InfoItem label="Department" value={detail.department ?? '—'} />
              <InfoItem label="Referred On" value={formatAppliedOn(detail.referredOn)} />
              <InfoItem label="Invitation" value={detail.linkStatus || 'Submitted'} />
              <InfoItem label="Relationship" value={detail.relationship || '—'} />
              <InfoItem
                label="Referred By"
                value={
                  detail.referrerName
                    ? `${detail.referrerName}${detail.referrerEmployeeCode ? ` (${detail.referrerEmployeeCode})` : ''}`
                    : '—'
                }
              />
              {detail.remarks ? <InfoItem label="Referral Remarks" value={detail.remarks} /> : null}
            </dl>
            {canResend ? (
              <Button type="button" className="mt-4" variant="outline" disabled={resend.isPending} onClick={() => resend.mutate()}>
                {resend.isPending ? 'Sending…' : 'Resend invitation'}
              </Button>
            ) : null}
            {sharedLink ? (
              <Input className="mt-3" readOnly value={sharedLink} onFocus={(event) => event.currentTarget.select()} />
            ) : null}
          </div>
        </TabsContent>

        <TabsContent value="profile" className="mt-0 flex-1 p-4">
          <div className="rounded-xl border border-border/70 p-4">
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <InfoItem label="Candidate Name" value={detail.candidateName} />
              <InfoItem label="Email" value={detail.candidateEmail} />
              <InfoItem label="Phone" value={detail.candidatePhone ?? '—'} />
              <InfoItem label="Location" value={detail.location ?? '—'} />
              {detail.experienceYears != null ? (
                <InfoItem label="Experience" value={`${detail.experienceYears} yrs`} />
              ) : null}
              {detail.currentCompany ? <InfoItem label="Current Company" value={detail.currentCompany} /> : null}
              {detail.currentDesignation ? (
                <InfoItem label="Current Designation" value={detail.currentDesignation} />
              ) : null}
              {detail.skills ? <InfoItem label="Skills" value={detail.skills} /> : null}
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="documents" className="mt-0 flex-1 p-4">
          {detail.documents.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
              The candidate keeps their resume and answers. Those are not shown on this referral.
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
                          .downloadReferralDocument(detail.id, doc.id, doc.documentName)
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
    </div>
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

export default memberOnly(MyReferralsScreen);
