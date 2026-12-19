import { UserRound } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  candidateOnboardingApi,
  candidateOnboardingKeys,
  type CandDocument,
  type CandInvitationDetail,
} from '@/services/hrms/candidateOnboardings';
import { employeesApi, emptyDirectoryQuery } from '@/services/hrms/employees';
import { notify } from '@/services/notification/toast.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LifecycleOpsShell } from '../components/LifecycleOpsShell';
import { dayLabel, lifecycleTone } from '../utils/status';

function textOf(value: unknown) {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function documentLabel(type: string) {
  const value = type || 'Document';
  if (/^experience\s*certificate\//i.test(value)) return 'Experience Certificate';
  if (/^education\s*certificate\//i.test(value)) return 'Education Certificate';
  return value.replace(/([a-z])([A-Z])/g, '$1 $2');
}

async function openDocument(
  invitationId: string,
  doc: CandDocument,
  disposition: 'inline' | 'attachment',
) {
  const response = await candidateOnboardingApi.documentFile(invitationId, doc.id, disposition);
  const header = response.headers['content-type'];
  const blob = new Blob([response.data], {
    type: typeof header === 'string' ? header : doc.contentType || 'application/octet-stream',
  });
  const url = URL.createObjectURL(blob);
  if (disposition === 'inline') {
    window.open(url, '_blank', 'noopener');
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return;
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = doc.fileName || 'document';
  link.click();
  URL.revokeObjectURL(url);
}

async function downloadPack(invitationId: string) {
  const response = await candidateOnboardingApi.hrPack(invitationId);
  const header = response.headers['content-type'];
  const contentType = typeof header === 'string' ? header : 'text/html';
  const blob = new Blob([response.data], { type: contentType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'OnboardingPack.html';
  link.click();
  URL.revokeObjectURL(url);
}

function useInvitationDetail(invitationId: string) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [remarks, setRemarks] = useState('');
  useEffect(() => {
    setRemarks('');
  }, [invitationId]);
  const access = useQuery({
    queryKey: [...candidateOnboardingKeys.all, 'access'],
    queryFn: candidateOnboardingApi.access,
    enabled: Boolean(invitationId),
  });
  const detail = useQuery({
    queryKey: candidateOnboardingKeys.invitation(invitationId),
    queryFn: () => candidateOnboardingApi.invitation(invitationId),
    enabled: Boolean(invitationId),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: candidateOnboardingKeys.all });

  const send = useMutation({
    mutationFn: () => candidateOnboardingApi.sendInvitation(invitationId),
    onSuccess: async () => {
      notify.success('Invitation sent');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Send failed'),
  });
  const act = useMutation({
    mutationFn: (action: 'approve' | 'reject' | 'request-correction' | 'cancel') =>
      candidateOnboardingApi.act(invitationId, action, remarks || undefined),
    onSuccess: async () => {
      notify.success('Invitation updated');
      setRemarks('');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Action failed'),
  });

  const row = detail.data;
  const profile = (row?.profile ?? {}) as Record<string, unknown>;
  const canReview =
    row && ['Submitted', 'UnderReview', 'Resubmitted', 'CorrectionRequired'].includes(row.status);
  const canSend = row ? /draft|created|pending|sent|opened/i.test(row.status) : false;

  return {
    navigate,
    remarks,
    setRemarks,
    access,
    detail,
    send,
    act,
    row,
    profile,
    canReview,
    canSend,
  };
}

function InvitationDetailBody({
  invitationId,
  stacked = false,
}: {
  invitationId: string;
  stacked?: boolean;
}) {
  const { remarks, setRemarks, access, detail, send, act, row, profile, canReview, canSend, navigate } =
    useInvitationDetail(invitationId);

  if (detail.isLoading) return <LoadingState variant="rows" />;
  if (detail.isError) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        {getErrorMessage(detail.error)}
      </p>
    );
  }
  if (!row) return null;

  const invitationCard = (
    <section className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">Invitation</p>
        <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
      </div>
      <dl className="space-y-2 text-sm">
        <Row label="Email" value={row.personalEmail} />
        <Row label="Template" value={row.templateName || '—'} />
        <Row label="Submitted" value={dayLabel(row.submittedAt)} />
        <Row label="Expires" value={dayLabel(row.expiresAt)} />
        {row.convertedEmployeeCode ? (
          <Row label="Employee ID" value={row.convertedEmployeeCode} />
        ) : null}
      </dl>
      <div className="flex flex-wrap gap-2 border-t pt-3">
        {canSend ? (
          <Button type="button" size="sm" variant="outline" disabled={send.isPending} onClick={() => send.mutate()}>
            {row.status === 'Draft' ? 'Send invitation' : 'Resend invitation'}
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            void downloadPack(invitationId).catch((error) => notify.error(error, 'Pack failed'))
          }
        >
          Download HR pack
        </Button>
        {row.status === 'Approved' && !row.convertedEmployeeGuid ? (
          <Button type="button" size="sm" onClick={() => navigate(`/ops/onboard/convert?id=${row.id}`)}>
            Convert to employee
          </Button>
        ) : null}
      </div>
      {access.data?.canReview && canReview ? (
        <div className="space-y-2 border-t pt-3">
          <Label>Remarks</Label>
          <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={act.isPending} onClick={() => act.mutate('approve')}>
              Approve
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={act.isPending}
              onClick={() => act.mutate('request-correction')}
            >
              Request correction
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={act.isPending}
              onClick={() => act.mutate('reject')}
            >
              Reject
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );

  const details = (
    <section className="space-y-4">
      <Card title="Profile">
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <Row
            label="Name"
            value={
              [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ') ||
              `${row.firstName} ${row.lastName}`
            }
          />
          <Row label="Email" value={textOf(profile.email) || row.personalEmail} />
          <Row label="Phone" value={textOf(profile.phone) || '—'} />
          <Row label="DOB" value={dayLabel(textOf(profile.dateOfBirth) || null)} />
          <Row label="Gender" value={textOf(profile.gender) || '—'} />
          <Row
            label="Address"
            value={[profile.addressLine1, profile.city, profile.state].filter(Boolean).join(', ') || '—'}
          />
        </dl>
      </Card>
      <ExperienceCard profile={profile} />
      <Card title="Documents">
        {(row.documents ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No documents.</p>
        ) : (
          <ul className="space-y-2">
            {row.documents.map((doc) => (
              <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  <strong>{documentLabel(doc.documentType)}</strong> — {doc.fileName} · {doc.status}
                </span>
                {doc.id ? (
                  <span className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void openDocument(row.id, doc, 'inline').catch((error) =>
                          notify.error(error, 'View failed'),
                        )
                      }
                    >
                      View
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void openDocument(row.id, doc, 'attachment').catch((error) =>
                          notify.error(error, 'Download failed'),
                        )
                      }
                    >
                      Download
                    </Button>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Quiz & policies">
        {(row.quizAttempts ?? []).length === 0 ? (
          <p className="mb-2 text-sm">Quiz: Not taken</p>
        ) : (
          <ul className="mb-3 divide-y rounded-lg border text-sm">
            {row.quizAttempts.map((attempt) => (
              <li key={attempt.id} className="flex justify-between px-3 py-2">
                <span>
                  Attempt {attempt.attemptNumber} · {attempt.percent}% · {attempt.score}
                </span>
                <StatusBadge
                  label={attempt.passed ? 'Passed' : 'Failed'}
                  tone={attempt.passed ? 'success' : 'warning'}
                />
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm">Policies acknowledged: {row.policyAcknowledgements?.length ?? 0}</p>
        {(row.policyAcknowledgements ?? []).map((ack) => (
          <p key={ack.id} className="text-xs text-muted-foreground">
            {ack.acceptedName} · v{ack.policyVersion} · {dayLabel(ack.acceptedAt)}
          </p>
        ))}
      </Card>
    </section>
  );

  if (stacked) {
    return (
      <div className="space-y-4">
        {invitationCard}
        {details}
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {invitationCard}
      <div className="lg:col-span-2">{details}</div>
    </div>
  );
}

export function InvitationDetailSheet({
  invitationId,
  open,
  onOpenChange,
}: {
  invitationId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const detail = useQuery({
    queryKey: candidateOnboardingKeys.invitation(invitationId ?? ''),
    queryFn: () => candidateOnboardingApi.invitation(invitationId!),
    enabled: open && Boolean(invitationId),
  });
  const row = detail.data;
  const title = row ? `${row.firstName} ${row.lastName}` : 'Candidate detail';

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={row ? `${row.personalEmail} — ${row.status}` : 'Profile, documents, quiz and policies.'}
      summary={
        <CompactSummaryCard
          icon={<UserRound className="size-5" />}
          title={title}
          subtitle={row?.templateName || row?.status || 'Invitation'}
        />
      }
      width="2xl"
      footer={
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
      }
    >
      {invitationId ? <InvitationDetailBody invitationId={invitationId} stacked /> : null}
    </CompactFormSheet>
  );
}

export function CandidateReviewPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const invitationId = params.get('id') ?? '';
  const detail = useQuery({
    queryKey: candidateOnboardingKeys.invitation(invitationId),
    queryFn: () => candidateOnboardingApi.invitation(invitationId),
    enabled: Boolean(invitationId),
  });
  const row = detail.data;

  if (!invitationId) {
    return (
      <LifecycleOpsShell title="Candidate review">
        <EmptyState
          title="Select an invitation"
          description="Open a candidate from the invitations list."
        />
        <Button type="button" onClick={() => navigate('/ops/onboard/invitations')}>
          Go to invitations
        </Button>
      </LifecycleOpsShell>
    );
  }

  return (
    <LifecycleOpsShell
      title={row ? `Review ${row.firstName} ${row.lastName}` : 'Review submission'}
      description={row ? `${row.personalEmail} — ${row.status}` : 'Profile, documents, quiz and policies.'}
      actions={
        <Button type="button" variant="outline" onClick={() => navigate('/ops/onboard/invitations')}>
          Back
        </Button>
      }
    >
      <InvitationDetailBody invitationId={invitationId} />
    </LifecycleOpsShell>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border p-4">
      <p className="mb-3 font-medium">{title}</p>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function ExperienceCard({ profile }: { profile: Record<string, unknown> }) {
  const experience = Array.isArray(profile.experience)
    ? (profile.experience as Record<string, unknown>[])
    : [];
  return (
    <Card title="Experience">
      {experience.length === 0 ? (
        <p className="text-sm text-muted-foreground">No experience recorded.</p>
      ) : (
        experience.map((item, index) => (
          <div key={index} className="mb-2 text-sm">
            <p className="font-medium">
              {textOf(item.title) || 'Role'} · {textOf(item.company) || '—'}
            </p>
            <p className="text-muted-foreground">
              {textOf(item.startDate)} – {item.isCurrent ? 'Present' : textOf(item.endDate)}
            </p>
          </div>
        ))
      )}
    </Card>
  );
}

export function CandidateConvertPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const invitationId = params.get('id') ?? '';
  const lookups = useQuery({
    queryKey: candidateOnboardingKeys.lookups,
    queryFn: candidateOnboardingApi.lookups,
  });
  const detail = useQuery({
    queryKey: candidateOnboardingKeys.invitation(invitationId),
    queryFn: () => candidateOnboardingApi.invitation(invitationId),
    enabled: Boolean(invitationId),
  });
  /** Pull Flow demo accounts (project manager / team lead) even when IsTeamLead is false. */
  const flowEmployees = useQuery({
    queryKey: ['employees', 'convert-flow-managers'],
    queryFn: async () => {
      const queries = ['flow.projectmanager', 'flow.teamlead', 'projectmanager', 'teamlead'];
      const pages = await Promise.all(
        queries.map((search) =>
          employeesApi.list({ ...emptyDirectoryQuery(), pageNumber: 1, pageSize: 20, search }),
        ),
      );
      const byId = new Map(pages.flatMap((page) => page.items).map((item) => [item.id, item]));
      return [...byId.values()];
    },
  });
  const [form, setForm] = useState({
    employeeCode: '',
    organizationId: '',
    departmentId: '',
    designationId: '',
    joinDate: new Date().toISOString().slice(0, 10),
    shiftId: '',
    workEmail: '',
    reportingManagerId: '',
  });
  const org = form.organizationId;
  const departments = useMemo(
    () => (lookups.data?.departments ?? []).filter((item) => !org || item.organizationId === org),
    [lookups.data, org],
  );
  const designations = useMemo(
    () => (lookups.data?.designations ?? []).filter((item) => !org || item.organizationId === org),
    [lookups.data, org],
  );
  const shifts = useMemo(
    () => (lookups.data?.shifts ?? []).filter((item) => !org || item.organizationId === org),
    [lookups.data, org],
  );
  const managers = useMemo(() => {
    const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9@]/g, '');
    const isFlowTestManager = (name: string, email?: string | null) => {
      const haystack = normalize(`${name} ${email ?? ''}`);
      return (
        haystack.includes('flowprojectmanager') ||
        haystack.includes('flowteamlead') ||
        haystack.includes('flowmanager') ||
        haystack.includes('projectmanager@') ||
        haystack.includes('teamlead@')
      );
    };

    const byId = new Map<string, { id: string; name: string; rank: number }>();

    for (const item of lookups.data?.managers ?? []) {
      const flow = isFlowTestManager(item.name, item.email);
      if (!item.isLead && !flow) continue;
      byId.set(item.id, {
        id: item.id,
        name: item.email ? `${item.name} (${item.email})` : item.name,
        rank: flow ? 0 : 1,
      });
    }

    for (const item of flowEmployees.data ?? []) {
      const email = item.officialEmail || '';
      if (
        !isFlowTestManager(item.fullName, email) &&
        !normalize(email).includes('projectmanager') &&
        !normalize(email).includes('teamlead')
      ) {
        continue;
      }
      byId.set(item.id, {
        id: item.id,
        name: email ? `${item.fullName} (${email})` : item.fullName,
        rank: 0,
      });
    }

    return [...byId.values()]
      .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
      .map(({ id, name }) => ({ id, name }));
  }, [flowEmployees.data, lookups.data]);
  const topMgmt = /\b(ceo|cmd|chairman|managing director)\b/i.test(
    designations.find((item) => item.id === form.designationId)?.name ?? '',
  );

  const convert = useMutation({
    mutationFn: () => {
      if (!form.organizationId || !form.departmentId || !form.designationId || !form.joinDate || !form.shiftId) {
        throw new Error('Fill every mandatory field.');
      }
      if (!form.reportingManagerId && !topMgmt) throw new Error('Select a reporting manager.');
      return candidateOnboardingApi.convert(invitationId, {
        employeeCode: form.employeeCode || null,
        organizationId: form.organizationId,
        departmentId: form.departmentId,
        designationId: form.designationId,
        joinDate: form.joinDate,
        shiftId: form.shiftId,
        workEmail: form.workEmail || null,
        reportingManagerId: form.reportingManagerId || null,
      });
    },
    onSuccess: (result) => {
      const code = result.employeeCode ? ` Employee ID ${result.employeeCode}.` : '';
      const mail = result.emailSent
        ? ' A login email was sent to the candidate.'
        : ' Login email could not be sent; use the default temporary password process.';
      notify.success(
        `${result.alreadyConverted ? 'Employee already exists.' : 'Employee created successfully.'}${code}${mail}`,
      );
      navigate(
        result.employeeId
          ? `/ops/onboard/assign-assets?employeeId=${encodeURIComponent(result.employeeId)}${
              invitationId ? `&invitationId=${encodeURIComponent(invitationId)}` : ''
            }`
          : result.employeeCode
            ? `/employees?search=${encodeURIComponent(result.employeeCode)}`
            : '/ops/onboard/invitations',
      );
    },
    onError: (error) => notify.error(error, 'Convert failed'),
  });

  const row = detail.data as CandInvitationDetail | undefined;

  return (
    <LifecycleOpsShell
      title="Convert to employee"
      description={row ? `${row.firstName} ${row.lastName} · ${row.personalEmail}` : 'Map org, role, shift and manager.'}
      actions={
        <Button
          type="button"
          variant="outline"
          onClick={() => navigate(invitationId ? `/ops/onboard/review?id=${invitationId}` : '/ops/onboard/invitations')}
        >
          Back
        </Button>
      }
    >
      {!invitationId ? <EmptyState title="Missing invitation" /> : null}
      {detail.isLoading || lookups.isLoading ? <LoadingState variant="rows" /> : null}
      {row?.status !== 'Approved' && row ? (
        <p className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          Convert is available after the submission is approved. Current status: {row.status}.
        </p>
      ) : null}
      <div className="grid max-w-2xl gap-3 rounded-lg border p-4">
        <Field label="Employee code (optional)">
          <Input
            value={form.employeeCode}
            onChange={(e) => setForm((c) => ({ ...c, employeeCode: e.target.value }))}
          />
        </Field>
        <Lookup
          label="Company"
          value={form.organizationId}
          onChange={(organizationId) =>
            setForm((c) => ({
              ...c,
              organizationId,
              departmentId: '',
              designationId: '',
              shiftId: '',
            }))
          }
          options={(lookups.data?.companies ?? []).map((item) => ({
            id: item.id,
            name: item.code ? `${item.name} (${item.code})` : item.name,
          }))}
        />
        <Lookup
          label="Department"
          value={form.departmentId}
          onChange={(departmentId) => setForm((c) => ({ ...c, departmentId }))}
          options={departments}
        />
        <Lookup
          label="Designation"
          value={form.designationId}
          onChange={(designationId) => setForm((c) => ({ ...c, designationId }))}
          options={designations}
        />
        <Lookup
          label="Shift"
          value={form.shiftId}
          onChange={(shiftId) => setForm((c) => ({ ...c, shiftId }))}
          options={shifts}
        />
        <Field label="Join date">
          <Input
            type="date"
            value={form.joinDate}
            onChange={(e) => setForm((c) => ({ ...c, joinDate: e.target.value }))}
          />
        </Field>
        <Field label="Work email (optional)">
          <Input
            type="email"
            value={form.workEmail}
            onChange={(e) => setForm((c) => ({ ...c, workEmail: e.target.value }))}
          />
        </Field>
        {!topMgmt ? (
          <Lookup
            label="Reporting manager"
            value={form.reportingManagerId}
            onChange={(reportingManagerId) => setForm((c) => ({ ...c, reportingManagerId }))}
            options={managers}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Top management — reporting manager is optional.</p>
        )}
        <Button
          type="button"
          disabled={convert.isPending || row?.status !== 'Approved' || Boolean(row?.convertedEmployeeGuid)}
          onClick={() => convert.mutate()}
        >
          {convert.isPending ? 'Converting…' : 'Create employee'}
        </Button>
        <p className="text-xs text-muted-foreground">
          Uses <code>/api/v1/candidate-onboardings/{'{id}'}/convert</code>. After convert, open the employee
          directory. <Link to="/ops/onboard/invitations">Invitations</Link>
        </p>
      </div>
    </LifecycleOpsShell>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Lookup({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { id: string; name: string }[];
}) {
  return (
    <Field label={label}>
      <Select value={value || '__none'} onValueChange={(next) => onChange(next === '__none' ? '' : next)}>
        <SelectTrigger>
          <SelectValue placeholder="Select" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__none">Select…</SelectItem>
          {options.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function CandidateFlowPage() {
  const [params] = useSearchParams();
  if (params.get('id')) return <CandidateReviewPage />;
  return (
    <LifecycleOpsShell title="Candidate onboarding flow">
      <p className="text-sm text-muted-foreground">
        Open an invitation to review profile, documents, quiz attempts, download the HR pack, approve, and
        convert.
      </p>
      <Button type="button" asChild>
        <Link to="/ops/onboard/invitations">Go to invitations</Link>
      </Button>
    </LifecycleOpsShell>
  );
}

export function ScreeningPage() {
  return <CandidateFlowPage />;
}
