import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, CheckCircle2, CircleDot, ClipboardList, Users, Archive } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  atsApi,
  type AtsJob,
  type AtsJobDetail,
  type AtsLookups,
} from '@/services/hrms/ats';
import { notify } from '@/services/notification/toast.service';

import { AtsJobPostingsPanel } from './AtsJobPostingsPanel';
import { ATS_BASE, toneFor } from './AtsShell';

type TabKey = 'active' | 'approval' | 'posted' | 'archived';
type DetailTab = 'Overview' | 'Applicants' | 'Interviews' | 'Documents' | 'Offers' | 'Activity';

const emptyForm = {
  title: '',
  hiringType: 'New',
  openings: 1,
  departmentId: '',
  designationId: '',
  branchId: '',
  hiringManagerId: '',
  reportingManagerId: '',
  recruiterId: '',
  replacingEmployeeId: '',
  replacementReason: '',
  lastWorkingDate: '',
  employmentType: 'FullTime',
  workMode: 'Hybrid',
  priority: 'Normal',
  minExperienceYears: '',
  maxExperienceYears: '',
  targetClosureDate: '',
  skills: '',
  description: '',
};

const PIPELINE = ['Requisition Created', 'Approved', 'Hiring In Progress', 'Offer', 'Closed'] as const;
const TABS: { key: TabKey; label: string }[] = [
  { key: 'active', label: 'Job Requisitions' },
  { key: 'approval', label: 'Approval Queue' },
  { key: 'posted', label: 'Job Postings' },
  { key: 'archived', label: 'Archived' },
];

