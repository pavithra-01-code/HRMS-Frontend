import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  CircleX,
  Eye,
  FileText,
  Mail,
  Pencil,
  RefreshCw,
  RotateCcw,
  Send,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { MetricCard } from '@/components/common/MetricCard';
import { PageShell } from '@/components/common/PageShell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { atsApi, type AtsOffer } from '@/services/hrms/ats';
import { notify } from '@/services/notification/toast.service';

import { OfferLetterTemplatesStudio } from './OfferLetterTemplatesStudio';
import { toneFor } from './AtsShell';

type TabKey = 'offers' | 'approval' | 'released' | 'responses' | 'templates';
type DrawerTab = 'Offer Details' | 'CTC Breakup' | 'Approval History' | 'Response';

export default function AtsOffersPage() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = ((params.get('tab') as TabKey) || 'offers') as TabKey;
  const [search, setSearch] = useState('');
  const [jobFilter, setJobFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [selected, setSelected] = useState<string[]>([]);
  const [view, setView] = useState<AtsOffer | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('Offer Details');
  const [remarks, setRemarks] = useState('');
  const [notifyCandidate, setNotifyCandidate] = useState(true);
  const [personalEmail, setPersonalEmail] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ applicationId: '', ctc: '', joinDate: '', submitForApproval: true });

  const offers = useQuery({ queryKey: ['ats', 'offers'], queryFn: atsApi.offers });
  const applicants = useQuery({
    queryKey: ['ats', 'applicants', 'for-offers'],
    queryFn: async () => (await atsApi.applicants({ pageSize: 300 })).items,
  });
  const audit = useQuery({
    queryKey: ['ats', 'audit'],
    queryFn: atsApi.audit,
    enabled: !!view,
  });

  const list = offers.data ?? [];
  const metrics = useMemo(() => ({
    draft: list.filter((row) => row.status === 'Draft').length,
    pending: list.filter((row) => row.status === 'Approval Pending').length,
    released: list.filter((row) => row.status === 'Released').length,
    accepted: list.filter((row) => row.status === 'Accepted').length,
    declined: list.filter((row) => row.status === 'Declined' || row.response === 'Declined').length,
  }), [list]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return list.filter((row) => {
      if (tab === 'approval' && row.status !== 'Approval Pending') return false;
      if (tab === 'released' && row.status !== 'Released') return false;
      if (tab === 'responses' && !row.response && row.status !== 'Accepted' && row.status !== 'Declined') return false;
      if (jobFilter !== 'All' && row.jobCode !== jobFilter) return false;
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (departmentFilter !== 'All' && (row.department ?? '') !== departmentFilter) return false;
      if (!needle) return true;
      return (
        row.candidate.toLowerCase().includes(needle)
        || (row.email ?? '').toLowerCase().includes(needle)
        || (row.jobCode ?? '').toLowerCase().includes(needle)
        || (row.title ?? '').toLowerCase().includes(needle)
      );
    });
  }, [list, tab, search, jobFilter, statusFilter, departmentFilter]);

  const jobCodes = useMemo(
    () => [...new Set(list.map((row) => row.jobCode).filter(Boolean) as string[])].sort(),
    [list],
  );
  const departments = useMemo(
    () => [...new Set(list.map((row) => row.department).filter(Boolean) as string[])].sort(),
    [list],
  );

  const offerAudit = useMemo(
    () => (audit.data ?? []).filter((row) => row.category === 'Offer').slice(0, 12),
    [audit.data],
  );

  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ['ats', 'offers'] });
    await client.invalidateQueries({ queryKey: ['ats', 'audit'] });
  };

  const create = useMutation({
    mutationFn: () => atsApi.createOffer({
      applicationId: form.applicationId,
      ctc: Number(form.ctc),
      joinDate: form.joinDate || null,
      validityDays: 7,
      submitForApproval: form.submitForApproval,
      breakupJson: JSON.stringify({
        basic: Math.round(Number(form.ctc) * 0.6),
        hra: Math.round(Number(form.ctc) * 0.2),
        special: Math.round(Number(form.ctc) * 0.2),
      }),
    }),
    onSuccess: async () => {
      notify.success(form.submitForApproval ? 'Offer submitted for approval' : 'Offer drafted');
      setCreateOpen(false);
      setForm({ applicationId: '', ctc: '', joinDate: '', submitForApproval: true });
      await refresh();
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const act = useMutation({
    mutationFn: async (input: {
      id: string;
      kind: 'submit' | 'approve' | 'approveRelease' | 'reject' | 'changes' | 'release' | 'accept' | 'decline';
    }) => {
      const notifyOptions = {
        notifyCandidate,
        notifyEmail: notifyCandidate ? personalEmail.trim() || null : null,
      };
      if (notifyCandidate && (input.kind === 'approveRelease' || input.kind === 'release')) {
        if (!personalEmail.trim().includes('@')) {
          throw new Error('Enter a valid personal email ID to notify the candidate.');
        }
      }
      if (input.kind === 'submit') return atsApi.submitOffer(input.id);
      if (input.kind === 'approve') return atsApi.decideOffer(input.id, true, remarks || undefined);
      if (input.kind === 'approveRelease') {
        return atsApi.decideOffer(input.id, true, remarks || undefined, { release: true, ...notifyOptions });
      }
      if (input.kind === 'reject') return atsApi.decideOffer(input.id, false, remarks || undefined);
      if (input.kind === 'changes') return atsApi.decideOffer(input.id, false, remarks || undefined, { requestChanges: true });
      if (input.kind === 'release') {
        return atsApi.releaseOffer(input.id, { remarks: remarks || undefined, ...notifyOptions });
      }
      if (input.kind === 'accept') return atsApi.respondOffer(input.id, 'Accepted');
      return atsApi.respondOffer(input.id, 'Declined');
    },
    onSuccess: async (_, variables) => {
      const labels: Record<typeof variables.kind, string> = {
        submit: 'Offer submitted',
        approve: 'Offer approved',
        approveRelease: notifyCandidate ? 'Offer approved & released — candidate notified' : 'Offer approved & released',
        reject: 'Offer rejected',
        changes: 'Changes requested',
        release: notifyCandidate ? 'Offer released — candidate notified' : 'Offer released',
        accept: 'Offer accepted — candidate is eligible for Onboard invitations (not hired yet)',
        decline: 'Offer declined',
      };
      notify.success(labels[variables.kind]);
      setRemarks('');
      await refresh();
      const next = (await atsApi.offers()).find((row) => row.id === variables.id);
      setView(next ?? null);
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const setTab = (next: TabKey) => {
    const copy = new URLSearchParams(params);
    copy.set('tab', next);
    setParams(copy, { replace: true });
  };

  const resetFilters = () => {
    setSearch('');
    setJobFilter('All');
    setStatusFilter('All');
    setDepartmentFilter('All');
  };

  const openView = (row: AtsOffer) => {
    setView(row);
    setDrawerTab('Offer Details');
    setRemarks('');
    setNotifyCandidate(true);
    setPersonalEmail(row.email ?? '');
  };

  const breakup = parseBreakup(view?.breakupJson, view?.ctc ?? 0);

  return (
    <PageShell
      title="Offer Management"
      description="Draft, approve, release and track candidate offer responses."
      lead={<p className="text-xs text-muted-foreground">HRMS 2.0 / Recruitment / Offer Management</p>}
      actions={<Button onClick={() => setCreateOpen(true)}>+ Create Offer</Button>}
    >
      <div className="grid gap-3 md:grid-cols-5">
        <MetricCard label="Draft" value={metrics.draft} icon={<FileText className="h-4 w-4" />} tone="info" />
        <MetricCard label="Approval Pending" value={metrics.pending} icon={<Send className="h-4 w-4" />} tone="warning" />
        <MetricCard label="Released" value={metrics.released} icon={<Mail className="h-4 w-4" />} tone="info" />
        <MetricCard label="Accepted" value={metrics.accepted} icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
        <MetricCard label="Declined" value={metrics.declined} icon={<CircleX className="h-4 w-4" />} tone="danger" />
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as TabKey)}>
        <TabsList variant="soft" className="flex-wrap">
          <TabsTrigger value="offers">Offers</TabsTrigger>
          <TabsTrigger value="templates">Offer Templates</TabsTrigger>
          <TabsTrigger value="approval">Approval Queue ({metrics.pending})</TabsTrigger>
          <TabsTrigger value="released">Released Offers</TabsTrigger>
          <TabsTrigger value="responses">Responses</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab !== 'templates' && (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[200px] flex-1">
              <Label className="block text-xs text-muted-foreground">Search</Label>
              <Input
                className="mt-1 h-9"
                placeholder="Search by candidate, Job ID or role..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <SelectField label="Job ID" selectClassName="w-[130px]" value={jobFilter} onChange={setJobFilter} options={[['All', 'All'], ...jobCodes.map((code) => [code, code] as const)]} />
            <SelectField
              label="Offer Status"
              selectClassName="w-[150px]"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                ['All', 'All'],
                ['Draft', 'Draft'],
                ['Approval Pending', 'Approval Pending'],
                ['Approved', 'Approved'],
                ['Released', 'Released'],
                ['Accepted', 'Accepted'],
                ['Declined', 'Declined'],
              ]}
            />
            <SelectField
              label="Department"
              selectClassName="w-[150px]"
              value={departmentFilter}
              onChange={setDepartmentFilter}
              options={[['All', 'All'], ...departments.map((name) => [name, name] as const)]}
            />
            <Button type="button" variant="outline" size="icon" className="h-9 w-9" title="Reset filters" aria-label="Reset filters" onClick={resetFilters}>
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={() => offers.refetch()} title="Refresh" aria-label="Refresh">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>

          {offers.isLoading ? <LoadingState label="Loading offers…" /> : (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="w-9 px-2.5 py-2.5">
                      <input
                        type="checkbox"
                        checked={selected.length > 0 && selected.length === filtered.length}
                        onChange={(event) => setSelected(event.target.checked ? filtered.map((row) => row.id) : [])}
                      />
                    </th>
                    {['Candidate', 'Job ID', 'Role / Designation', 'Proposed CTC', 'Offer Date', 'Status', 'Response'].map((head) => (
                      <th key={head} className="whitespace-nowrap px-2.5 py-2.5 font-medium">{head}</th>
                    ))}
                    <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr key={row.id} className="border-t align-middle hover:bg-muted/20">
                      <td className="w-9 px-2.5 py-2.5">
                        <input
                          type="checkbox"
                          checked={selected.includes(row.id)}
                          onChange={(event) => setSelected((prev) => event.target.checked ? [...prev, row.id] : prev.filter((id) => id !== row.id))}
                        />
                      </td>
                      <td className="max-w-[230px] px-2.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                            {initials(row.candidate)}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-medium" title={row.candidate}>{row.candidate}</div>
                            <div className="truncate text-xs text-muted-foreground" title={row.email ?? undefined}>{row.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-xs text-primary">{row.jobCode || '—'}</td>
                      <td className="max-w-[180px] truncate px-2.5 py-2.5" title={row.title || undefined}>{row.title || '—'}</td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 font-medium tabular-nums">{formatCtc(row.ctc)}</td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 tabular-nums">{formatDate(row.offerDate)}</td>
                      <td className="whitespace-nowrap px-2.5 py-2.5"><StatusBadge label={row.status} tone={toneFor(row.status)} /></td>
                      <td className="whitespace-nowrap px-2.5 py-2.5">
                        {row.response
                          ? <StatusBadge label={row.response} tone={toneFor(row.response)} />
                          : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openView(row)} title="View">
                            <Eye className="h-4 w-4" />
                          </Button>
                          {tab !== 'responses' && (
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openView(row)} title="Manage">
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
                        No offers match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          <div className="text-xs text-muted-foreground">
            Showing {filtered.length === 0 ? 0 : 1} – {filtered.length} of {list.length} offers.
          </div>
        </>
      )}

      {tab === 'templates' && <OfferLetterTemplatesStudio />}

      <Sheet open={!!view} onOpenChange={(next) => !next && setView(null)}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-[42%]">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>Offer Details & Approval</SheetTitle>
          </SheetHeader>
          {view && (
            <>
              <div className="border-b px-4 py-3">
                <div className="flex items-start gap-3 rounded-xl border p-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                    {initials(view.candidate)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{view.candidate}</div>
                    <div className="text-xs text-muted-foreground">{view.title} | {view.jobCode}</div>
                  </div>
                  <StatusBadge label={view.status} tone={toneFor(view.status)} />
                </div>
              </div>
              <div className="border-b px-4 py-3">
                <Tabs value={drawerTab} onValueChange={(value) => setDrawerTab(value as DrawerTab)}>
                  <TabsList variant="soft" className="w-full justify-start overflow-x-auto">
                    <TabsTrigger value="Offer Details">Offer Details</TabsTrigger>
                    <TabsTrigger value="CTC Breakup">CTC Breakup</TabsTrigger>
                    <TabsTrigger value="Approval History">Approval History</TabsTrigger>
                    <TabsTrigger value="Response">Response</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
                {drawerTab === 'Offer Details' && (
                  <>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <Detail label="Job ID" value={view.jobCode || '—'} />
                      <Detail label="Role" value={view.title || '—'} />
                      <Detail label="Department" value={view.department || '—'} />
                      <Detail label="Offer No." value={view.offerNumber || '—'} />
                      <Detail label="Offer Date" value={formatDate(view.offerDate)} />
                      <Detail label="Validity" value={view.expiryDate ? formatDate(view.expiryDate) : '—'} />
                      <Detail label="Joining Date" value={view.joinDate ? formatDate(view.joinDate) : '—'} />
                      <Detail label="Proposed CTC" value={formatCtc(view.ctc)} />
                      <Detail label="Revision" value={`R${view.revision}`} />
                      <Detail label="Response" value={view.response || '—'} />
                    </dl>
                    <div className="rounded-xl border p-3">
                      <div className="text-sm font-medium">Offer letter</div>
                      <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                        <div className="truncate text-primary">
                          Offer_{(view.candidate || 'Candidate').replace(/\s+/g, '')}.pdf
                        </div>
                        <span className="text-xs text-muted-foreground">PDF · generated</span>
                      </div>
                    </div>
                    <ApprovalStepper status={view.status} offerDate={view.offerDate} />
                    <div>
                      <Label>Remarks</Label>
                      <Textarea
                        className="mt-1"
                        placeholder="Add approval remarks (optional)..."
                        value={remarks}
                        onChange={(event) => setRemarks(event.target.value)}
                      />
                    </div>
                    <div className="space-y-2 rounded-xl border p-3">
                      <label className="inline-flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={notifyCandidate}
                          onChange={(event) => setNotifyCandidate(event.target.checked)}
                        />
                        Notify candidate by personal email
                      </label>
                      {notifyCandidate && (
                        <div>
                          <Label>Personal mail ID *</Label>
                          <Input
                            className="mt-1"
                            type="email"
                            placeholder="candidate@example.com"
                            value={personalEmail}
                            onChange={(event) => setPersonalEmail(event.target.value)}
                          />
                          <p className="mt-1 text-xs text-muted-foreground">
                            Offer notification is sent to this address when you release the offer.
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                )}
                {drawerTab === 'CTC Breakup' && (
                  <div className="space-y-2 text-sm">
                    {breakup.map((item) => (
                      <div key={item.label} className="flex items-center justify-between rounded-xl border px-3 py-2">
                        <span>{item.label}</span>
                        <span className="font-medium">{formatCtc(item.amount)}</span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between rounded-xl border border-primary/40 bg-primary/5 px-3 py-2 font-medium">
                      <span>Total CTC</span>
                      <span>{formatCtc(view.ctc)}</span>
                    </div>
                  </div>
                )}
                {drawerTab === 'Approval History' && (
                  <div className="space-y-2 text-sm">
                    {offerAudit.length === 0 && (
                      <div className="rounded-xl border p-3 text-muted-foreground">No approval activity recorded yet.</div>
                    )}
                    {offerAudit.map((row) => (
                      <div key={row.id} className="rounded-xl border p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium">{row.action}</span>
                          <span className="text-xs text-muted-foreground">{new Date(row.at).toLocaleString()}</span>
                        </div>
                        {(row.updatedJson || row.previousJson) && (
                          <div className="mt-1 text-xs text-muted-foreground">
                            {row.previousJson ? `${row.previousJson} → ` : ''}{row.updatedJson}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {drawerTab === 'Response' && (
                  <div className="space-y-3 text-sm">
                    <div className="rounded-xl border p-3">
                      <div className="text-muted-foreground">Current response</div>
                      <div className="mt-1">
                        {view.response
                          ? <StatusBadge label={view.response} tone={toneFor(view.response)} />
                          : 'Awaiting candidate response'}
                      </div>
                    </div>
                    {view.status === 'Released' && (
                      <div className="flex flex-wrap gap-2">
                        <Button disabled={act.isPending} onClick={() => act.mutate({ id: view.id, kind: 'accept' })}>
                          <ThumbsUp className="mr-1 h-4 w-4" /> Accept
                        </Button>
                        <Button variant="outline" disabled={act.isPending} onClick={() => act.mutate({ id: view.id, kind: 'decline' })}>
                          <ThumbsDown className="mr-1 h-4 w-4" /> Decline
                        </Button>
                      </div>
                    )}
                    {view.status === 'Accepted' && (
                      <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3">
                        <div className="font-medium">Onboarding Pending</div>
                        <p className="text-xs text-muted-foreground">
                          Offer accepted does not create an employee. Import this candidate from Onboard → Candidate
                          Invitations to continue.
                        </p>
                        <Button variant="outline" onClick={() => navigate('/ops/onboard/invitations')}>
                          View Onboarding
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t p-4">
                <Button variant="outline" onClick={() => setView(null)}>Cancel</Button>
                {view.status === 'Draft' && (
                  <Button disabled={act.isPending} onClick={() => act.mutate({ id: view.id, kind: 'submit' })}>
                    Submit for Approval
                  </Button>
                )}
                {(view.status === 'Draft' || view.status === 'Approval Pending' || view.status === 'Approved') && (
                  <>
                    <Button
                      variant="outline"
                      className="text-destructive"
                      disabled={act.isPending}
                      onClick={() => act.mutate({ id: view.id, kind: 'reject' })}
                    >
                      Reject
                    </Button>
                    <Button
                      variant="outline"
                      disabled={act.isPending}
                      onClick={() => act.mutate({ id: view.id, kind: 'changes' })}
                    >
                      Request Changes
                    </Button>
                    <Button
                      disabled={
                        act.isPending
                        || (notifyCandidate && !personalEmail.trim().includes('@'))
                      }
                      onClick={() => act.mutate({ id: view.id, kind: 'approveRelease' })}
                    >
                      Approve & Release
                    </Button>
                  </>
                )}
                {view.status === 'Approved' && (
                  <Button
                    disabled={
                      act.isPending
                      || (notifyCandidate && !personalEmail.trim().includes('@'))
                    }
                    onClick={() => act.mutate({ id: view.id, kind: 'release' })}
                  >
                    <Mail className="mr-1 h-4 w-4" />
                    Release Offer
                  </Button>
                )}
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={createOpen} onOpenChange={setCreateOpen}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-xl">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>Create Offer</SheetTitle>
          </SheetHeader>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            <label className="block text-sm">
              Candidate / Application
              <select
                className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                value={form.applicationId}
                onChange={(event) => setForm({ ...form, applicationId: event.target.value })}
              >
                <option value="">Select</option>
                {(applicants.data ?? []).map((row) => (
                  <option key={row.applicationId} value={row.applicationId}>
                    {row.name} · {row.jobCode} · {row.stage}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <Label>Proposed CTC</Label>
              <Input className="mt-1" value={form.ctc} onChange={(event) => setForm({ ...form, ctc: event.target.value })} placeholder="1200000" />
            </div>
            <div>
              <Label>Joining date</Label>
              <Input className="mt-1" type="date" value={form.joinDate} onChange={(event) => setForm({ ...form, joinDate: event.target.value })} />
            </div>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.submitForApproval}
                onChange={(event) => setForm({ ...form, submitForApproval: event.target.checked })}
              />
              Submit for approval immediately
            </label>
          </div>
          <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button disabled={!form.applicationId || !form.ctc || create.isPending} onClick={() => create.mutate()}>
              {create.isPending ? 'Saving…' : form.submitForApproval ? 'Create & Submit' : 'Save draft'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </PageShell>
  );
}

function ApprovalStepper({ status, offerDate }: { status: string; offerDate: string }) {
  const steps = [
    { key: 'created', label: 'Offer Created', done: true },
    { key: 'hr', label: 'HR Approval', done: ['Approved', 'Released', 'Accepted', 'Declined'].includes(status) || status === 'Approval Pending' },
    { key: 'finance', label: 'Finance Approval', done: ['Approved', 'Released', 'Accepted', 'Declined'].includes(status) },
    { key: 'release', label: 'Release Offer', done: ['Released', 'Accepted', 'Declined'].includes(status) },
  ];
  const activeIndex = status === 'Draft' ? 0
    : status === 'Approval Pending' ? 1
      : status === 'Approved' ? 2
        : 3;
  return (
    <div className="rounded-xl border p-3">
      <div className="mb-2 text-sm font-medium">Approval workflow</div>
      <ol className="space-y-2 text-sm">
        {steps.map((step, index) => {
          const active = index === activeIndex;
          const complete = index < activeIndex || (step.done && index <= activeIndex && status !== 'Draft' && status !== 'Approval Pending' && index < 3) || (index === 0);
          return (
            <li key={step.key} className="flex items-center gap-2">
              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${complete || active ? 'bg-primary text-primary-foreground' : 'border text-muted-foreground'}`}>
                {complete && !active ? '✓' : index + 1}
              </span>
              <div>
                <div className={active ? 'font-medium' : ''}>{step.label}{active ? ' Pending' : ''}</div>
                {index === 0 && <div className="text-xs text-muted-foreground">{formatDate(offerDate)}</div>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  selectClassName,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<readonly [string, string]>;
  selectClassName?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="text-xs text-muted-foreground">{label}</span>
      <select
        className={`mt-1 block h-9 rounded-md border bg-background px-2.5 text-sm ${selectClassName ?? 'min-w-[120px]'}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

function parseBreakup(json: string | null | undefined, ctc: number) {
  try {
    const parsed = json ? JSON.parse(json) as Record<string, number> : null;
    if (parsed && typeof parsed === 'object') {
      const entries = Object.entries(parsed);
      if (entries.length) {
        const looksPercent = entries.every(([, value]) => value <= 100);
        return entries.map(([label, value]) => ({
          label: label.toUpperCase(),
          amount: looksPercent ? Math.round((ctc * value) / 100) : value,
        }));
      }
    }
  } catch {
    // fall through
  }
  return [
    { label: 'BASIC', amount: Math.round(ctc * 0.6) },
    { label: 'HRA', amount: Math.round(ctc * 0.2) },
    { label: 'SPECIAL', amount: Math.round(ctc * 0.2) },
  ];
}

function formatCtc(value: number) {
  return `₹ ${value.toLocaleString('en-IN')}`;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';
}
