import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Circle, CircleAlert, Eye, FileStack, Mail, Pencil, RefreshCw, RotateCcw, Upload, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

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
import { atsApi, type AtsApplicant, type AtsDocument } from '@/services/hrms/ats';
import { notify } from '@/services/notification/toast.service';

import { toneFor } from './AtsShell';

type TabKey = 'collection' | 'pending' | 'completed' | 'corrections';
type DrawerTab = 'Documents' | 'Verification' | 'Notes & Activity';

type CollectionRow = {
  key: string;
  applicationId: string;
  candidate: string;
  email: string;
  jobCode: string;
  title: string;
  documents: AtsDocument[];
  uploaded: number;
  required: number;
  completion: number;
  status: 'Pending' | 'Verified' | 'Correction';
};

export default function AtsDocumentsPage() {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab = ((params.get('tab') as TabKey) || 'collection') as TabKey;
  const [search, setSearch] = useState('');
  const [jobFilter, setJobFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selected, setSelected] = useState<string[]>([]);
  const [manageKey, setManageKey] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('Documents');
  const [remarks, setRemarks] = useState('');
  const [flaggingDocId, setFlaggingDocId] = useState<string | null>(null);
  const [correctionNote, setCorrectionNote] = useState('');
  const [notifyCandidateOnFlag, setNotifyCandidateOnFlag] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ applicationId: '', documentType: 'Identity Proof', name: '' });

  const docs = useQuery({ queryKey: ['ats', 'documents'], queryFn: atsApi.documents });
  const config = useQuery({ queryKey: ['ats', 'config', 'DocumentRequirement'], queryFn: () => atsApi.config('DocumentRequirement') });
  const applicants = useQuery({
    queryKey: ['ats', 'applicants', 'for-documents'],
    queryFn: async () => (await atsApi.applicants({ pageSize: 300 })).items,
  });

  const requirements = useMemo(
    () => (config.data ?? []).filter((row) => row.isActive).map((row) => row.name),
    [config.data],
  );

  const rows = useMemo(
    () => buildCollections(docs.data ?? [], applicants.data ?? [], requirements),
    [docs.data, applicants.data, requirements],
  );

  const manage = useMemo(
    () => (manageKey ? rows.find((row) => row.key === manageKey) ?? null : null),
    [rows, manageKey],
  );

  const correctionEmails = useQuery({
    queryKey: ['ats', 'documents', 'correction-emails', manage?.applicationId ?? ''],
    queryFn: () => atsApi.correctionEmails(manage?.applicationId ?? ''),
    enabled: !!manage?.applicationId,
  });
  const [viewingEmailId, setViewingEmailId] = useState<string | null>(null);

  const metrics = useMemo(() => ({
    total: rows.length,
    verified: rows.filter((row) => row.status === 'Verified').length,
    pending: rows.filter((row) => row.status === 'Pending').length,
    correction: rows.filter((row) => row.status === 'Correction').length,
  }), [rows]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (tab === 'pending' && row.status !== 'Pending') return false;
      if (tab === 'completed' && row.status !== 'Verified') return false;
      if (tab === 'corrections' && row.status !== 'Correction') return false;
      if (jobFilter !== 'All' && row.jobCode !== jobFilter) return false;
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (typeFilter !== 'All') {
        const hasType = row.documents.some((doc) => doc.documentType === typeFilter);
        const missingRequired = requirements.includes(typeFilter) && !hasType;
        if (!hasType && !missingRequired) return false;
      }
      if (!needle) return true;
      return (
        row.candidate.toLowerCase().includes(needle)
        || row.email.toLowerCase().includes(needle)
        || row.jobCode.toLowerCase().includes(needle)
        || row.title.toLowerCase().includes(needle)
      );
    });
  }, [rows, tab, search, jobFilter, statusFilter, typeFilter, requirements]);

  const jobCodes = useMemo(
    () => [...new Set(rows.map((row) => row.jobCode).filter(Boolean))].sort(),
    [rows],
  );

  const add = useMutation({
    mutationFn: () => atsApi.addDocument(form),
    onSuccess: async () => {
      notify.success('Document recorded');
      setAddOpen(false);
      setForm({ applicationId: '', documentType: requirements[0] ?? 'Identity Proof', name: '' });
      await client.invalidateQueries({ queryKey: ['ats', 'documents'] });
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const verify = useMutation({
    mutationFn: (input: { id: string; status: string; notes?: string; notifyCandidate?: boolean }) =>
      atsApi.verifyDocument(input.id, input.status, input.notes, input.notifyCandidate ?? false),
    onSuccess: async (result, variables) => {
      if (variables.status === 'Verified') {
        notify.success('Document verified');
      } else if (variables.notifyCandidate && result?.emailSent) {
        notify.success('Correction saved & candidate notified by email');
      } else if (variables.notifyCandidate) {
        notify.success('Correction saved (email could not be sent)');
      } else {
        notify.success('Correction requested for document');
      }
      setFlaggingDocId(null);
      setCorrectionNote('');
      await client.invalidateQueries({ queryKey: ['ats', 'documents'] });
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const bulkStatus = useMutation({
    mutationFn: async (input: { row: CollectionRow }) => {
      const targets = input.row.documents.filter((doc) => doc.status !== 'Verified');
      for (const doc of targets) {
        await atsApi.verifyDocument(doc.id, 'Verified', remarks || undefined);
      }
      for (const type of requirements) {
        if (input.row.documents.some((doc) => doc.documentType === type)) continue;
        const created = await atsApi.addDocument({
          applicationId: input.row.applicationId,
          documentType: type,
          name: `${type.replace(/\s+/g, '_')}.pdf`,
          notes: remarks || 'Recorded during verification',
        });
        await atsApi.verifyDocument(created.id, 'Verified', remarks || undefined);
      }
    },
    onSuccess: async () => {
      notify.success('Marked as verified');
      setRemarks('');
      await client.invalidateQueries({ queryKey: ['ats', 'documents'] });
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const requestCorrection = useMutation({
    mutationFn: (input: { row: CollectionRow; notes: string; notifyCandidate: boolean }) =>
      atsApi.requestCorrection({
        applicationId: input.row.applicationId,
        notes: input.notes,
        notifyCandidate: input.notifyCandidate,
      }),
    onSuccess: async (result, variables) => {
      if (result?.emailSent) notify.success(`Correction requested — candidate emailed (${result.flagged} item${result.flagged === 1 ? '' : 's'})`);
      else if (variables.notifyCandidate) notify.success('Correction requested — email could not be sent');
      else notify.success('Correction requested');
      setRemarks('');
      await client.invalidateQueries({ queryKey: ['ats', 'documents'] });
    },
    onError: (error: Error) => notify.error(error.message),
  });

  const uploadMissing = useMutation({
    mutationFn: async (input: { row: CollectionRow; documentType: string }) => {
      await atsApi.addDocument({
        applicationId: input.row.applicationId,
        documentType: input.documentType,
        name: `${input.documentType.replace(/\s+/g, '_')}.pdf`,
      });
    },
    onSuccess: async (_, variables) => {
      notify.success(`${variables.documentType} marked as received`);
      await client.invalidateQueries({ queryKey: ['ats', 'documents'] });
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
    setTypeFilter('All');
  };

  const openManage = (row: CollectionRow) => {
    setManageKey(row.key);
    setDrawerTab('Documents');
    setRemarks('');
    setFlaggingDocId(null);
    setCorrectionNote('');
    setNotifyCandidateOnFlag(!!row.email);
  };

  return (
    <PageShell
      title="Document Collection"
      description="Track candidate document checklists, verification and corrections."
      lead={<p className="text-xs text-muted-foreground">HRMS 2.0 / Recruitment / Document Collection</p>}
      actions={<Button onClick={() => setAddOpen(true)}>+ Add Document</Button>}
    >
      <div className="grid gap-3 md:grid-cols-4">
        <MetricCard label="Total Candidates" value={metrics.total} icon={<Users className="h-4 w-4" />} tone="info" />
        <MetricCard label="Verified" value={metrics.verified} icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
        <MetricCard label="Pending" value={metrics.pending} icon={<FileStack className="h-4 w-4" />} tone="warning" />
        <MetricCard label="Correction Required" value={metrics.correction} icon={<CircleAlert className="h-4 w-4" />} tone="danger" />
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as TabKey)}>
        <TabsList variant="soft" className="flex-wrap">
          <TabsTrigger value="collection">Document Collection</TabsTrigger>
          <TabsTrigger value="pending">Verification Pending ({metrics.pending})</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="corrections">Corrections ({metrics.correction})</TabsTrigger>
        </TabsList>
      </Tabs>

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
        <SelectField
          label="Job ID"
          selectClassName="w-[130px]"
          value={jobFilter}
          onChange={setJobFilter}
          options={[['All', 'All'], ...jobCodes.map((code) => [code, code] as const)]}
        />
        <SelectField
          label="Status"
          selectClassName="w-[125px]"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[['All', 'All'], ['Pending', 'Pending'], ['Verified', 'Verified'], ['Correction', 'Correction']]}
        />
        <SelectField
          label="Document Type"
          selectClassName="w-[155px]"
          value={typeFilter}
          onChange={setTypeFilter}
          options={[['All', 'All'], ...requirements.map((type) => [type, type] as const)]}
        />
        <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={resetFilters} title="Reset filters" aria-label="Reset filters">
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={() => docs.refetch()} title="Refresh" aria-label="Refresh">
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {docs.isLoading || applicants.isLoading ? <LoadingState label="Loading document collection…" /> : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="w-9 px-2.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={selected.length > 0 && selected.length === filtered.length}
                    onChange={(event) => setSelected(event.target.checked ? filtered.map((row) => row.key) : [])}
                  />
                </th>
                {['Candidate', 'Job ID', 'Role / Designation', 'Documents', 'Completion', 'Status'].map((head) => (
                  <th key={head} className="whitespace-nowrap px-2.5 py-2.5 font-medium">{head}</th>
                ))}
                <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.key} className="border-t align-middle hover:bg-muted/20">
                  <td className="w-9 px-2.5 py-2.5">
                    <input
                      type="checkbox"
                      checked={selected.includes(row.key)}
                      onChange={(event) => setSelected((prev) => event.target.checked ? [...prev, row.key] : prev.filter((id) => id !== row.key))}
                    />
                  </td>
                  <td className="max-w-[230px] px-2.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                        {initials(row.candidate)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium" title={row.candidate}>{row.candidate}</div>
                        <div className="truncate text-xs text-muted-foreground" title={row.email}>{row.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-xs text-primary">{row.jobCode || '—'}</td>
                  <td className="max-w-[180px] truncate px-2.5 py-2.5" title={row.title || undefined}>{row.title || '—'}</td>
                  <td className="min-w-[130px] px-2.5 py-2.5">
                    <div className="mb-1 text-xs tabular-nums text-muted-foreground">{row.uploaded}/{row.required}</div>
                    <ProgressBar value={row.completion} tone={row.status} />
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 font-medium tabular-nums">{row.completion}%</td>
                  <td className="whitespace-nowrap px-2.5 py-2.5"><StatusBadge label={row.status} tone={toneFor(row.status)} /></td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openManage(row)} title="View">
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openManage(row)} title="Manage">
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
                    No candidates match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Sheet open={!!manage} onOpenChange={(next) => !next && setManageKey(null)}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-[42%]">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>Manage Documents</SheetTitle>
          </SheetHeader>
          {manage && (
            <>
              <div className="border-b px-4 py-3">
                <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                    {initials(manage.candidate)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{manage.candidate}</div>
                    <div className="truncate text-xs text-muted-foreground">{manage.title || '—'} · {manage.jobCode || '—'}</div>
                  </div>
                  <StatusBadge label={manage.status} tone={toneFor(manage.status)} />
                </div>
              </div>
              <div className="border-b px-4 py-3">
                <Tabs value={drawerTab} onValueChange={(value) => setDrawerTab(value as DrawerTab)}>
                  <TabsList variant="soft" className="w-full justify-start">
                    <TabsTrigger value="Documents">Documents</TabsTrigger>
                    <TabsTrigger value="Verification">Verification</TabsTrigger>
                    <TabsTrigger value="Notes & Activity">Notes & Activity</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
                {drawerTab === 'Documents' && (
                  <>
                    <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
                      <div>
                        <div className="text-sm font-medium">Document Checklist ({manage.uploaded} of {manage.required} received)</div>
                        <div className="text-xs text-muted-foreground">
                          {manage.documents.filter((doc) => doc.status === 'Verified').length} verified · Check off each required document below.
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold tabular-nums">{manage.completion}%</div>
                        <ProgressBar value={manage.completion} tone={manage.status} className="mt-1 w-20" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      {requirements.map((type) => {
                        const doc = manage.documents.find((item) => item.documentType === type);
                        const isVerified = doc?.status === 'Verified';
                        const isCorrection = doc?.status === 'Correction';
                        const isFlagging = !!doc && flaggingDocId === doc.id;
                        return (
                          <div key={type} className="rounded-lg border p-3">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                <span className="mt-0.5 shrink-0">
                                  {isVerified ? (
                                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                  ) : isCorrection ? (
                                    <CircleAlert className="h-4 w-4 text-rose-500" />
                                  ) : (
                                    <Circle className="h-4 w-4 text-muted-foreground" />
                                  )}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className={`text-sm font-medium ${isVerified ? 'text-muted-foreground line-through' : ''}`}>{type}</span>
                                    <StatusBadge
                                      label={doc ? (isCorrection ? 'Needs Correction' : doc.status) : 'Not Uploaded'}
                                      tone={doc ? toneFor(doc.status) : 'warning'}
                                    />
                                  </div>
                                  {doc?.name ? (
                                    <div className="mt-1 truncate text-xs text-muted-foreground" title={doc.name}>{doc.name}</div>
                                  ) : (
                                    <div className="mt-1 text-xs text-muted-foreground">Waiting for document</div>
                                  )}
                                  {doc?.notes && !isFlagging && (
                                    <div className={`mt-1 text-xs ${isCorrection ? 'text-amber-400' : 'text-muted-foreground'}`}>{doc.notes}</div>
                                  )}
                                </div>
                              </div>
                              <div className="flex shrink-0 gap-1.5">
                                {doc ? (
                                  <>
                                    <Button
                                      size="sm"
                                      variant={isVerified ? 'secondary' : 'outline'}
                                      className="h-8"
                                      disabled={verify.isPending || isVerified}
                                      onClick={() => verify.mutate({ id: doc.id, status: 'Verified' })}
                                    >
                                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                                      {isVerified ? 'Verified' : 'Verify'}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant={isFlagging || isCorrection ? 'secondary' : 'outline'}
                                      className="h-8"
                                      disabled={verify.isPending}
                                      onClick={() => {
                                        if (isFlagging) {
                                          setFlaggingDocId(null);
                                          setCorrectionNote('');
                                        } else {
                                          setFlaggingDocId(doc.id);
                                          setCorrectionNote(isCorrection && doc.notes ? doc.notes : '');
                                          setNotifyCandidateOnFlag(!!manage.email);
                                        }
                                      }}
                                    >
                                      <CircleAlert className="mr-1 h-3.5 w-3.5" />
                                      Correction
                                    </Button>
                                  </>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8"
                                    disabled={uploadMissing.isPending || !manage.applicationId}
                                    onClick={() => uploadMissing.mutate({ row: manage, documentType: type })}
                                  >
                                    <Upload className="mr-1 h-3.5 w-3.5" />
                                    Mark Received
                                  </Button>
                                )}
                              </div>
                            </div>
                            {isFlagging && doc && (
                              <div className="mt-3 space-y-2.5 border-t pt-3">
                                <div>
                                  <Label className="block text-xs text-muted-foreground">What correction is needed? *</Label>
                                  <Textarea
                                    className="mt-1 min-h-[72px] text-xs"
                                    placeholder={`Describe what needs to be fixed in ${type}...`}
                                    value={correctionNote}
                                    onChange={(event) => setCorrectionNote(event.target.value)}
                                  />
                                </div>
                                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <input
                                    type="checkbox"
                                    checked={notifyCandidateOnFlag && !!manage.email}
                                    disabled={!manage.email}
                                    onChange={(event) => setNotifyCandidateOnFlag(event.target.checked)}
                                  />
                                  <Mail className="h-3.5 w-3.5 shrink-0" />
                                  <span>
                                    {manage.email
                                      ? `Email candidate (${manage.email}) about this correction`
                                      : 'Candidate email unavailable'}
                                  </span>
                                </label>
                                <div className="flex justify-end gap-1.5">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8"
                                    onClick={() => {
                                      setFlaggingDocId(null);
                                      setCorrectionNote('');
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    size="sm"
                                    className="h-8"
                                    disabled={verify.isPending || !correctionNote.trim()}
                                    onClick={() => verify.mutate({
                                      id: doc.id,
                                      status: 'Correction',
                                      notes: correctionNote.trim(),
                                      notifyCandidate: notifyCandidateOnFlag && !!manage.email,
                                    })}
                                  >
                                    {notifyCandidateOnFlag && manage.email ? 'Save & Email Candidate' : 'Save Correction'}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div>
                      <Label className="block text-xs text-muted-foreground">Correction needed (required to request correction)</Label>
                      <Textarea
                        className="mt-1"
                        placeholder="Describe what the candidate needs to fix or re-upload..."
                        value={remarks}
                        onChange={(event) => setRemarks(event.target.value)}
                      />
                    </div>
                  </>
                )}
                {drawerTab === 'Verification' && (
                  <div className="space-y-3 text-sm">
                    <p className="text-xs text-muted-foreground">
                      Use Mark as Verified when the full checklist is acceptable, or Request Correction to send the candidate back for updates.
                    </p>
                    <div className="rounded-lg border p-3">
                      <div className="text-sm font-medium">Checklist progress</div>
                      <div className="mt-1 text-xs text-muted-foreground tabular-nums">{manage.uploaded} of {manage.required} required documents on file · {manage.completion}%</div>
                      <ProgressBar value={manage.completion} tone={manage.status} className="mt-2" />
                    </div>
                    <div>
                      <Label className="block text-xs text-muted-foreground">Verification remarks</Label>
                      <Textarea className="mt-1" value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="Optional note for audit trail" />
                    </div>
                  </div>
                )}
                {drawerTab === 'Notes & Activity' && (
                  <div className="space-y-4 text-sm">
                    <div className="space-y-2">
                      <div className="text-sm font-medium">Correction emails sent to candidate</div>
                      {correctionEmails.isLoading && <div className="text-xs text-muted-foreground">Loading emails…</div>}
                      {!correctionEmails.isLoading && (correctionEmails.data ?? []).length === 0 && (
                        <div className="rounded-lg border p-3 text-xs text-muted-foreground">No correction emails sent yet.</div>
                      )}
                      {(correctionEmails.data ?? []).map((mail) => {
                        const isOpen = viewingEmailId === mail.id;
                        const statusLabel = mail.status === 'sent' ? 'Sent' : mail.status === 'failed' ? 'Failed' : 'Not sent (email off)';
                        const statusTone = mail.status === 'sent' ? 'success' : mail.status === 'failed' ? 'danger' : 'warning';
                        return (
                          <div key={mail.id} className="rounded-lg border p-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium" title={mail.subject}>{mail.subject}</div>
                                <div className="text-xs text-muted-foreground">
                                  To {mail.to} · {new Date(mail.sentAt).toLocaleString()} · {mail.items} item{mail.items === 1 ? '' : 's'}
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <StatusBadge label={statusLabel} tone={statusTone} />
                                <Button size="sm" variant="outline" className="h-7" onClick={() => setViewingEmailId(isOpen ? null : mail.id)}>
                                  {isOpen ? 'Hide' : 'View email'}
                                </Button>
                              </div>
                            </div>
                            {isOpen && (
                              <iframe
                                title={mail.subject}
                                srcDoc={mail.html}
                                sandbox=""
                                className="mt-3 h-[320px] w-full rounded border bg-white"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="space-y-2">
                    {manage.documents.length === 0 && (
                      <div className="rounded-lg border p-3 text-xs text-muted-foreground">No document activity yet.</div>
                    )}
                    {manage.documents.map((doc) => (
                      <div key={doc.id} className="rounded-lg border p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium">{doc.documentType}</span>
                          <StatusBadge label={doc.status} tone={toneFor(doc.status)} />
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">{doc.name || 'Unnamed file'}</div>
                        {doc.notes && <div className="mt-1 text-xs">{doc.notes}</div>}
                      </div>
                    ))}
                    </div>
                  </div>
                )}
              </div>
              <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
                <Button variant="outline" onClick={() => setManageKey(null)}>Cancel</Button>
                <Button
                  variant="outline"
                  disabled={requestCorrection.isPending || !remarks.trim() || !manage.applicationId}
                  title={remarks.trim() ? 'Send correction request to the candidate' : 'Enter the correction needed in the Remarks box first'}
                  onClick={() => requestCorrection.mutate({ row: manage, notes: remarks.trim(), notifyCandidate: !!manage.email })}
                >
                  <Mail className="mr-1 h-4 w-4" />
                  {manage.email ? 'Request Correction & Email' : 'Request Correction'}
                </Button>
                <Button
                  disabled={bulkStatus.isPending}
                  onClick={() => bulkStatus.mutate({ row: manage })}
                >
                  <CheckCircle2 className="mr-1 h-4 w-4" />
                  Mark as Verified
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-[42%]">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>Add Document</SheetTitle>
          </SheetHeader>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            <div>
              <Label className="block text-xs text-muted-foreground">Candidate / Application *</Label>
              <select
                className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={form.applicationId}
                onChange={(event) => setForm({ ...form, applicationId: event.target.value })}
              >
                <option value="">Select candidate</option>
                {(applicants.data ?? []).map((row) => (
                  <option key={row.applicationId} value={row.applicationId}>
                    {row.name} ({row.email}) · {row.jobCode}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="block text-xs text-muted-foreground">Document Type *</Label>
              <select
                className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={form.documentType}
                onChange={(event) => setForm({ ...form, documentType: event.target.value })}
              >
                {(requirements.length ? requirements : ['Identity Proof']).map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </div>
            <div>
              <Label className="block text-xs text-muted-foreground">File Name</Label>
              <Input
                className="mt-1 h-9"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Identity_Proof.pdf"
              />
            </div>
          </div>
          <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button disabled={!form.applicationId || add.isPending} onClick={() => add.mutate()}>
              {add.isPending ? 'Saving…' : 'Save'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </PageShell>
  );
}

function buildCollections(
  documents: AtsDocument[],
  applicants: AtsApplicant[],
  requirements: string[],
): CollectionRow[] {
  const requiredCount = Math.max(requirements.length, 1);
  const byApplication = new Map<string, CollectionRow>();

  const ensure = (applicationId: string, candidate: string, email: string, jobCode: string, title: string) => {
    const key = applicationId || `${candidate}|${jobCode}`;
    let row = byApplication.get(key);
    if (!row) {
      row = {
        key,
        applicationId,
        candidate,
        email,
        jobCode,
        title,
        documents: [],
        uploaded: 0,
        required: requiredCount,
        completion: 0,
        status: 'Pending',
      };
      byApplication.set(key, row);
    }
    return row;
  };

  for (const applicant of applicants) {
    if (!['Documents', 'Offer', 'Hired'].includes(applicant.stage)) continue;
    ensure(
      applicant.applicationId,
      applicant.name,
      applicant.email,
      applicant.jobCode ?? '',
      applicant.title ?? '',
    );
  }

  for (const doc of documents) {
    const applicant = applicants.find((row) =>
      (doc.applicationId && row.applicationId === doc.applicationId)
      || (row.email && doc.email && row.email === doc.email)
      || (row.name === doc.candidate && row.jobCode === doc.jobCode),
    );
    const row = ensure(
      doc.applicationId ?? applicant?.applicationId ?? '',
      doc.candidate || applicant?.name || 'Candidate',
      doc.email ?? applicant?.email ?? '',
      doc.jobCode ?? applicant?.jobCode ?? '',
      doc.title ?? applicant?.title ?? '',
    );
    row.documents.push(doc);
  }

  return [...byApplication.values()]
    .map((row) => {
      const uploadedTypes = new Set(row.documents.map((doc) => doc.documentType));
      const uploaded = requirements.length
        ? requirements.filter((type) => uploadedTypes.has(type)).length
        : row.documents.length;
      const completion = Math.round((uploaded / requiredCount) * 100);
      const statuses = row.documents.map((doc) => doc.status);
      let status: CollectionRow['status'] = 'Pending';
      if (statuses.some((value) => value === 'Correction' || value === 'Rejected')) status = 'Correction';
      else if (requirements.length > 0 && requirements.every((type) =>
        row.documents.some((doc) => doc.documentType === type && doc.status === 'Verified'))) {
        status = 'Verified';
      } else if (row.documents.length > 0 && row.documents.every((doc) => doc.status === 'Verified') && uploaded >= requiredCount) {
        status = 'Verified';
      }
      return { ...row, uploaded, required: requiredCount, completion, status };
    })
    .sort((a, b) => a.candidate.localeCompare(b.candidate));
}

function ProgressBar({
  value,
  tone,
  className,
}: {
  value: number;
  tone: string;
  className?: string;
}) {
  const color = tone === 'Verified'
    ? 'bg-emerald-500'
    : tone === 'Correction'
      ? 'bg-rose-500'
      : value >= 70
        ? 'bg-sky-500'
        : 'bg-amber-500';
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-muted ${className ?? ''}`}>
      <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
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

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';
}
