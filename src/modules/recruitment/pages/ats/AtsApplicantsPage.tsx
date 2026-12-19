import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Eye, Pencil, RefreshCw, RotateCcw, Trash2, Upload, UserPlus, Users } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';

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
import {
  atsApi,
  type AtsApplicant,
} from '@/services/hrms/ats';
import { notify } from '@/services/notification/toast.service';

import { ATS_BASE, toneFor } from './AtsShell';

type TabKey = 'applicants' | 'referrals';
type DrawerTab = 'Basic Details' | 'Experience & Skills' | 'Documents';
type DrawerMode = 'create' | 'edit' | 'view';

const TABS: { key: TabKey; label: string; icon: ReactNode }[] = [
  { key: 'applicants', label: 'Applicants', icon: <Users className="h-3.5 w-3.5" /> },
  { key: 'referrals', label: 'Employee Referrals', icon: <UserPlus className="h-3.5 w-3.5" /> },
];

const emptyForm = {
  firstName: '',
  lastName: '',
  gender: '',
  countryCode: '+91',
  phone: '',
  email: '',
  experienceYears: '',
  experienceMonths: '0',
  relevantExperienceYears: '',
  source: 'Recruiter Upload',
  referringEmployeeCode: '',
  jobId: '',
  location: '',
  remarks: '',
  currentDesignation: '',
  currentCompany: '',
  currentCtc: '',
  expectedCtc: '',
  noticePeriodDays: '',
  highestQualification: '',
  specialization: '',
  university: '',
  graduationYear: '',
  skills: '',
  secondarySkills: '',
  technicalSkills: '',
  certifications: '',
  previousEmployment: '',
};

