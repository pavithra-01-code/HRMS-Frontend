import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { useMemo, useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import {
  atsApi,
  type AtsJob,
  type AtsJobPostingChannel,
  type AtsJobPostingDetail,
  type AtsJobPostingRow,
  type AtsJobPostingSave,
} from '@/services/hrms/ats';
import { notify } from '@/services/notification/toast.service';

import { AtsPanelMemberPicker } from './AtsPanelMemberPicker';
import { toneFor } from './AtsShell';

type AudienceConfig = {
  audienceType?: string;
  departmentPublicIds?: string[];
  employeePublicIds?: string[];
  customEmployees?: string[];
  newJobDays?: number;
  [key: string]: unknown;
};

type DetailTab = 'Overview' | 'Applications' | 'Referrals' | 'Posting Channels' | 'Activity';
type PostingType = 'Internal' | 'External' | 'Both';

const PLATFORMS: { type: string; name: string }[] = [
  { type: 'CompanyWebsite', name: 'Company Website' },
  { type: 'Naukri', name: 'Naukri.com' },
  { type: 'LinkedIn', name: 'LinkedIn' },
  { type: 'Indeed', name: 'Indeed' },
  { type: 'Instagram', name: 'Instagram' },
  { type: 'Other', name: 'Other Website' },
];

const PLATFORM_STATUSES = [
  'Not Started',
  'Draft Prepared',
  'Ready to Publish',
  'Published Manually',
  'Expired',
  'Closed',
  'Cancelled',
];

const OVERALL_STATUSES = ['Draft', 'Scheduled', 'Published', 'Paused', 'Closed', 'Cancelled', 'Expired'];

/** Internal posting audience choices shown in the Job Posting drawer. */
const INTERNAL_AUDIENCE_OPTIONS = [
  {
    label: 'All Eligible Active Employees',
    value: 'All Eligible Active Employees',
    audienceType: 'All',
  },
  {
    label: 'Selected Departments',
    value: 'Selected Departments',
    audienceType: 'Departments',
  },
  {
    label: 'Selected Employees',
    value: 'Selected Employees',
    audienceType: 'Employees',
  },
] as const;

function parseAudienceConfig(json?: string | null): AudienceConfig {
  if (!json?.trim()) return {};
  try {
    return JSON.parse(json) as AudienceConfig;
  } catch {
    return {};
  }
}

function audienceConfigJson(
  audienceLabel: string,
  existingJson?: string | null,
  patch?: Partial<AudienceConfig>,
) {
  const match =
    INTERNAL_AUDIENCE_OPTIONS.find((option) => option.value === audienceLabel)
    ?? INTERNAL_AUDIENCE_OPTIONS[0];
  const existing = parseAudienceConfig(existingJson);
  const nextType = match.audienceType;
  const next: AudienceConfig = {
    ...existing,
    ...patch,
    audienceType: nextType,
    newJobDays:
      typeof (patch?.newJobDays ?? existing.newJobDays) === 'number'
        ? Number(patch?.newJobDays ?? existing.newJobDays)
        : 7,
    departmentPublicIds:
      nextType === 'Departments'
        ? (patch?.departmentPublicIds ?? existing.departmentPublicIds ?? [])
        : [],
    employeePublicIds:
      nextType === 'Employees'
        ? (patch?.employeePublicIds ?? existing.employeePublicIds ?? [])
        : [],
    customEmployees:
      nextType === 'Employees'
        ? (patch?.customEmployees ?? existing.customEmployees ?? [])
        : [],
  };
  // Drop legacy branch targeting from new saves.
  delete next.branchPublicIds;
  delete next.branchIds;
  return JSON.stringify(next);
}

function normalizeInternalAudience(value?: string | null) {
  const raw = (value ?? '').trim();
  if (!raw || raw === 'Eligible Employees' || raw === 'Employees + Platforms' || raw === 'Selected Branches' || raw === 'Branches') {
    return INTERNAL_AUDIENCE_OPTIONS[0].value;
  }
  const match = INTERNAL_AUDIENCE_OPTIONS.find(
    (option) => option.value === raw || option.label === raw || option.audienceType === raw,
  );
  return match?.value ?? INTERNAL_AUDIENCE_OPTIONS[0].value;
}

function audienceTypeOf(label: string) {
  return (
    INTERNAL_AUDIENCE_OPTIONS.find((option) => option.value === label)?.audienceType
    ?? 'All'
  );
}

function emptyChannels(): AtsJobPostingChannel[] {
  return PLATFORMS.map((platform, index) => ({
    id: '',
    platformType: platform.type,
    platformName: platform.name,
    websiteUrl: '',
    jobPostingUrl: '',
    postingStatus: 'Not Started',
    publishedDate: '',
    expiryDate: '',
    remarks: '',
    sortOrder: index,
    selected: false,
  }));
}

function defaultSave(requisitionId: string): AtsJobPostingSave {
  return {
    postingId: null,
    requisitionId,
    postingType: 'External',
    audience: 'External Platforms',
    status: 'Draft',
    postedDate: '',
    expiryDate: '',
    allowInternalApplications: true,
    allowEmployeeReferrals: true,
    notifyInApp: true,
    notifyEmail: false,
    notificationTitle: 'New internal job opening',
    notificationMessage: 'A new role is open for internal applications and referrals.',
    internalConfigJson: '',
    channels: emptyChannels(),
  };
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function AtsJobPostingsPanel({
  openJobs,
  departments,
}: {
  openJobs: AtsJob[];
  departments: string[];
}) {
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [status, setStatus] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [detailTab, setDetailTab] = useState<DetailTab>('Overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<AtsJobPostingSave>(defaultSave(''));
  const [previewOpen, setPreviewOpen] = useState(false);

  const list = useQuery({
    queryKey: ['ats', 'job-postings', search, department, status],
    queryFn: () =>
      atsApi.jobPostings({
        search: search || undefined,
        department: department === 'All' ? undefined : department,
        status: status === 'All' ? undefined : status,
      }),
  });
  const detail = useQuery({
    queryKey: ['ats', 'job-postings', selectedId],
    queryFn: () => atsApi.jobPosting(selectedId!),
    enabled: !!selectedId,
  });
  const lookups = useQuery({
    queryKey: ['ats', 'lookups'],
    queryFn: atsApi.lookups,
  });

  const eligibleJobs = useMemo(
    () => openJobs.filter((job) => job.status === 'Open' || job.posted),
    [openJobs],
  );

  const audienceConfig = useMemo(
    () => parseAudienceConfig(form.internalConfigJson),
    [form.internalConfigJson],
  );
  const audienceKind = audienceTypeOf(normalizeInternalAudience(form.audience));
  const departmentOptions = useMemo(
    () => (lookups.data?.departments ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      email: row.code,
    })),
    [lookups.data?.departments],
  );
  const employeeOptions = useMemo(
    () => (lookups.data?.employees ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      email: row.code,
    })),
    [lookups.data?.employees],
  );

  const patchAudienceSelection = (patch: Partial<AudienceConfig>) => {
    const audience = normalizeInternalAudience(form.audience);
    setForm({
      ...form,
      audience,
      internalConfigJson: audienceConfigJson(audience, form.internalConfigJson, patch),
    });
  };

  const validateAudienceBeforeSave = () => {
    if (form.postingType !== 'Internal' && form.postingType !== 'Both') return true;
    const kind = audienceTypeOf(normalizeInternalAudience(form.audience));
    const config = parseAudienceConfig(form.internalConfigJson);
    if (kind === 'Departments' && (config.departmentPublicIds?.length ?? 0) === 0) {
      notify.warning('Select at least one department for the audience.');
      return false;
    }
    if (
      kind === 'Employees'
      && (config.employeePublicIds?.length ?? 0) === 0
      && (config.customEmployees?.length ?? 0) === 0
    ) {
      notify.warning('Select at least one employee or add a custom audience entry.');
      return false;
    }
    return true;
  };

  const invalidate = async () => {
    await client.invalidateQueries({ queryKey: ['ats', 'job-postings'] });
    await client.invalidateQueries({ queryKey: ['ats', 'jobs'] });
  };

  const save = useMutation({
    mutationFn: (statusOverride?: string) =>
      atsApi.saveJobPosting({
        ...form,
        status: statusOverride ?? form.status,
        postedDate: form.postedDate || null,
        expiryDate: form.expiryDate || null,
        channels: form.channels.map((channel, index) => ({
          ...channel,
          id: channel.id || '00000000-0000-0000-0000-000000000000',
          sortOrder: index,
          websiteUrl: channel.websiteUrl || null,
          jobPostingUrl: channel.jobPostingUrl || null,
          publishedDate: channel.publishedDate || null,
          expiryDate: channel.expiryDate || null,
          remarks: channel.remarks || null,
        })),
      }),
    onSuccess: async (saved) => {
      notify.success(saved.status === 'Published' ? 'Job posting published' : 'Job posting saved');
      setDrawerOpen(false);
      setSelectedId(saved.id);
      await invalidate();
    },
    onError: (error) => notify.error(error, 'Could not save job posting'),
  });

  const requestSave = (statusOverride?: string) => {
    if (!validateAudienceBeforeSave()) return;
    save.mutate(statusOverride);
  };

  const closePosting = useMutation({
    mutationFn: (id: string) => atsApi.closeJobPosting(id),
    onSuccess: async () => {
      notify.success('Job posting closed');
      await invalidate();
    },
    onError: (error) => notify.error(error, 'Could not close job posting'),
  });

  const openCreate = () => {
    const first = eligibleJobs[0];
    // If this Job ID already has a posting, edit it — JobCode is unique and create would fail.
    const existing = first
      ? (list.data ?? []).find((row) => row.requisitionId === first.id || row.jobCode === first.jobCode)
      : undefined;
    if (existing) {
      openEdit(existing);
      return;
    }
    setForm(defaultSave(first?.id ?? ''));
    if (first) applyJobDefaults(first);
    setDrawerOpen(true);
  };

  const openEdit = (row: AtsJobPostingRow) => {
    void atsApi.jobPosting(row.id).then((detailRow) => {
      setForm(detailToSave(detailRow));
      setDrawerOpen(true);
    }).catch((error: Error) => notify.error(error.message));
  };

  const applyJobDefaults = (job: AtsJob) => {
    setForm((current) => {
      const audience =
        current.postingType === 'Internal' || current.postingType === 'Both'
          ? normalizeInternalAudience(current.audience)
          : 'External Platforms';
      return {
        ...current,
        requisitionId: job.id,
        audience,
        internalConfigJson:
          current.postingType === 'Internal' || current.postingType === 'Both'
            ? audienceConfigJson(audience, current.internalConfigJson)
            : current.internalConfigJson,
      };
    });
  };

  const rows = list.data ?? [];
  const selectedDetail = detail.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-wrap items-end gap-2">
          <label className="block text-sm">
            <span className="text-xs text-muted-foreground">Search</span>
            <Input
              className="mt-1 min-w-[220px]"
              placeholder="Search by Job ID / Role / Department"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <SelectField label="Department" value={department} onChange={setDepartment} options={departments} />
          <SelectField label="Status" value={status} onChange={setStatus} options={['All', ...OVERALL_STATUSES]} />
          <Button variant="outline" onClick={() => { setSearch(''); setDepartment('All'); setStatus('All'); }}>
            Reset
          </Button>
        </div>
        <Button onClick={openCreate}>+ Create Job Posting</Button>
      </div>

      {list.isLoading ? <LoadingState label="Loading job postings…" /> : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className="px-3 py-2">
                  <input
                    type="checkbox"
                    checked={selectedRows.length > 0 && selectedRows.length === rows.length}
                    onChange={(event) => setSelectedRows(event.target.checked ? rows.map((row) => row.id) : [])}
                  />
                </th>
                {['Job ID', 'Role / Designation', 'Posting Type', 'Audience', 'Applications', 'Status', 'Actions'].map((head) => (
                  <th key={head} className="whitespace-nowrap px-3 py-2">{head}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className={`cursor-pointer border-t ${selectedId === row.id ? 'bg-primary/10' : 'hover:bg-muted/30'}`}
                  onClick={() => setSelectedId(row.id)}
                >
                  <td className="px-3 py-2" onClick={(event) => event.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedRows.includes(row.id)}
                      onChange={() =>
                        setSelectedRows((current) =>
                          current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id],
                        )
                      }
                    />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-medium text-primary">{row.jobCode}</td>
                  <td className="px-3 py-2">
                    <div>{row.title}</div>
                    <div className="text-xs text-muted-foreground">{row.department || '—'}</div>
                  </td>
                  <td className="px-3 py-2"><StatusBadge label={row.postingType} tone="info" /></td>
                  <td className="px-3 py-2">{row.audience || '—'}</td>
                  <td className="px-3 py-2">{row.applications}</td>
                  <td className="px-3 py-2"><StatusBadge label={row.status} tone={toneFor(row.status)} /></td>
                  <td className="px-3 py-2" onClick={(event) => event.stopPropagation()}>
                    <div className="flex flex-wrap gap-1">
                      <Button size="sm" variant="outline" onClick={() => setSelectedId(row.id)}>View</Button>
                      <Button size="sm" variant="outline" onClick={() => openEdit(row)}>Edit</Button>
                      {row.status !== 'Closed' && (
                        <Button size="sm" variant="outline" onClick={() => closePosting.mutate(row.id)}>Close</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
                    No job postings yet. Create one from an approved Job ID.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {selectedId && (
        <div className="rounded-xl border">
          {detail.isLoading || !selectedDetail ? (
            <div className="p-4"><LoadingState label="Loading posting details…" /></div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
                <div>
                  <h3 className="text-lg font-semibold">{selectedDetail.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedDetail.jobCode} · {selectedDetail.department || '—'} · {selectedDetail.postingType}
                  </p>
                </div>
                <StatusBadge label={selectedDetail.status} tone={toneFor(selectedDetail.status)} />
              </div>
              <div className="flex flex-wrap gap-2 border-b px-4">
                {(['Overview', 'Applications', 'Referrals', 'Posting Channels', 'Activity'] as DetailTab[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`px-2 py-2 text-sm ${detailTab === item ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}
                    onClick={() => setDetailTab(item)}
                  >
                    {item}
                    {item === 'Applications' ? ` (${selectedDetail.applicationItems?.length ?? 0})` : ''}
                    {item === 'Referrals' ? ` (${selectedDetail.referralItems?.length ?? 0})` : ''}
                    {item === 'Posting Channels' ? ` (${selectedDetail.channels.filter((c) => c.selected !== false).length})` : ''}
                  </button>
                ))}
              </div>
              <div className="space-y-3 p-4">
                {detailTab === 'Overview' && (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <Detail label="Job ID" value={selectedDetail.jobCode} />
                    <Detail label="Designation" value={selectedDetail.designation || selectedDetail.title} />
                    <Detail label="Department" value={selectedDetail.department || '—'} />
                    <Detail label="Hiring Type" value={selectedDetail.hiringType || '—'} />
                    <Detail label="Positions" value={`${selectedDetail.filled}/${selectedDetail.openings}`} />
                    <Detail label="Hiring Manager" value={selectedDetail.hiringManager || '—'} />
                    <Detail label="Recruiter" value={selectedDetail.recruiter || '—'} />
                    <Detail label="Location" value={selectedDetail.location || '—'} />
                    <Detail label="Target Joining" value={selectedDetail.targetJoiningDate || '—'} />
                    <div className="sm:col-span-2 lg:col-span-3">
                      <Detail label="Description" value={selectedDetail.description || '—'} />
                    </div>
                  </div>
                )}
                {detailTab === 'Applications' && (
                  <PeopleTable rows={selectedDetail.applicationItems ?? []} empty="No applications for this Job ID." />
                )}
                {detailTab === 'Referrals' && (
                  <PeopleTable rows={selectedDetail.referralItems ?? []} empty="No referrals for this Job ID." />
                )}
                {detailTab === 'Posting Channels' && (
                  <div className="space-y-2">
                    {(selectedDetail.channels ?? []).filter((channel) => channel.selected !== false || channel.jobPostingUrl).map((channel) => (
                      <div key={`${channel.platformType}-${channel.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                        <div>
                          <div className="font-medium">{channel.platformName}</div>
                          <div className="text-xs text-muted-foreground">{channel.jobPostingUrl || channel.websiteUrl || 'No URL yet'}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge label={channel.postingStatus} tone={toneFor(channel.postingStatus)} />
                          {channel.jobPostingUrl ? (
                            <a href={channel.jobPostingUrl} target="_blank" rel="noreferrer" className="text-primary">
                              <ExternalLink className="size-4" />
                            </a>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {detailTab === 'Activity' && (
                  <div className="space-y-2">
                    {(selectedDetail.activity ?? []).map((row) => (
                      <div key={row.id} className="rounded-lg border p-3 text-sm">
                        <div className="font-medium">{row.action}</div>
                        <div className="text-xs text-muted-foreground">{row.category} · {new Date(row.at).toLocaleString()}</div>
                      </div>
                    ))}
                    {(selectedDetail.activity ?? []).length === 0 && (
                      <p className="text-sm text-muted-foreground">No activity yet.</p>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-[42%]">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>{form.postingId ? 'Edit Job Posting' : 'Create Job Posting'}</SheetTitle>
          </SheetHeader>
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="grid grid-cols-3 gap-2">
              {(['Internal', 'External', 'Both'] as PostingType[]).map((type) => (
                <Button
                  key={type}
                  type="button"
                  variant={form.postingType === type ? 'default' : 'outline'}
                  onClick={() =>
                    setForm((current) => {
                      const audience =
                        type === 'Internal' || type === 'Both'
                          ? normalizeInternalAudience(current.audience)
                          : 'External Platforms';
                      return {
                        ...current,
                        postingType: type,
                        audience,
                        internalConfigJson:
                          type === 'Internal' || type === 'Both'
                            ? audienceConfigJson(audience, current.internalConfigJson)
                            : current.internalConfigJson,
                      };
                    })
                  }
                >
                  {type === 'Both' ? 'Both' : `${type} Posting`}
                </Button>
              ))}
            </div>

            <div className="space-y-3 rounded-xl border p-3">
              <h4 className="text-sm font-semibold">Posting Information</h4>
              <label className="block text-sm">
                <span className="text-xs text-muted-foreground">Job ID</span>
                <select
                  className="mt-1 block w-full rounded-md border bg-background px-3 py-2"
                  value={form.requisitionId}
                  onChange={(event) => {
                    const jobId = event.target.value;
                    const job = eligibleJobs.find((item) => item.id === jobId);
                    const existing = (list.data ?? []).find(
                      (row) => row.requisitionId === jobId || (job && row.jobCode === job.jobCode),
                    );
                    if (existing && !form.postingId) {
                      openEdit(existing);
                      return;
                    }
                    setForm((current) => ({ ...current, requisitionId: jobId }));
                    if (job) applyJobDefaults(job);
                  }}
                >
                  <option value="">Select approved Job ID</option>
                  {eligibleJobs.map((job) => (
                    <option key={job.id} value={job.id}>{job.jobCode} — {job.title}</option>
                  ))}
                </select>
              </label>
              {(form.postingType === 'Internal' || form.postingType === 'Both') && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.allowInternalApplications}
                      onChange={(event) => setForm({ ...form, allowInternalApplications: event.target.checked })}
                    />
                    Allow Internal Applications
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.allowEmployeeReferrals}
                      onChange={(event) => setForm({ ...form, allowEmployeeReferrals: event.target.checked })}
                    />
                    Allow Employee Referrals
                  </label>
                  <Field label="Audience">
                    <select
                      className="block w-full rounded-md border bg-background px-3 py-2"
                      value={normalizeInternalAudience(form.audience)}
                      onChange={(event) => {
                        const audience = event.target.value;
                        setForm({
                          ...form,
                          audience,
                          internalConfigJson: audienceConfigJson(audience, form.internalConfigJson, {
                            departmentPublicIds: [],
                            employeePublicIds: [],
                            customEmployees: [],
                          }),
                        });
                      }}
                    >
                      {INTERNAL_AUDIENCE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  {audienceKind === 'Departments' && (
                    <div className="sm:col-span-2">
                      <Field label="Departments">
                        <AtsPanelMemberPicker
                          options={departmentOptions}
                          value={audienceConfig.departmentPublicIds ?? []}
                          onChange={(departmentPublicIds) => patchAudienceSelection({ departmentPublicIds })}
                          loading={lookups.isLoading}
                          placeholder="Search departments"
                          emptyLabel="No departments found."
                          helperText={
                            (audienceConfig.departmentPublicIds?.length ?? 0) === 0
                              ? 'Select one or more departments.'
                              : `${audienceConfig.departmentPublicIds?.length} department(s) selected.`
                          }
                        />
                      </Field>
                    </div>
                  )}
                  {audienceKind === 'Employees' && (
                    <div className="sm:col-span-2 space-y-4">
                      <Field label="Employees">
                        <AtsPanelMemberPicker
                          options={employeeOptions}
                          value={audienceConfig.employeePublicIds ?? []}
                          onChange={(employeePublicIds) => patchAudienceSelection({ employeePublicIds })}
                          loading={lookups.isLoading}
                          placeholder="Search employees by name or code"
                          emptyLabel="No employees found."
                          helperText={
                            (audienceConfig.employeePublicIds?.length ?? 0) === 0
                              ? 'Select individual employees from the directory.'
                              : `${audienceConfig.employeePublicIds?.length} employee(s) selected.`
                          }
                        />
                      </Field>
                      <Field label="Custom employees">
                        <AtsPanelMemberPicker
                          options={[]}
                          value={audienceConfig.customEmployees ?? []}
                          onChange={(customEmployees) => patchAudienceSelection({ customEmployees })}
                          allowCustom
                          placeholder="Type email, employee code, or name and press Enter"
                          emptyLabel="Add custom audience entries with Enter."
                          helperText={
                            (audienceConfig.customEmployees?.length ?? 0) === 0
                              ? 'Optional free-text entries (email, code, or name). Multi-select via chips.'
                              : `${audienceConfig.customEmployees?.length} custom entr${(audienceConfig.customEmployees?.length ?? 0) === 1 ? 'y' : 'ies'}.`
                          }
                        />
                      </Field>
                    </div>
                  )}
                  <Field label="Notification Title">
                    <Input
                      value={form.notificationTitle ?? ''}
                      onChange={(e) => setForm({ ...form, notificationTitle: e.target.value })}
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Notification Message">
                      <Textarea
                        rows={3}
                        value={form.notificationMessage ?? ''}
                        onChange={(e) => setForm({ ...form, notificationMessage: e.target.value })}
                      />
                    </Field>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.notifyInApp}
                      onChange={(event) => setForm({ ...form, notifyInApp: event.target.checked })}
                    />
                    In-App Notification
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.notifyEmail}
                      onChange={(event) => setForm({ ...form, notifyEmail: event.target.checked })}
                    />
                    Email Notification
                  </label>
                </div>
              )}
            </div>

            {(form.postingType === 'External' || form.postingType === 'Both') && (
              <div className="space-y-3 rounded-xl border p-3">
                <div>
                  <h4 className="text-sm font-semibold">External Platforms (Manual Posting)</h4>
                  <p className="text-xs text-muted-foreground">
                    Add the websites where this job will be posted. This is for tracking only.
                  </p>
                </div>
                <div className="space-y-3">
                  {form.channels.map((channel, index) => (
                    <div key={channel.platformType + index} className="space-y-2 rounded-lg border p-3">
                      <label className="flex items-center gap-2 text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={Boolean(channel.selected)}
                          onChange={(event) => {
                            const channels = [...form.channels];
                            channels[index] = { ...channel, selected: event.target.checked };
                            setForm({ ...form, channels });
                          }}
                        />
                        {channel.platformName}
                      </label>
                      {channel.selected ? (
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Field label="Website URL">
                            <Input
                              value={channel.websiteUrl ?? ''}
                              onChange={(e) => {
                                const channels = [...form.channels];
                                channels[index] = { ...channel, websiteUrl: e.target.value };
                                setForm({ ...form, channels });
                              }}
                            />
                          </Field>
                          <Field label="Job Posting URL">
                            <div className="flex gap-2">
                              <Input
                                value={channel.jobPostingUrl ?? ''}
                                onChange={(e) => {
                                  const channels = [...form.channels];
                                  channels[index] = { ...channel, jobPostingUrl: e.target.value };
                                  setForm({ ...form, channels });
                                }}
                              />
                              {channel.jobPostingUrl && isHttpUrl(channel.jobPostingUrl) ? (
                                <a href={channel.jobPostingUrl} target="_blank" rel="noreferrer">
                                  <Button type="button" size="icon" variant="outline"><ExternalLink className="size-4" /></Button>
                                </a>
                              ) : null}
                            </div>
                          </Field>
                          <Field label="Platform Status">
                            <select
                              className="block w-full rounded-md border bg-background px-3 py-2"
                              value={channel.postingStatus}
                              onChange={(e) => {
                                const channels = [...form.channels];
                                channels[index] = { ...channel, postingStatus: e.target.value };
                                setForm({ ...form, channels });
                              }}
                            >
                              {PLATFORM_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                            </select>
                          </Field>
                          <Field label="Published Date">
                            <Input
                              type="date"
                              value={channel.publishedDate ?? ''}
                              onChange={(e) => {
                                const channels = [...form.channels];
                                channels[index] = { ...channel, publishedDate: e.target.value };
                                setForm({ ...form, channels });
                              }}
                            />
                          </Field>
                          <Field label="Expiry Date">
                            <Input
                              type="date"
                              value={channel.expiryDate ?? ''}
                              onChange={(e) => {
                                const channels = [...form.channels];
                                channels[index] = { ...channel, expiryDate: e.target.value };
                                setForm({ ...form, channels });
                              }}
                            />
                          </Field>
                          <Field label="Remarks">
                            <Input
                              value={channel.remarks ?? ''}
                              onChange={(e) => {
                                const channels = [...form.channels];
                                channels[index] = { ...channel, remarks: e.target.value };
                                setForm({ ...form, channels });
                              }}
                            />
                          </Field>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3 rounded-xl border p-3">
              <h4 className="text-sm font-semibold">Publication & Tracking</h4>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Overall Posting Status">
                  <select
                    className="block w-full rounded-md border bg-background px-3 py-2"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    {OVERALL_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </Field>
                <Field label="Published Date">
                  <Input
                    type="date"
                    value={form.postedDate ?? ''}
                    onChange={(e) => setForm({ ...form, postedDate: e.target.value })}
                  />
                </Field>
                <Field label="Expiry Date">
                  <Input
                    type="date"
                    value={form.expiryDate ?? ''}
                    onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          </div>
          <SheetFooter className="gap-2 border-t px-4 py-3 sm:justify-between">
            <Button variant="outline" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={save.isPending || !form.requisitionId}
                onClick={() => requestSave('Draft')}
              >
                Save as Draft
              </Button>
              <Button variant="outline" disabled={!form.requisitionId} onClick={() => setPreviewOpen(true)}>
                Preview
              </Button>
              <Button
                disabled={save.isPending || !form.requisitionId}
                onClick={() => requestSave('Published')}
              >
                Publish
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent side="right" className="w-full p-0 sm:max-w-md">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>Posting Preview</SheetTitle>
          </SheetHeader>
          <div className="space-y-3 p-4 text-sm">
            <div className="text-lg font-semibold">
              {eligibleJobs.find((job) => job.id === form.requisitionId)?.title || 'Job Posting'}
            </div>
            <Detail label="Type" value={form.postingType} />
            <Detail label="Audience" value={form.audience || '—'} />
            <Detail label="Status" value={form.status} />
            {(form.postingType === 'External' || form.postingType === 'Both') && (
              <div className="space-y-2">
                <div className="font-medium">Selected platforms</div>
                {form.channels.filter((channel) => channel.selected).map((channel) => (
                  <div key={channel.platformType} className="rounded border p-2">
                    {channel.platformName}: {channel.jobPostingUrl || 'URL pending'}
                  </div>
                ))}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function detailToSave(detail: AtsJobPostingDetail): AtsJobPostingSave {
  const base = emptyChannels();
  const merged = base.map((platform) => {
    const match = detail.channels.find((channel) => channel.platformType === platform.platformType);
    if (!match) return platform;
    return {
      ...platform,
      id: match.id,
      selected: true,
      websiteUrl: match.websiteUrl ?? '',
      jobPostingUrl: match.jobPostingUrl ?? '',
      postingStatus: match.postingStatus,
      publishedDate: match.publishedDate ?? '',
      expiryDate: match.expiryDate ?? '',
      remarks: match.remarks ?? '',
      platformName: match.platformName || platform.platformName,
    };
  });
  for (const channel of detail.channels) {
    if (!merged.some((item) => item.platformType === channel.platformType && item.id === channel.id)) {
      merged.push({
        ...channel,
        selected: true,
        websiteUrl: channel.websiteUrl ?? '',
        jobPostingUrl: channel.jobPostingUrl ?? '',
        publishedDate: channel.publishedDate ?? '',
        expiryDate: channel.expiryDate ?? '',
        remarks: channel.remarks ?? '',
      });
    }
  }
  return {
    postingId: detail.id,
    requisitionId: detail.requisitionId || '',
    postingType: detail.postingType,
    audience:
      detail.postingType === 'Internal' || detail.postingType === 'Both'
        ? normalizeInternalAudience(detail.audience)
        : detail.audience,
    status: detail.status,
    postedDate: detail.postedDate ?? '',
    expiryDate: detail.expiryDate ?? '',
    allowInternalApplications: detail.allowInternalApplications,
    allowEmployeeReferrals: detail.allowEmployeeReferrals,
    notifyInApp: detail.notifyInApp,
    notifyEmail: detail.notifyEmail,
    notificationTitle: detail.notificationTitle,
    notificationMessage: detail.notificationMessage,
    internalConfigJson:
      detail.postingType === 'Internal' || detail.postingType === 'Both'
        ? audienceConfigJson(normalizeInternalAudience(detail.audience), detail.internalConfigJson)
        : detail.internalConfigJson,
    channels: merged,
  };
}

function PeopleTable({
  rows,
  empty,
}: {
  rows: { applicationId: string; name: string; email: string; stage: string; source?: string | null }[];
  empty: string;
}) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-left">
          <tr>
            {['Candidate', 'Email', 'Stage', 'Source'].map((head) => <th key={head} className="whitespace-nowrap px-3 py-2">{head}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.applicationId} className="border-t">
              <td className="px-3 py-2">{row.name}</td>
              <td className="px-3 py-2">{row.email}</td>
              <td className="px-3 py-2"><StatusBadge label={row.stage} tone={toneFor(row.stage)} /></td>
              <td className="px-3 py-2">{row.source || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap">{value}</dd>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="block text-sm">
      <span className="text-xs text-muted-foreground">{label}</span>
      <select
        className="mt-1 block min-w-[140px] rounded-md border bg-background px-3 py-2"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}