export default function AtsJobsPage() {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab = ((params.get('tab') as TabKey) || 'active') as TabKey;
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [hiringType, setHiringType] = useState('All');
  const [status, setStatus] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('Overview');
  const [decisionRemarks, setDecisionRemarks] = useState('');
  const [assignRecruiterId, setAssignRecruiterId] = useState('');
  const [selectedRows, setSelectedRows] = useState<string[]>([]);

  const lookups = useQuery({ queryKey: ['ats', 'lookups'], queryFn: atsApi.lookups });
  const summary = useQuery({ queryKey: ['ats', 'jobs', 'summary'], queryFn: atsApi.jobSummary });
  const jobs = useQuery({
    queryKey: ['ats', 'jobs', tab, search, department, hiringType, status],
    queryFn: () =>
      atsApi.jobs({
        tab,
        search: search || undefined,
        department: department === 'All' ? undefined : department,
        hiringType: hiringType === 'All' ? undefined : hiringType,
        status: status === 'All' ? undefined : status,
      }),
    enabled: tab !== 'posted',
  });
  const openJobs = useQuery({
    queryKey: ['ats', 'jobs', 'for-postings'],
    queryFn: () => atsApi.jobs({ tab: 'active', status: 'Open' }),
    enabled: tab === 'posted',
  });
  const detail = useQuery({
    queryKey: ['ats', 'jobs', selectedId],
    queryFn: () => atsApi.jobDetail(selectedId!),
    enabled: !!selectedId && tab !== 'posted',
  });

  const invalidate = async () => {
    await client.invalidateQueries({ queryKey: ['ats'] });
  };

  const create = useMutation({
    mutationFn: (submitForApproval: boolean) => atsApi.createJob(toBody(form, submitForApproval)),
    onSuccess: async (_, submit) => {
      notify.success(submit ? 'Submitted for approval' : 'Draft saved');
      setCreateOpen(false);
      setForm(emptyForm);
      await invalidate();
    },
    onError: (error: Error) => notify.error(error.message),
  });
  const submit = useMutation({
    mutationFn: (id: string) => atsApi.submitJob(id),
    onSuccess: async () => { notify.success('Submitted for approval'); await invalidate(); },
    onError: (error: Error) => notify.error(error.message),
  });
  const decide = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: string }) => atsApi.decideJob(id, decision, decisionRemarks || undefined),
    onSuccess: async () => { notify.success('Decision saved'); setDecisionRemarks(''); await invalidate(); },
    onError: (error: Error) => notify.error(error.message),
  });
  const post = useMutation({
    mutationFn: (id: string) => atsApi.postJob(id),
    onSuccess: async () => { notify.success('Job posted'); await invalidate(); },
    onError: (error: Error) => notify.error(error.message),
  });
  const close = useMutation({
    mutationFn: (id: string) => atsApi.closeJob(id, 'Closed from Job Requisitions'),
    onSuccess: async () => { notify.success('Requisition closed'); await invalidate(); },
    onError: (error: Error) => notify.error(error.message),
  });
  const assign = useMutation({
    mutationFn: ({ id, recruiterId }: { id: string; recruiterId: string }) => atsApi.assignRecruiter(id, recruiterId),
    onSuccess: async () => { notify.success('Recruiter assigned'); setAssignRecruiterId(''); await invalidate(); },
    onError: (error: Error) => notify.error(error.message),
  });

  const rows = jobs.data ?? [];
  const departments = useMemo(
    () => ['All', ...new Set((lookups.data?.departments ?? []).map((item) => item.name))],
    [lookups.data],
  );

  const setTab = (next: TabKey) => {
    const copy = new URLSearchParams(params);
    copy.set('tab', next);
    setParams(copy, { replace: true });
    setSelectedId(null);
  };

  const resetFilters = () => {
    setSearch('');
    setDepartment('All');
    setHiringType('All');
    setStatus('All');
  };

  const toggleRow = (id: string) => {
    setSelectedRows((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  return (
    <PageShell
      title="Job Requisitions"
      description="HRMS 2.0 / Recruitment / Job Requisitions"
      actions={
        tab === 'posted'
          ? undefined
          : <Button onClick={() => setCreateOpen(true)}>+ Create Job ID</Button>
      }
    >
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard label="Total Job IDs" value={summary.data?.totalJobIds ?? '—'} icon={Briefcase} tone="info" />
        <MetricCard label="Open" value={summary.data?.open ?? '—'} icon={CircleDot} tone="success" />
        <MetricCard label="In Approval" value={summary.data?.inApproval ?? '—'} icon={ClipboardList} tone="warning" />
        <MetricCard label="Closed" value={summary.data?.closed ?? '—'} icon={Archive} tone="violet" />
        <MetricCard label="Open Positions" value={summary.data?.openPositions ?? '—'} icon={Users} tone="info" />
        <MetricCard label="Filled Positions" value={summary.data?.filledPositions ?? '—'} icon={CheckCircle2} tone="success" />
      </div>

      <div className="mb-3 flex flex-wrap gap-2 border-b">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`px-3 py-2 text-sm ${tab === item.key ? 'border-b-2 border-primary font-medium text-primary' : 'text-muted-foreground'}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'posted' ? (
        <AtsJobPostingsPanel
          openJobs={openJobs.data ?? []}
          departments={departments}
        />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-end gap-2">
            <Input className="max-w-sm" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by Job ID, Role or Department..." />
            <select className="rounded-md border bg-background px-3 py-2 text-sm" value={department} onChange={(event) => setDepartment(event.target.value)}>
              {departments.map((item) => <option key={item} value={item}>{item === 'All' ? 'All Departments' : item}</option>)}
            </select>
            <select className="rounded-md border bg-background px-3 py-2 text-sm" value={hiringType} onChange={(event) => setHiringType(event.target.value)}>
              {['All', 'New', 'Replacement'].map((item) => <option key={item} value={item}>{item === 'All' ? 'All Hiring Type' : item}</option>)}
            </select>
            <select className="rounded-md border bg-background px-3 py-2 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
              {['All', 'Draft', 'Pending Approval', 'Open', 'Returned', 'Rejected', 'Closed'].map((item) => <option key={item} value={item}>{item === 'All' ? 'All Status' : item}</option>)}
            </select>
            <Button variant="outline" onClick={resetFilters}>Reset</Button>
          </div>

          {jobs.isLoading ? <LoadingState label="Loading requisitions" /> : (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="px-3 py-2"><input type="checkbox" aria-label="Select all" onChange={(event) => setSelectedRows(event.target.checked ? rows.map((row) => row.id) : [])} checked={rows.length > 0 && selectedRows.length === rows.length} /></th>
                    {['Job ID', 'Role / Designation', 'Department', 'Hiring Type', 'Positions', 'Filled', 'Status', 'Actions'].map((head) => (
                      <th key={head} className="whitespace-nowrap px-3 py-2 font-medium">{head}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((job) => (
                    <tr
                      key={job.id}
                      className={`border-t cursor-pointer ${selectedId === job.id ? 'bg-primary/10' : 'hover:bg-muted/30'}`}
                      onClick={() => { setSelectedId(job.id); setDetailTab('Overview'); }}
                    >
                      <td className="px-3 py-2" onClick={(event) => event.stopPropagation()}>
                        <input type="checkbox" checked={selectedRows.includes(job.id)} onChange={() => toggleRow(job.id)} aria-label={`Select ${job.jobCode}`} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-medium text-primary">{job.jobCode}</td>
                      <td className="px-3 py-2">{job.title}</td>
                      <td className="px-3 py-2">{job.department ?? '—'}</td>
                      <td className="px-3 py-2">{job.hiringType}</td>
                      <td className="px-3 py-2">{job.openings}</td>
                      <td className="px-3 py-2">{job.filled}</td>
                      <td className="px-3 py-2"><StatusBadge label={job.status} tone={toneFor(job.status)} /></td>
                      <td className="px-3 py-2 text-right" onClick={(event) => event.stopPropagation()}>
                        <RowActions
                          job={job}
                          tab={tab}
                          onSubmit={() => submit.mutate(job.id)}
                          onApprove={() => decide.mutate({ id: job.id, decision: 'approve' })}
                          onReject={() => decide.mutate({ id: job.id, decision: 'reject' })}
                          onReturn={() => decide.mutate({ id: job.id, decision: 'return' })}
                          onPost={() => post.mutate(job.id)}
                          onClose={() => close.mutate(job.id)}
                        />
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr><td className="px-3 py-6 text-muted-foreground" colSpan={9}>No requisitions match this search.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <DetailPanel
            open={!!selectedId}
            onOpenChange={(open) => !open && setSelectedId(null)}
            detail={detail.data}
            loading={detail.isLoading}
            tab={detailTab}
            setTab={setDetailTab}
            lookups={lookups.data}
            decisionRemarks={decisionRemarks}
            setDecisionRemarks={setDecisionRemarks}
            assignRecruiterId={assignRecruiterId}
            setAssignRecruiterId={setAssignRecruiterId}
            onSubmit={() => selectedId && submit.mutate(selectedId)}
            onDecide={(decision) => selectedId && decide.mutate({ id: selectedId, decision })}
            onPost={() => selectedId && post.mutate(selectedId)}
            onClose={() => selectedId && close.mutate(selectedId)}
            onAssign={() => selectedId && assignRecruiterId && assign.mutate({ id: selectedId, recruiterId: assignRecruiterId })}
          />
        </>
      )}

      <CreateDrawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        form={form}
        setForm={setForm}
        lookups={lookups.data}
        saving={create.isPending}
        onDraft={() => create.mutate(false)}
        onSubmit={() => create.mutate(true)}
      />
    </PageShell>
  );
}

function RowActions({
  job, tab, onSubmit, onApprove, onReject, onReturn, onPost, onClose,
}: {
  job: AtsJob;
  tab: TabKey;
  onSubmit: () => void;
  onApprove: () => void;
  onReject: () => void;
  onReturn: () => void;
  onPost: () => void;
  onClose: () => void;
}) {
  if (tab === 'approval' || job.status === 'Pending Approval') {
    return (
      <div className="flex justify-end gap-1">
        <Button size="sm" variant="outline" onClick={onApprove}>Approve</Button>
        <Button size="sm" variant="outline" onClick={onReturn}>Return</Button>
        <Button size="sm" variant="outline" onClick={onReject}>Reject</Button>
      </div>
    );
  }
  return (
    <div className="flex justify-end gap-1">
      {(job.status === 'Draft' || job.status === 'Returned') && <Button size="sm" variant="outline" onClick={onSubmit}>Submit</Button>}
      {job.status === 'Open' && !job.posted && <Button size="sm" variant="outline" onClick={onPost}>Post Job</Button>}
      {job.status !== 'Closed' && job.status !== 'Cancelled' && <Button size="sm" variant="outline" onClick={onClose}>Close</Button>}
    </div>
  );
}

function CreateDrawer({
  open, onOpenChange, form, setForm, lookups, saving, onDraft, onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: typeof emptyForm;
  setForm: (value: typeof emptyForm) => void;
  lookups?: AtsLookups;
  saving: boolean;
  onDraft: () => void;
  onSubmit: () => void;
}) {
  const set = (key: keyof typeof emptyForm, value: string | number) => setForm({ ...form, [key]: value });
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="border-b px-4 py-3"><SheetTitle>Create Job ID</SheetTitle></SheetHeader>
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 text-sm">
          <Section title="Basic Information">
            <Field label="Job Title / Designation" value={form.title} onChange={(value) => set('title', value)} />
            <SelectField label="Department" value={form.departmentId} onChange={(value) => set('departmentId', value)} options={lookups?.departments ?? []} />
            <SelectField label="Designation" value={form.designationId} onChange={(value) => set('designationId', value)} options={lookups?.designations ?? []} />
            <SelectField label="Branch / Location" value={form.branchId} onChange={(value) => set('branchId', value)} options={lookups?.branches ?? []} />
            <label className="block">Hiring Type
              <select className="mt-1 w-full rounded-md border bg-background px-3 py-2" value={form.hiringType} onChange={(event) => set('hiringType', event.target.value)}>
                <option>New</option><option>Replacement</option>
              </select>
            </label>
            <Field label="Number of Positions" value={String(form.openings)} onChange={(value) => set('openings', Number(value) || 1)} />
            <label className="block">Employment Type
              <select className="mt-1 w-full rounded-md border bg-background px-3 py-2" value={form.employmentType} onChange={(event) => set('employmentType', event.target.value)}>
                <option value="FullTime">Full Time</option><option value="Contract">Contract</option><option value="Intern">Intern</option>
              </select>
            </label>
            <label className="block">Work Mode
              <select className="mt-1 w-full rounded-md border bg-background px-3 py-2" value={form.workMode} onChange={(event) => set('workMode', event.target.value)}>
                <option>Onsite</option><option>Hybrid</option><option>Remote</option>
              </select>
            </label>
          </Section>
          <Section title="Hiring Information">
            <SelectField label="Hiring Manager" value={form.hiringManagerId} onChange={(value) => set('hiringManagerId', value)} options={lookups?.employees ?? []} />
            <SelectField label="Reporting Manager" value={form.reportingManagerId} onChange={(value) => set('reportingManagerId', value)} options={lookups?.employees ?? []} />
            <SelectField label="Assigned Recruiter" value={form.recruiterId} onChange={(value) => set('recruiterId', value)} options={lookups?.employees ?? []} />
            <Field label="Min Experience (years)" value={form.minExperienceYears} onChange={(value) => set('minExperienceYears', value)} />
            <Field label="Max Experience (years)" value={form.maxExperienceYears} onChange={(value) => set('maxExperienceYears', value)} />
            <Field label="Target Closure Date" value={form.targetClosureDate} onChange={(value) => set('targetClosureDate', value)} type="date" />
            <label className="block">Hiring Priority
              <select className="mt-1 w-full rounded-md border bg-background px-3 py-2" value={form.priority} onChange={(event) => set('priority', event.target.value)}>
                <option>Low</option><option>Normal</option><option>High</option><option>Critical</option>
              </select>
            </label>
          </Section>
          {form.hiringType === 'Replacement' && (
            <Section title="Replacement Details">
              <SelectField label="Replacing Employee" value={form.replacingEmployeeId} onChange={(value) => set('replacingEmployeeId', value)} options={lookups?.employees ?? []} />
              <Field label="Replacement Reason" value={form.replacementReason} onChange={(value) => set('replacementReason', value)} />
              <Field label="Last Working Date" value={form.lastWorkingDate} onChange={(value) => set('lastWorkingDate', value)} type="date" />
            </Section>
          )}
          <Section title="Skills and Job Description">
            <label className="block">Required Skills
              <Textarea className="mt-1" value={form.skills} onChange={(event) => set('skills', event.target.value)} />
            </label>
            <label className="block">Job Description
              <Textarea className="mt-1 min-h-28" value={form.description} onChange={(event) => set('description', event.target.value)} />
            </label>
          </Section>
          <Section title="Approval">
            <p className="text-muted-foreground">Configured ATS approval rules apply on submit. Approvers act from the Approval Queue tab.</p>
          </Section>
        </div>
        <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="outline" disabled={saving || !form.title.trim()} onClick={onDraft}>Save as Draft</Button>
          <Button disabled={saving || !form.title.trim()} onClick={onSubmit}>Submit for Approval</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function DetailPanel({
  open, onOpenChange, detail, loading, tab, setTab, lookups, decisionRemarks, setDecisionRemarks,
  assignRecruiterId, setAssignRecruiterId, onSubmit, onDecide, onPost, onClose, onAssign,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detail?: AtsJobDetail;
  loading: boolean;
  tab: DetailTab;
  setTab: (tab: DetailTab) => void;
  lookups?: AtsLookups;
  decisionRemarks: string;
  setDecisionRemarks: (value: string) => void;
  assignRecruiterId: string;
  setAssignRecruiterId: (value: string) => void;
  onSubmit: () => void;
  onDecide: (decision: string) => void;
  onPost: () => void;
  onClose: () => void;
  onAssign: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-xl lg:max-w-[42vw]">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle>{detail?.jobCode ?? 'Job details'}</SheetTitle>
          {detail && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold">{detail.title}</span>
              <StatusBadge label={detail.status} tone={toneFor(detail.status)} />
            </div>
          )}
        </SheetHeader>
        <div className="flex gap-2 overflow-x-auto border-b px-4">
          {(['Overview', 'Applicants', 'Interviews', 'Documents', 'Offers', 'Activity'] as DetailTab[]).map((item) => (
            <button key={item} type="button" className={`whitespace-nowrap px-2 py-2 text-sm ${tab === item ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`} onClick={() => setTab(item)}>{item}</button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 text-sm">
          {loading || !detail ? <LoadingState label="Loading job details" /> : (
            <>
              {tab === 'Overview' && <OverviewTab detail={detail} />}
              {tab === 'Applicants' && (
                <SimpleTable
                  headers={['Candidate', 'Email', 'Experience', 'Source', 'Stage', 'Applied']}
                  rows={(detail.applicantList ?? []).map((row) => [
                    <Link key={row.applicationId} className="text-primary" to={`${ATS_BASE}/applicants/${row.applicationId}`}>{row.name}</Link>,
                    row.email,
                    row.experienceYears ?? '—',
                    row.source ?? '—',
                    row.stage,
                    new Date(row.appliedOn).toLocaleDateString(),
                  ])}
                />
              )}
              {tab === 'Interviews' && (
                <SimpleTable
                  headers={['Candidate', 'Stage', 'When', 'Mode', 'Panel', 'Status']}
                  rows={(detail.interviews ?? []).map((row) => [row.candidate, row.stage, new Date(row.when).toLocaleString(), row.mode ?? '—', row.panel ?? '—', row.status])}
                />
              )}
              {tab === 'Documents' && (
                <SimpleTable
                  headers={['Candidate', 'Document', 'Status', 'Notes']}
                  rows={(detail.documents ?? []).map((row) => [row.candidate, row.documentType, row.status, row.notes ?? '—'])}
                />
              )}
              {tab === 'Offers' && (
                <SimpleTable
                  headers={['Candidate', 'CTC', 'Status', 'Join Date']}
                  rows={(detail.offers ?? []).map((row) => [row.candidate, row.ctc, row.status, row.joinDate ?? '—'])}
                />
              )}
              {tab === 'Activity' && (
                <ul className="space-y-2">
                  {(detail.activity ?? []).map((row) => (
                    <li key={row.id} className="rounded-lg border px-3 py-2">
                      <div className="font-medium">{row.action}</div>
                      <div className="text-muted-foreground">{new Date(row.at).toLocaleString()}</div>
                      {row.updatedJson && <div className="mt-1 text-xs">{row.updatedJson}</div>}
                    </li>
                  ))}
                  {(detail.activity ?? []).length === 0 && <li className="text-muted-foreground">No activity recorded yet.</li>}
                </ul>
              )}
            </>
          )}
        </div>
        {detail && (
          <SheetFooter className="flex-col items-stretch gap-2 border-t p-4 sm:flex-col">
            {(detail.status === 'Pending Approval') && (
              <div className="space-y-2">
                <Textarea placeholder="Approval remarks" value={decisionRemarks} onChange={(event) => setDecisionRemarks(event.target.value)} />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => onDecide('approve')}>Approve</Button>
                  <Button variant="outline" onClick={() => onDecide('return')}>Return</Button>
                  <Button variant="outline" onClick={() => onDecide('reject')}>Reject</Button>
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {(detail.status === 'Draft' || detail.status === 'Returned') && <Button variant="outline" onClick={onSubmit}>Submit for Approval</Button>}
              {detail.status === 'Open' && !detail.posted && <Button variant="outline" onClick={onPost}>Post Job</Button>}
              {detail.status !== 'Closed' && <Button variant="outline" onClick={onClose}>Move to Closed</Button>}
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex-1 text-xs">Assign Recruiter
                <select className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm" value={assignRecruiterId} onChange={(event) => setAssignRecruiterId(event.target.value)}>
                  <option value="">Select recruiter</option>
                  {(lookups?.employees ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <Button variant="outline" disabled={!assignRecruiterId} onClick={onAssign}>Assign</Button>
            </div>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

function OverviewTab({ detail }: { detail: AtsJobDetail }) {
  const stageIndex = Math.max(0, PIPELINE.indexOf(detail.pipelineStage as typeof PIPELINE[number]));
  return (
    <div className="space-y-4">
      <section className="rounded-xl border p-4">
        <h3 className="mb-3 font-semibold">Hiring Pipeline</h3>
        <div className="flex flex-wrap gap-2">
          {PIPELINE.map((stage, index) => {
            const done = index < stageIndex || (index === stageIndex && stage === 'Closed');
            const current = index === stageIndex;
            return (
              <div key={stage} className={`rounded-full border px-3 py-1 text-xs ${current ? 'border-primary bg-primary/15 text-primary' : done ? 'border-emerald-500/40 text-emerald-400' : 'text-muted-foreground'}`}>
                {stage}
              </div>
            );
          })}
        </div>
      </section>
      <section className="rounded-xl border p-4">
        <h3 className="mb-3 font-semibold">Job Details</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          <Detail label="Job ID" value={detail.jobCode} />
          <Detail label="Role" value={detail.title} />
          <Detail label="Department" value={detail.department} />
          <Detail label="Hiring Type" value={detail.hiringType} />
          <Detail label="Positions" value={`${detail.filled} / ${detail.openings}`} />
          <Detail label="Branch" value={detail.branch} />
          <Detail label="Employment Type" value={detail.employmentType} />
          <Detail label="Work Mode" value={detail.workMode} />
          <Detail label="Hiring Manager" value={detail.hiringManager} />
          <Detail label="Reporting Manager" value={detail.reportingManager} />
          <Detail label="Recruiter" value={detail.recruiter} />
          <Detail label="Skills" value={detail.skills} />
        </div>
        {detail.description && <p className="mt-3 whitespace-pre-wrap text-muted-foreground">{detail.description}</p>}
      </section>
      <section className="grid gap-3 sm:grid-cols-4">
        <MetricCard label="Total Applicants" value={detail.totalApplicants} />
        <MetricCard label="In Pipeline" value={detail.inPipeline} tone="info" />
        <MetricCard label="Shortlisted" value={detail.shortlisted} tone="success" />
        <MetricCard label="Rejected" value={detail.rejected} tone="danger" />
      </section>
      <section className="rounded-xl border p-4">
        <h3 className="mb-3 font-semibold">Key Dates</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          <Detail label="Created" value={new Date(detail.createdDate).toLocaleDateString()} />
          <Detail label="Approved On" value={detail.approvedDate ? new Date(detail.approvedDate).toLocaleDateString() : null} />
          <Detail label="Target Closure" value={detail.targetClosureDate} />
          <Detail label="Posted" value={detail.postedDate} />
        </div>
      </section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border p-3">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input className="mt-1" type={type} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function SelectField({
  label, value, onChange, options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { id: string; name: string }[];
}) {
  return (
    <label className="block">
      {label}
      <select className="mt-1 w-full rounded-md border bg-background px-3 py-2" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Select</option>
        {options.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
  );
}

function Detail({ label, value }: { label: string; value?: string | number | null }) {
  return <p><span className="text-muted-foreground">{label}:</span> {value ?? '—'}</p>;
}

function SimpleTable({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>{headers.map((head) => <th key={head} className="whitespace-nowrap px-3 py-2 font-medium">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t">{row.map((cell, cellIndex) => <td key={cellIndex} className="px-3 py-2">{cell}</td>)}</tr>
          ))}
          {rows.length === 0 && <tr><td className="px-3 py-6 text-muted-foreground" colSpan={headers.length}>No records.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function toBody(form: typeof emptyForm, submitForApproval: boolean) {
  return {
    title: form.title,
    hiringType: form.hiringType,
    openings: form.openings,
    departmentId: form.departmentId || null,
    designationId: form.designationId || null,
    branchId: form.branchId || null,
    hiringManagerId: form.hiringManagerId || null,
    reportingManagerId: form.reportingManagerId || null,
    recruiterId: form.recruiterId || null,
    replacingEmployeeId: form.replacingEmployeeId || null,
    replacementReason: form.replacementReason || null,
    lastWorkingDate: form.lastWorkingDate || null,
    employmentType: form.employmentType,
    workMode: form.workMode,
    priority: form.priority,
    minExperienceYears: form.minExperienceYears ? Number(form.minExperienceYears) : null,
    maxExperienceYears: form.maxExperienceYears ? Number(form.maxExperienceYears) : null,
    targetClosureDate: form.targetClosureDate || null,
    skills: form.skills,
    description: form.description,
    postJob: false,
    submitForApproval,
  };
}