export default function AtsApplicantsPage() {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab: TabKey = params.get('tab') === 'referrals' ? 'referrals' : 'applicants';
  const [search, setSearch] = useState('');
  const [source, setSource] = useState(() => params.get('source') || 'All');
  const [stage, setStage] = useState(() => params.get('stage') || 'All');
  const [jobFilter, setJobFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>('create');
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('Basic Details');
  const [form, setForm] = useState(emptyForm);
  const [referrerName, setReferrerName] = useState<string | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [viewApplicationId, setViewApplicationId] = useState<string | null>(null);
  const [referralSearch, setReferralSearch] = useState('');
  const [referralStage, setReferralStage] = useState('All');
  const [referralEmployee, setReferralEmployee] = useState('');

  const lookups = useQuery({ queryKey: ['ats', 'lookups'], queryFn: atsApi.lookups });
  const summary = useQuery({ queryKey: ['ats', 'applicants', 'summary'], queryFn: atsApi.applicantSummary });
  const jobs = useQuery({ queryKey: ['ats', 'jobs', 'active'], queryFn: () => atsApi.jobs({ tab: 'active' }) });
  const eligibleJobs = useMemo(
    () => (jobs.data ?? []).filter((job) => !['Draft', 'Pending Approval', 'Rejected', 'Returned', 'Closed'].includes(job.status)),
    [jobs.data],
  );

  const applicants = useQuery({
    queryKey: ['ats', 'applicants', 'list', search, source, stage, jobFilter, page],
    queryFn: () =>
      atsApi.applicants({
        search: search || undefined,
        source: source === 'All' ? undefined : source,
        stage: stage === 'All' ? undefined : stage,
        jobId: jobFilter === 'All' ? undefined : jobFilter,
        page,
        pageSize: 25,
        sort: 'applied',
        desc: true,
      }),
    enabled: tab === 'applicants',
  });

  const referralSummary = useQuery({
    queryKey: ['ats', 'referrals', 'summary'],
    queryFn: atsApi.referralSummary,
    enabled: tab === 'referrals',
  });
  const referrals = useQuery({
    queryKey: ['ats', 'referrals', referralSearch, referralStage, referralEmployee, jobFilter],
    queryFn: () =>
      atsApi.referrals({
        search: referralSearch || undefined,
        stage: referralStage === 'All' ? undefined : referralStage,
        jobId: jobFilter === 'All' ? undefined : jobFilter,
        employeeCode: referralEmployee || undefined,
      }),
    enabled: tab === 'referrals',
  });
  const viewProfile = useQuery({
    queryKey: ['ats', 'profile', viewApplicationId],
    queryFn: () => atsApi.profile(viewApplicationId!),
    enabled: open && drawerMode === 'view' && !!viewApplicationId,
  });

  const invalidate = async () => {
    await client.invalidateQueries({ queryKey: ['ats'] });
  };

  const readOnly = drawerMode === 'view';

  const save = useMutation({
    mutationFn: async () => {
      const body = toBody(form);
      const row = editId ? await atsApi.updateApplicant(editId, body) : await atsApi.createApplicant(body);
      if (resumeFile) await atsApi.uploadResume(row.candidateId, resumeFile);
      return row;
    },
    onSuccess: async () => {
      notify.success(editId ? 'Candidate updated' : 'Candidate saved');
      setOpen(false);
      setForm(emptyForm);
      setResumeFile(null);
      setEditId(null);
      setViewApplicationId(null);
      setDrawerMode('create');
      setReferrerName(null);
      await invalidate();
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
    setSource('All');
    setStage('All');
    setJobFilter('All');
    setPage(1);
  };

  const openCreate = () => {
    setDrawerMode('create');
    setEditId(null);
    setViewApplicationId(null);
    setForm(emptyForm);
    setResumeFile(null);
    setDrawerTab('Basic Details');
    setReferrerName(null);
    setOpen(true);
  };

  const fillFormFromRow = (row: AtsApplicant) => {
    const [firstName, ...rest] = row.name.split(' ');
    setForm({
      ...emptyForm,
      firstName: firstName || '',
      lastName: rest.join(' '),
      email: row.email,
      phone: row.phone ?? '',
      source: row.source ?? 'Recruiter Upload',
      referringEmployeeCode: row.referringEmployeeCode ?? '',
      jobId: eligibleJobs.find((job) => job.jobCode === row.jobCode)?.id ?? '',
      location: row.location ?? '',
      experienceYears: row.experienceYears != null ? String(row.experienceYears) : '',
      gender: row.gender ?? '',
      currentCompany: row.currentCompany ?? '',
      currentDesignation: row.currentDesignation ?? '',
    });
    setReferrerName(row.referringEmployeeName ?? null);
  };

  const openView = (row: AtsApplicant) => {
    setDrawerMode('view');
    setEditId(null);
    setViewApplicationId(row.applicationId);
    fillFormFromRow(row);
    setResumeFile(null);
    setDrawerTab('Basic Details');
    setOpen(true);
  };

  const openEdit = (row: AtsApplicant) => {
    setDrawerMode('edit');
    setEditId(row.applicationId);
    setViewApplicationId(row.applicationId);
    fillFormFromRow(row);
    setResumeFile(null);
    setDrawerTab('Basic Details');
    setOpen(true);
  };

  const resolveReferrer = async (code: string) => {
    setForm((prev) => ({ ...prev, referringEmployeeCode: code }));
    if (!code.trim()) { setReferrerName(null); return; }
    try {
      const result = await atsApi.resolveEmployee(code.trim());
      setReferrerName(result?.name ?? null);
      if (!result) notify.error('Employee ID not found');
    } catch (error) {
      setReferrerName(null);
      notify.error(error instanceof Error ? error.message : 'Unable to resolve employee');
    }
  };

  const rows = applicants.data?.items ?? [];
  const total = applicants.data?.total ?? 0;
  const pageSize = applicants.data?.pageSize ?? 25;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const selectedJob = eligibleJobs.find((job) => job.id === form.jobId);

  return (
    <PageShell
      title="Applicant Manager"
      description="Manage candidates from all sources, assign to job IDs and track their hiring progress."
      lead={<p className="text-xs text-muted-foreground">HRMS 2.0 / Recruitment / Applicant Manager</p>}
    >
      <div className="grid gap-3 md:grid-cols-4">
        <MetricCard label="Total Applicants" value={summary.data?.totalApplicants ?? 0} icon={<Users className="h-4 w-4" />} tone="info" />
        <MetricCard label="Referral" value={summary.data?.referral ?? 0} icon={<Briefcase className="h-4 w-4" />} tone="success" />
        <MetricCard label="Career Page" value={summary.data?.careerPage ?? 0} icon={<UserPlus className="h-4 w-4" />} />
        <MetricCard label="Recruiter Upload" value={summary.data?.recruiterUpload ?? 0} icon={<Upload className="h-4 w-4" />} tone="warning" />
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as TabKey)}>
        <TabsList variant="soft" className="flex-wrap">
          {TABS.map((item) => (
            <TabsTrigger key={item.key} value={item.key} className="gap-1.5">
              {item.icon}
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {tab === 'applicants' && (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[220px] flex-1">
              <Label className="text-xs">Search</Label>
              <Input placeholder="Search by name, email, mobile or Job ID..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
            </div>
            <SelectField label="Job ID" selectClassName="w-[150px]" value={jobFilter} onChange={(value) => { setJobFilter(value); setPage(1); }} options={[['All', 'All'], ...eligibleJobs.map((job) => [job.id, `${job.jobCode} · ${job.title}`] as const)]} />
            <SelectField label="Source" value={source} onChange={(value) => { setSource(value); setPage(1); }} options={[['All', 'All'], ...(lookups.data?.sources ?? []).map((item) => [item, item] as const)]} />
            <SelectField label="Status" value={stage} onChange={(value) => { setStage(value); setPage(1); }} options={[['All', 'All'], ...(lookups.data?.stages ?? []).map((item) => [item, item] as const)]} />
            <Button type="button" size="icon" variant="outline" title="Reset filters" aria-label="Reset filters" onClick={resetFilters}>
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button type="button" size="icon" variant="outline" title="Refresh" aria-label="Refresh" onClick={() => applicants.refetch()}>
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={openCreate}>+ Add Candidate</Button>
          </div>

          {applicants.isLoading ? <LoadingState label="Loading applicants…" /> : (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="w-9 px-2.5 py-2.5">
                      <input type="checkbox" checked={selected.length > 0 && selected.length === rows.length} onChange={(event) => setSelected(event.target.checked ? rows.map((row) => row.applicationId) : [])} />
                    </th>
                    <th className="whitespace-nowrap px-2.5 py-2.5 font-medium">Candidate</th>
                    <th className="whitespace-nowrap px-2.5 py-2.5 font-medium">Job ID</th>
                    <th className="whitespace-nowrap px-2.5 py-2.5 font-medium">Role</th>
                    <th className="whitespace-nowrap px-2.5 py-2.5 font-medium">Exp.</th>
                    <th className="whitespace-nowrap px-2.5 py-2.5 font-medium">Source</th>
                    <th className="whitespace-nowrap px-2.5 py-2.5 font-medium">Stage</th>
                    <th className="whitespace-nowrap px-2.5 py-2.5 font-medium">Applied On</th>
                    <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.applicationId} className="border-t align-middle hover:bg-muted/20">
                      <td className="w-9 px-2.5 py-2.5">
                        <input type="checkbox" checked={selected.includes(row.applicationId)} onChange={(event) => setSelected((prev) => event.target.checked ? [...prev, row.applicationId] : prev.filter((id) => id !== row.applicationId))} />
                      </td>
                      <td className="max-w-[210px] px-2.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">{initials(row.name)}</span>
                          <div className="min-w-0">
                            <button type="button" className="block max-w-full truncate font-medium text-primary hover:underline" title={row.name} onClick={() => openView(row)}>{row.name}</button>
                            <button type="button" className="block max-w-full truncate text-left text-xs text-muted-foreground hover:text-primary hover:underline" title={row.email} onClick={() => openView(row)}>{row.email}</button>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-xs"><Link className="text-primary hover:underline" to={`${ATS_BASE}/jobs`}>{row.jobCode}</Link></td>
                      <td className="max-w-[150px] truncate px-2.5 py-2.5" title={row.title ?? undefined}>{row.title ?? '—'}</td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 tabular-nums">{formatExperience(row.experienceYears)}</td>
                      <td className="whitespace-nowrap px-2.5 py-2.5"><StatusBadge label={row.source ?? '—'} tone={sourceTone(row.source)} /></td>
                      <td className="whitespace-nowrap px-2.5 py-2.5"><StatusBadge label={row.stage} tone={toneFor(row.stage)} /></td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 tabular-nums">
                        <button type="button" className="hover:text-primary hover:underline" onClick={() => openView(row)}>
                          {new Date(row.appliedOn).toLocaleDateString()}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button size="icon" variant="ghost" className="h-7 w-7" title="View candidate" onClick={() => openView(row)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" title="Edit candidate" onClick={() => openEdit(row)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr><td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">No applicants match the current filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Showing {total === 0 ? 0 : (page - 1) * pageSize + 1} – {Math.min(page * pageSize, total)} of {total} applicants</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
              <span className="px-2 py-1">Page {page} / {pageCount}</span>
              <Button variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</Button>
            </div>
          </div>
        </>
      )}

      {tab === 'referrals' && (
        <>
          <div className="grid gap-3 md:grid-cols-5">
            <MetricCard label="Total Referrals" value={referralSummary.data?.total ?? 0} />
            <MetricCard label="Pending Review" value={referralSummary.data?.pendingReview ?? 0} tone="warning" />
            <MetricCard label="Shortlisted" value={referralSummary.data?.shortlisted ?? 0} tone="info" />
            <MetricCard label="Rejected" value={referralSummary.data?.rejected ?? 0} tone="danger" />
            <MetricCard label="Hired" value={referralSummary.data?.hired ?? 0} tone="success" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Input className="max-w-sm" placeholder="Search referrals" value={referralSearch} onChange={(event) => setReferralSearch(event.target.value)} />
            <Input className="max-w-xs" placeholder="Referring employee ID" value={referralEmployee} onChange={(event) => setReferralEmployee(event.target.value)} />
            <SelectField label="Stage" value={referralStage} onChange={setReferralStage} options={[['All', 'All'], ...(lookups.data?.stages ?? []).map((item) => [item, item] as const)]} />
          </div>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>{['Candidate', 'Mobile', 'Email', 'Referring Employee', 'Job ID', 'Designation', 'Referral Date', 'Stage', 'Actions'].map((head) => <th key={head} className="whitespace-nowrap px-3 py-2">{head}</th>)}</tr>
              </thead>
              <tbody>
                {(referrals.data ?? []).map((row) => (
                  <tr key={row.applicationId} className="border-t">
                    <td className="px-3 py-2 font-medium">{row.name}</td>
                    <td className="px-3 py-2">{row.phone ?? '—'}</td>
                    <td className="px-3 py-2">{row.email}</td>
                    <td className="px-3 py-2">{row.referringEmployeeCode ?? '—'}<div className="text-muted-foreground">{row.referringEmployeeName}</div></td>
                    <td className="whitespace-nowrap px-3 py-2">{row.jobCode}</td>
                    <td className="px-3 py-2">{row.title}</td>
                    <td className="px-3 py-2">{new Date(row.appliedOn).toLocaleDateString()}</td>
                    <td className="px-3 py-2"><StatusBadge label={row.stage} tone={toneFor(row.stage)} /></td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8" title="View candidate" onClick={() => openView(row)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" title="Edit candidate" onClick={() => openEdit(row)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {(referrals.data ?? []).length === 0 && (
                  <tr><td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">No employee referrals found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-[42%]">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>
              {drawerMode === 'view' ? 'Candidate Details' : drawerMode === 'edit' ? 'Edit Candidate' : 'Add Candidate'}
            </SheetTitle>
          </SheetHeader>
          <div className="border-b px-4 py-3">
            <Tabs value={drawerTab} onValueChange={(value) => setDrawerTab(value as DrawerTab)}>
              <TabsList variant="soft" className="w-full justify-start">
                <TabsTrigger value="Basic Details">Basic Details</TabsTrigger>
                <TabsTrigger value="Experience & Skills">Experience & Skills</TabsTrigger>
                <TabsTrigger value="Documents">Documents</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {drawerMode === 'view' && viewProfile.isLoading && <LoadingState label="Loading candidate…" />}
            {drawerTab === 'Basic Details' && (
              <>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Personal Information</p>
                <div className="grid grid-cols-2 gap-3">
                  <Labeled
                    label="Full Name *"
                    value={`${form.firstName}${form.lastName ? ` ${form.lastName}` : ''}`}
                    readOnly={readOnly}
                    onChange={(value) => {
                      const [firstName, ...rest] = value.trim().split(/\s+/);
                      setForm({ ...form, firstName: firstName || '', lastName: rest.join(' ') });
                    }}
                  />
                  <LabeledSelect
                    label="Gender"
                    value={form.gender || viewProfile.data?.gender || ''}
                    disabled={readOnly}
                    onChange={(gender) => setForm({ ...form, gender })}
                    options={[
                      ['', 'Select'],
                      ['Male', 'Male'],
                      ['Female', 'Female'],
                      ['Other', 'Other'],
                      ['Prefer not to say', 'Prefer not to say'],
                    ]}
                  />
                </div>
                <div className="grid grid-cols-[100px_1fr] gap-3">
                  <Labeled label="Code" value={form.countryCode} readOnly={readOnly} onChange={(countryCode) => setForm({ ...form, countryCode })} />
                  <Labeled label="Mobile Number *" value={form.phone || viewProfile.data?.phone || ''} readOnly={readOnly} onChange={(phone) => setForm({ ...form, phone })} />
                </div>
                <Labeled label="Email Address *" value={form.email || viewProfile.data?.email || ''} readOnly={readOnly} onChange={(email) => setForm({ ...form, email })} />
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Professional Information</p>
                <div className="grid grid-cols-2 gap-3">
                  <Labeled label="Experience Years *" value={form.experienceYears || (viewProfile.data?.experienceYears != null ? String(viewProfile.data.experienceYears) : '')} readOnly={readOnly} onChange={(experienceYears) => setForm({ ...form, experienceYears })} />
                  <Labeled label="Months" value={form.experienceMonths} readOnly={readOnly} onChange={(experienceMonths) => setForm({ ...form, experienceMonths })} />
                </div>
                <LabeledSelect
                  label="Source *"
                  value={form.source || viewProfile.data?.source || ''}
                  disabled={readOnly}
                  onChange={(source) => setForm({ ...form, source })}
                  options={(lookups.data?.sources ?? ['Recruiter Upload', 'Employee Referral', 'Career Page']).map((item) => [item, item] as const)}
                />
                {(form.source === 'Employee Referral' || form.source === 'Referral' || viewProfile.data?.source === 'Employee Referral') && (
                  <div>
                    <Labeled label="Referring Employee ID *" value={form.referringEmployeeCode || viewProfile.data?.referringEmployeeCode || ''} readOnly={readOnly} onChange={(value) => void resolveReferrer(value)} />
                    {(referrerName || viewProfile.data?.referringEmployeeName) && (
                      <p className="mt-1 text-xs text-emerald-500">Matched: {referrerName || viewProfile.data?.referringEmployeeName}</p>
                    )}
                  </div>
                )}
                <LabeledSelect
                  label="Job ID *"
                  value={form.jobId}
                  disabled={readOnly}
                  onChange={(jobId) => setForm({ ...form, jobId })}
                  options={[
                    ['', viewProfile.data?.jobCode ? `${viewProfile.data.jobCode} · ${viewProfile.data.title}` : 'Select'],
                    ...eligibleJobs.map((job) => [job.id, `${job.jobCode} · ${job.title}`] as const),
                  ]}
                />
                {(selectedJob || viewProfile.data) && (
                  <p className="text-xs text-muted-foreground">
                    Designation: {selectedJob?.designation ?? selectedJob?.title ?? viewProfile.data?.title ?? '—'}
                  </p>
                )}
                {drawerMode === 'view' && viewProfile.data && (
                  <div className="grid grid-cols-2 gap-3 rounded-lg border p-3 text-sm">
                    <div><span className="text-muted-foreground">Stage</span><div><StatusBadge label={viewProfile.data.stage} tone={toneFor(viewProfile.data.stage)} /></div></div>
                    <div><span className="text-muted-foreground">Applied On</span><div>{new Date(viewProfile.data.timeline[0]?.at ?? Date.now()).toLocaleDateString()}</div></div>
                  </div>
                )}
                <Labeled label="Current Location" value={form.location || viewProfile.data?.location || ''} readOnly={readOnly} onChange={(location) => setForm({ ...form, location })} />
                <div>
                  <Label>Remarks</Label>
                  <Textarea className="mt-1" value={form.remarks || viewProfile.data?.remarks || ''} readOnly={readOnly} onChange={(event) => setForm({ ...form, remarks: event.target.value })} />
                </div>
              </>
            )}
            {drawerTab === 'Experience & Skills' && (
              <div className="grid gap-3 md:grid-cols-2">
                <Labeled label="Current Designation" value={form.currentDesignation || viewProfile.data?.currentDesignation || ''} readOnly={readOnly} onChange={(currentDesignation) => setForm({ ...form, currentDesignation })} />
                <Labeled label="Current Company" value={form.currentCompany || viewProfile.data?.currentCompany || ''} readOnly={readOnly} onChange={(currentCompany) => setForm({ ...form, currentCompany })} />
                <Labeled label="Relevant Experience" value={form.relevantExperienceYears || (viewProfile.data?.relevantExperienceYears != null ? String(viewProfile.data.relevantExperienceYears) : '')} readOnly={readOnly} onChange={(relevantExperienceYears) => setForm({ ...form, relevantExperienceYears })} />
                <Labeled label="Notice Period (days)" value={form.noticePeriodDays || (viewProfile.data?.noticePeriodDays != null ? String(viewProfile.data.noticePeriodDays) : '')} readOnly={readOnly} onChange={(noticePeriodDays) => setForm({ ...form, noticePeriodDays })} />
                <Labeled label="Current CTC" value={form.currentCtc || (viewProfile.data?.currentCtc != null ? String(viewProfile.data.currentCtc) : '')} readOnly={readOnly} onChange={(currentCtc) => setForm({ ...form, currentCtc })} />
                <Labeled label="Expected CTC" value={form.expectedCtc || (viewProfile.data?.expectedCtc != null ? String(viewProfile.data.expectedCtc) : '')} readOnly={readOnly} onChange={(expectedCtc) => setForm({ ...form, expectedCtc })} />
                <Labeled label="Highest Qualification" value={form.highestQualification || viewProfile.data?.highestQualification || ''} readOnly={readOnly} onChange={(highestQualification) => setForm({ ...form, highestQualification })} />
                <Labeled label="Specialization" value={form.specialization || viewProfile.data?.specialization || ''} readOnly={readOnly} onChange={(specialization) => setForm({ ...form, specialization })} />
                <Labeled label="University / Institution" value={form.university || viewProfile.data?.university || ''} readOnly={readOnly} onChange={(university) => setForm({ ...form, university })} />
                <Labeled label="Graduation Year" value={form.graduationYear || (viewProfile.data?.graduationYear != null ? String(viewProfile.data.graduationYear) : '')} readOnly={readOnly} onChange={(graduationYear) => setForm({ ...form, graduationYear })} />
                <Labeled label="Primary Skills" value={form.skills || viewProfile.data?.skills || ''} readOnly={readOnly} onChange={(skills) => setForm({ ...form, skills })} />
                <Labeled label="Secondary Skills" value={form.secondarySkills || viewProfile.data?.secondarySkills || ''} readOnly={readOnly} onChange={(secondarySkills) => setForm({ ...form, secondarySkills })} />
                <Labeled label="Technical Skills" value={form.technicalSkills || viewProfile.data?.technicalSkills || ''} readOnly={readOnly} onChange={(technicalSkills) => setForm({ ...form, technicalSkills })} />
                <Labeled label="Certifications" value={form.certifications || viewProfile.data?.certifications || ''} readOnly={readOnly} onChange={(certifications) => setForm({ ...form, certifications })} />
                <div className="md:col-span-2">
                  <Label>Previous Employment Details</Label>
                  <Textarea className="mt-1" value={form.previousEmployment || viewProfile.data?.previousEmployment || ''} readOnly={readOnly} onChange={(event) => setForm({ ...form, previousEmployment: event.target.value })} />
                </div>
              </div>
            )}
            {drawerTab === 'Documents' && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {readOnly
                    ? (viewProfile.data?.hasResume ? 'Resume is on file for this candidate.' : 'No resume uploaded yet.')
                    : 'Resume is optional at registration. A valid resume is required before screening feedback or progression past screening.'}
                </p>
                {readOnly ? (
                  <ul className="space-y-2 text-sm">
                    {(viewProfile.data?.documents ?? []).map((doc) => (
                      <li key={doc.id} className="rounded-md border px-3 py-2">{doc.documentType} · {doc.name || '—'} · {doc.status}</li>
                    ))}
                    {(viewProfile.data?.documents ?? []).length === 0 && (
                      <li className="text-muted-foreground">No documents uploaded.</li>
                    )}
                  </ul>
                ) : (
                  <>
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-sm transition-colors hover:border-primary/60">
                      <Upload className="h-6 w-6 text-muted-foreground" />
                      <span>{resumeFile ? 'Click to replace resume file' : 'Drag and drop resume here or Browse'}</span>
                      <span className="text-xs text-muted-foreground">PDF, DOC, DOCX · Max 10 MB</span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,application/pdf"
                        className="hidden"
                        onChange={(event) => {
                          const file = event.target.files?.[0] ?? null;
                          if (file && file.size > 10 * 1024 * 1024) {
                            notify.error('Resume must be 10 MB or smaller');
                            return;
                          }
                          setResumeFile(file);
                          event.target.value = '';
                        }}
                      />
                    </label>
                    {resumeFile && (
                      <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 px-3.5 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-[11px] font-bold uppercase text-primary">
                            {resumeFile.name.split('.').pop()?.slice(0, 4) || 'FILE'}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground" title={resumeFile.name}>
                              {resumeFile.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {resumeFile.size >= 1024 * 1024
                                ? `${(resumeFile.size / (1024 * 1024)).toFixed(2)} MB`
                                : `${Math.max(1, Math.round(resumeFile.size / 1024))} KB`}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            title="Preview file"
                            aria-label="Preview file"
                            onClick={() => {
                              const url = URL.createObjectURL(resumeFile);
                              window.open(url, '_blank', 'noopener,noreferrer');
                              setTimeout(() => URL.revokeObjectURL(url), 60_000);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            title="Remove file"
                            aria-label="Remove file"
                            onClick={() => setResumeFile(null)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
          <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
            {drawerMode === 'view' ? (
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
                <Button variant="outline" asChild>
                  <Link to={`${ATS_BASE}/applicants/${viewApplicationId}`}>Open Profile</Link>
                </Button>
                <Button onClick={() => {
                  const row = rows.find((item) => item.applicationId === viewApplicationId)
                    ?? (referrals.data ?? []).find((item) => item.applicationId === viewApplicationId);
                  if (row) openEdit(row);
                }}>Edit Candidate</Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save Candidate'}</Button>
              </>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </PageShell>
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
      <select className={`mt-1 block min-w-[130px] rounded-md border bg-background px-3 py-2 ${selectClassName ?? ''}`} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

function Labeled({
  label,
  value,
  onChange,
  readOnly = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
}) {
  return (
    <div>
      <Label className="block text-xs font-medium">{label}</Label>
      <Input className="mt-1.5 h-9" value={value} readOnly={readOnly} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function LabeledSelect({
  label,
  value,
  onChange,
  options,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly (readonly [string, string])[];
  disabled?: boolean;
}) {
  return (
    <div>
      <Label className="block text-xs font-medium">{label}</Label>
      <select
        className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map(([val, text]) => (
          <option key={val} value={val}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

function toBody(form: typeof emptyForm) {
  return {
    firstName: form.firstName,
    lastName: form.lastName || '-',
    email: form.email,
    phone: form.phone,
    countryCode: form.countryCode,
    gender: form.gender || null,
    location: form.location || null,
    experienceYears: form.experienceYears ? Number(form.experienceYears) : null,
    experienceMonths: form.experienceMonths ? Number(form.experienceMonths) : null,
    relevantExperienceYears: form.relevantExperienceYears ? Number(form.relevantExperienceYears) : null,
    source: form.source,
    referringEmployeeCode: form.referringEmployeeCode || null,
    remarks: form.remarks || null,
    jobId: form.jobId || null,
    skills: form.skills || null,
    secondarySkills: form.secondarySkills || null,
    technicalSkills: form.technicalSkills || null,
    certifications: form.certifications || null,
    currentDesignation: form.currentDesignation || null,
    currentCompany: form.currentCompany || null,
    currentCtc: form.currentCtc ? Number(form.currentCtc) : null,
    expectedCtc: form.expectedCtc ? Number(form.expectedCtc) : null,
    noticePeriodDays: form.noticePeriodDays ? Number(form.noticePeriodDays) : null,
    highestQualification: form.highestQualification || null,
    specialization: form.specialization || null,
    university: form.university || null,
    graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
    previousEmployment: form.previousEmployment || null,
  };
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';
}

function formatExperience(years?: number | null) {
  if (years == null) return '—';
  return `${years} yrs`;
}

function sourceTone(source?: string | null): 'success' | 'info' | 'warning' | 'neutral' {
  if (source === 'Employee Referral' || source === 'Referral') return 'success';
  if (source === 'Career Page') return 'info';
  if (source === 'Recruiter Upload') return 'warning';
  return 'neutral';
}
