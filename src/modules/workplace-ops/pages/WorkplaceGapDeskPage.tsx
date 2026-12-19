import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { MetricCard, type MetricTone } from '@/components/common/MetricCard';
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
import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import { lifecycleTone } from '@/modules/lifecycle-ops/utils/status';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { workplaceApi, workplaceKeys, type NamedRow } from '@/services/hrms/workplace';
import { notify } from '@/services/notification/toast.service';

export type GapSection =
  | 'overtime-approvals'
  | 'incentive-approvals'
  | 'loan-approvals'
  | 'team-training'
  | 'interviews'
  | 'offers'
  | 'candidate-documents'
  | 'knowledge-base'
  | 'survey-results'
  | 'helpdesk-reports'
  | 'sms-templates'
  | 'payroll-policy'
  | 'statutory-rules'
  | 'biometric-devices'
  | 'approval-workflows'
  | 'integrations'
  | 'payroll-profiles'
  | 'payroll-security'
  | 'payroll-calendar'
  | 'allowances'
  | 'deductions';

const META: Record<GapSection, { title: string; description: string }> = {
  'overtime-approvals': { title: 'Overtime Approvals', description: 'Approve team overtime requests.' },
  'incentive-approvals': { title: 'Incentive Approval', description: 'Approve pending bonuses.' },
  'loan-approvals': { title: 'Loan Approvals', description: 'Approve employee loan requests.' },
  'team-training': { title: 'Team Training', description: 'Assign programs to employees.' },
  interviews: { title: 'Interviews', description: 'Schedule candidate interviews.' },
  offers: { title: 'Offers', description: 'Issue offer letters.' },
  'candidate-documents': { title: 'Candidate Documents', description: 'Track candidate paperwork.' },
  'knowledge-base': { title: 'Knowledge Base', description: 'Published help articles.' },
  'survey-results': { title: 'Engagement Results', description: 'Response counts per survey.' },
  'helpdesk-reports': { title: 'Help Desk Reports', description: 'Ticket counts by status.' },
  'sms-templates': { title: 'SMS Templates', description: 'Message templates for notifications.' },
  'payroll-policy': { title: 'Payroll Policy', description: 'Pay frequency and policy masters.' },
  'statutory-rules': { title: 'Statutory Rules', description: 'PF / ESI and other statutory rules.' },
  'biometric-devices': { title: 'Biometric Devices', description: 'Registered attendance devices.' },
  'approval-workflows': { title: 'Approval Workflow', description: 'Named approval chains by entity.' },
  integrations: { title: 'Integrations', description: 'Connected providers (no secrets stored here).' },
  'payroll-profiles': { title: 'Employee Profiles', description: 'Payroll readiness per employee.' },
  'payroll-security': { title: 'Payroll Security', description: 'Whether a payroll lock is configured. Keys are not shown or reset here.' },
  'payroll-calendar': { title: 'Payroll Calendar', description: 'Work calendars used with shifts.' },
  allowances: { title: 'Allowances', description: 'Earning components from the payroll component table.' },
  deductions: { title: 'Deductions', description: 'Deduction components from the payroll component table.' },
};

export default function WorkplaceGapDeskPage({ section }: { section: GapSection }) {
  const meta = META[section];
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [extra, setExtra] = useState('');
  const [reason] = useState('');

  const lookups = useQuery({ queryKey: [...workplaceKeys.all, 'lookups'], queryFn: workplaceApi.lookups });
  const candidates = useQuery({
    queryKey: [...workplaceKeys.all, 'candidates'],
    queryFn: workplaceApi.candidates,
    enabled: ['interviews', 'offers', 'candidate-documents'].includes(section),
  });
  const overtime = useQuery({
    queryKey: [...workplaceKeys.all, 'ot-approvals'],
    queryFn: () => workplaceApi.overtime(true),
    enabled: section === 'overtime-approvals',
  });
  const incentives = useQuery({
    queryKey: [...workplaceKeys.all, 'incentives'],
    queryFn: () => workplaceApi.incentives(true),
    enabled: section === 'incentive-approvals',
  });
  const loans = useQuery({
    queryKey: [...workplaceKeys.all, 'loan-approvals'],
    queryFn: () => workplaceApi.loans(true),
    enabled: section === 'loan-approvals',
  });
  const training = useQuery({
    queryKey: [...workplaceKeys.all, 'training-admin'],
    queryFn: workplaceApi.training,
    enabled: section === 'team-training',
  });
  const interviews = useQuery({
    queryKey: [...workplaceKeys.all, 'interviews'],
    queryFn: workplaceApi.interviews,
    enabled: section === 'interviews',
  });
  const offers = useQuery({
    queryKey: [...workplaceKeys.all, 'offers'],
    queryFn: workplaceApi.offers,
    enabled: section === 'offers',
  });
  const documents = useQuery({
    queryKey: [...workplaceKeys.all, 'cand-docs'],
    queryFn: workplaceApi.candidateDocuments,
    enabled: section === 'candidate-documents',
  });
  const knowledge = useQuery({
    queryKey: [...workplaceKeys.all, 'kb'],
    queryFn: workplaceApi.knowledgeBase,
    enabled: section === 'knowledge-base',
  });
  const surveyResults = useQuery({
    queryKey: [...workplaceKeys.all, 'survey-results'],
    queryFn: workplaceApi.surveyResults,
    enabled: section === 'survey-results',
  });
  const helpdeskReports = useQuery({
    queryKey: [...workplaceKeys.all, 'hd-reports'],
    queryFn: workplaceApi.helpdeskReports,
    enabled: section === 'helpdesk-reports',
  });
  const sms = useQuery({
    queryKey: [...workplaceKeys.all, 'sms'],
    queryFn: workplaceApi.smsTemplates,
    enabled: section === 'sms-templates',
  });
  const policies = useQuery({
    queryKey: [...workplaceKeys.all, 'pay-policy'],
    queryFn: workplaceApi.payrollPolicies,
    enabled: section === 'payroll-policy',
  });
  const statutory = useQuery({
    queryKey: [...workplaceKeys.all, 'statutory'],
    queryFn: workplaceApi.statutoryRules,
    enabled: section === 'statutory-rules',
  });
  const devices = useQuery({
    queryKey: [...workplaceKeys.all, 'bio-devices'],
    queryFn: workplaceApi.biometricDevices,
    enabled: section === 'biometric-devices',
  });
  const workflows = useQuery({
    queryKey: [...workplaceKeys.all, 'workflows'],
    queryFn: workplaceApi.approvalWorkflows,
    enabled: section === 'approval-workflows',
  });
  const integrations = useQuery({
    queryKey: [...workplaceKeys.all, 'integrations'],
    queryFn: workplaceApi.integrations,
    enabled: section === 'integrations',
  });
  const profiles = useQuery({
    queryKey: [...workplaceKeys.all, 'pay-profiles'],
    queryFn: workplaceApi.payrollProfiles,
    enabled: section === 'payroll-profiles',
  });
  const security = useQuery({
    queryKey: [...workplaceKeys.all, 'pay-security'],
    queryFn: workplaceApi.payrollSecurity,
    enabled: section === 'payroll-security',
  });
  const calendars = useQuery({
    queryKey: [...workplaceKeys.all, 'calendars'],
    queryFn: workplaceApi.workCalendars,
    enabled: section === 'payroll-calendar',
  });
  const allowances = useQuery({
    queryKey: [...workplaceKeys.all, 'allowances'],
    queryFn: () => workplaceApi.payComponents('Allowance'),
    enabled: section === 'allowances',
  });
  const deductions = useQuery({
    queryKey: [...workplaceKeys.all, 'deductions'],
    queryFn: () => workplaceApi.payComponents('Deduction'),
    enabled: section === 'deductions',
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
  const canCreate = [
    'interviews',
    'offers',
    'candidate-documents',
    'knowledge-base',
    'sms-templates',
    'payroll-policy',
    'statutory-rules',
    'team-training',
    'biometric-devices',
    'approval-workflows',
    'integrations',
    'payroll-calendar',
    'allowances',
    'deductions',
  ].includes(section);

  const decide = useMutation({
    mutationFn: async ({ id, approve }: { id: string; approve: boolean }) => {
      if (section === 'overtime-approvals')
        return approve ? workplaceApi.approveOvertime(id) : workplaceApi.rejectOvertime(id, reason || 'Rejected');
      if (section === 'incentive-approvals')
        return approve ? workplaceApi.approveIncentive(id) : workplaceApi.rejectIncentive(id, reason || 'Rejected');
      return approve ? workplaceApi.approveLoan(id) : workplaceApi.rejectLoan(id, reason || 'Rejected');
    },
    onSuccess: async () => {
      notify.success('Updated');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Update failed'),
  });

  const create = useMutation({
    mutationFn: async () => {
      if (section === 'interviews')
        return workplaceApi.createInterview({ candidateId: extra, scheduledDate: title, interviewType: body || 'Technical' });
      if (section === 'offers')
        return workplaceApi.createOffer({ candidateId: extra, offeredSalary: Number(title || 0) });
      if (section === 'candidate-documents')
        return workplaceApi.createCandidateDocument({ candidateId: extra, documentType: title || 'Resume', documentName: body });
      if (section === 'knowledge-base')
        return workplaceApi.saveKnowledge({ title, category: extra || 'General', content: body });
      if (section === 'sms-templates') return workplaceApi.saveSms({ code: extra, name: title, body });
      if (section === 'payroll-policy') return workplaceApi.savePayrollPolicy({ code: extra, name: title });
      if (section === 'statutory-rules') return workplaceApi.saveStatutoryRule({ ruleCode: extra, name: title, ruleType: body || 'PF' });
      if (section === 'biometric-devices')
        return workplaceApi.saveBiometricDevice({ deviceName: title, deviceCode: extra, vendor: body || 'Generic' });
      if (section === 'approval-workflows')
        return workplaceApi.saveApprovalWorkflow({ name: title, entityType: extra || 'Leave', description: body });
      if (section === 'integrations')
        return workplaceApi.saveIntegration({ name: title, integrationType: extra || 'Generic', provider: body });
      if (section === 'payroll-calendar') return workplaceApi.saveWorkCalendar({ name: title, location: extra });
      if (section === 'allowances')
        return workplaceApi.savePayComponent({ name: title, code: extra, componentType: 'Allowance' });
      if (section === 'deductions')
        return workplaceApi.savePayComponent({ name: title, code: extra, componentType: 'Deduction' });
      if (section === 'team-training') return workplaceApi.assignTraining(title, extra);
      throw new Error('Nothing to save.');
    },
    onSuccess: async () => {
      notify.success('Saved');
      setFormOpen(false);
      setTitle('');
      setBody('');
      setExtra('');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });

  return (
    <LifecycleOpsShell
      title={meta.title}
      description={meta.description}
      actions={
        canCreate ? (
          <Button type="button" onClick={() => setFormOpen(true)}>
            <Plus />
            Add
          </Button>
        ) : null
      }
    >
      {section === 'helpdesk-reports' && helpdeskReports.data ? (
        <div className="grid gap-3 sm:grid-cols-4">
          <Kpi label="Open" value={helpdeskReports.data.open} toneIndex={0} />
          <Kpi label="In progress" value={helpdeskReports.data.inProgress} toneIndex={1} />
          <Kpi label="Resolved" value={helpdeskReports.data.resolved} toneIndex={2} />
          <Kpi label="Closed" value={helpdeskReports.data.closed} toneIndex={3} />
        </div>
      ) : null}

      {section === 'overtime-approvals' ? (
        <ApprovalRows
          loading={overtime.isLoading}
          error={overtime.error}
          items={overtime.data?.items ?? []}
          title={(row) => `${row.employeeName} · ${row.attendanceDate}`}
          detail={(row) => `${row.requestedHours} hrs · ${row.reason}`}
          status={(row) => row.status}
          onDecide={(id, approve) => decide.mutate({ id, approve })}
        />
      ) : null}
      {section === 'loan-approvals' ? (
        <ApprovalRows
          loading={loans.isLoading}
          error={loans.error}
          items={loans.data?.items ?? []}
          title={(row) => `${row.employeeName} · ${row.loanType}`}
          detail={(row) => `₹ ${row.principalAmount.toLocaleString('en-IN')}`}
          status={(row) => row.status}
          onDecide={(id, approve) => decide.mutate({ id, approve })}
        />
      ) : null}
      {section === 'incentive-approvals' ? (
        <ApprovalRows
          loading={incentives.isLoading}
          error={incentives.error}
          items={(incentives.data?.items ?? []) as NamedRow[]}
          title={(row) => `${String(row.employeeName ?? '')} · ${String(row.bonusType ?? '')}`}
          detail={(row) => `₹ ${Number(row.amount ?? 0).toLocaleString('en-IN')}`}
          status={(row) => String(row.status ?? '')}
          onDecide={(id, approve) => decide.mutate({ id, approve })}
        />
      ) : null}

      {section === 'team-training' ? (
        <SimpleRows
          loading={training.isLoading}
          error={training.error}
          items={training.data?.items ?? []}
          title={(row) => `${row.title} · ${row.code}`}
          detail={(row) => row.trainingType}
          status={(row) => row.status}
        />
      ) : null}
      {section === 'interviews' ? (
        <SimpleRows
          loading={interviews.isLoading}
          error={interviews.error}
          items={(interviews.data?.items ?? []) as NamedRow[]}
          title={(row) => String(row.candidateName ?? '')}
          detail={(row) => `${String(row.interviewType ?? '')} · ${String(row.scheduledDate ?? '')}`}
          status={(row) => String(row.status ?? '')}
        />
      ) : null}
      {section === 'offers' ? (
        <SimpleRows
          loading={offers.isLoading}
          error={offers.error}
          items={(offers.data?.items ?? []) as NamedRow[]}
          title={(row) => `${String(row.offerNumber ?? '')} · ${String(row.candidateName ?? '')}`}
          detail={(row) => `₹ ${Number(row.offeredSalary ?? 0).toLocaleString('en-IN')}`}
          status={(row) => String(row.status ?? '')}
        />
      ) : null}
      {section === 'candidate-documents' ? (
        <SimpleRows
          loading={documents.isLoading}
          error={documents.error}
          items={(documents.data?.items ?? []) as NamedRow[]}
          title={(row) => `${String(row.candidateName ?? '')} · ${String(row.documentType ?? '')}`}
          detail={(row) => String(row.documentName ?? '—')}
          status={(row) => String(row.status ?? '')}
        />
      ) : null}
      {section === 'knowledge-base' ? (
        <SimpleRows
          loading={knowledge.isLoading}
          error={knowledge.error}
          items={(knowledge.data?.items ?? []) as NamedRow[]}
          title={(row) => String(row.title ?? '')}
          detail={(row) => String(row.category ?? '')}
          status={(row) => String(row.status ?? '')}
        />
      ) : null}
      {section === 'survey-results' ? (
        <SimpleRows
          loading={surveyResults.isLoading}
          error={surveyResults.error}
          items={(surveyResults.data?.items ?? []) as NamedRow[]}
          title={(row) => String(row.title ?? '')}
          detail={(row) => `${Number(row.responses ?? 0)} responses`}
          status={(row) => String(row.status ?? '')}
        />
      ) : null}
      {section === 'sms-templates' ? (
        <SimpleRows
          loading={sms.isLoading}
          error={sms.error}
          items={(sms.data?.items ?? []) as NamedRow[]}
          title={(row) => String(row.name ?? '')}
          detail={(row) => String(row.body ?? '')}
          status={(row) => (row.isActive ? 'Active' : 'Inactive')}
        />
      ) : null}
      {section === 'payroll-policy' ? (
        <SimpleRows
          loading={policies.isLoading}
          error={policies.error}
          items={(policies.data?.items ?? []) as NamedRow[]}
          title={(row) => `${String(row.code ?? '')} · ${String(row.name ?? '')}`}
          detail={(row) => String(row.payFrequency ?? '')}
          status={(row) => (row.isActive ? 'Active' : 'Inactive')}
        />
      ) : null}
      {section === 'statutory-rules' ? (
        <SimpleRows
          loading={statutory.isLoading}
          error={statutory.error}
          items={(statutory.data?.items ?? []) as NamedRow[]}
          title={(row) => `${String(row.ruleCode ?? '')} · ${String(row.name ?? '')}`}
          detail={(row) => String(row.ruleType ?? '')}
          status={() => 'Active'}
        />
      ) : null}
      {section === 'biometric-devices' ? (
        <SimpleRows
          loading={devices.isLoading}
          error={devices.error}
          items={(devices.data?.items ?? []) as NamedRow[]}
          title={(row) => `${String(row.deviceName ?? '')} · ${String(row.deviceCode ?? '')}`}
          detail={(row) => `${String(row.vendor ?? '')}${row.location ? ` · ${String(row.location)}` : ''}`}
          status={(row) => String(row.status ?? '')}
        />
      ) : null}
      {section === 'approval-workflows' ? (
        <SimpleRows
          loading={workflows.isLoading}
          error={workflows.error}
          items={(workflows.data?.items ?? []) as NamedRow[]}
          title={(row) => String(row.name ?? '')}
          detail={(row) => `${String(row.entityType ?? '')} · ${Number(row.steps ?? 0)} steps`}
          status={(row) => (row.isActive ? 'Active' : 'Inactive')}
        />
      ) : null}
      {section === 'integrations' ? (
        <SimpleRows
          loading={integrations.isLoading}
          error={integrations.error}
          items={(integrations.data?.items ?? []) as NamedRow[]}
          title={(row) => String(row.name ?? '')}
          detail={(row) => `${String(row.integrationType ?? '')}${row.provider ? ` · ${String(row.provider)}` : ''}`}
          status={(row) => (row.isActive ? 'Active' : 'Inactive')}
        />
      ) : null}
      {section === 'payroll-profiles' ? (
        <SimpleRows
          loading={profiles.isLoading}
          error={profiles.error}
          items={(profiles.data?.items ?? []) as NamedRow[]}
          title={(row) => String(row.employeeName ?? '')}
          detail={(row) => `${String(row.currencyCode ?? '')}${row.policyName ? ` · ${String(row.policyName)}` : ''}`}
          status={(row) => String(row.readinessStatus ?? '')}
        />
      ) : null}
      {section === 'payroll-security' && security.data ? (
        <div className="rounded-lg border px-4 py-4">
          <p className="text-sm font-medium">
            {security.data.configured ? 'Payroll lock is configured for this company.' : 'Payroll lock is not configured.'}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {security.data.lastModified
              ? `Last change ${new Date(security.data.lastModified).toLocaleString()}`
              : 'No security row yet. Password and key reset stay in the old payroll unlock flow.'}
          </p>
        </div>
      ) : null}
      {section === 'payroll-calendar' ? (
        <SimpleRows
          loading={calendars.isLoading}
          error={calendars.error}
          items={(calendars.data?.items ?? []) as NamedRow[]}
          title={(row) => String(row.name ?? '')}
          detail={(row) =>
            `${String(row.effectiveFrom ?? '')} – ${String(row.effectiveTo ?? '')}${row.location ? ` · ${String(row.location)}` : ''}`
          }
          status={(row) => (row.isActive ? 'Active' : 'Inactive')}
        />
      ) : null}
      {section === 'allowances' ? (
        <SimpleRows
          loading={allowances.isLoading}
          error={allowances.error}
          items={(allowances.data?.items ?? []) as NamedRow[]}
          title={(row) => `${String(row.code ?? '')} · ${String(row.name ?? '')}`}
          detail={(row) => String(row.componentType ?? 'Allowance')}
          status={(row) => (row.isActive ? 'Active' : 'Inactive')}
        />
      ) : null}
      {section === 'deductions' ? (
        <SimpleRows
          loading={deductions.isLoading}
          error={deductions.error}
          items={(deductions.data?.items ?? []) as NamedRow[]}
          title={(row) => `${String(row.code ?? '')} · ${String(row.name ?? '')}`}
          detail={(row) => String(row.componentType ?? 'Deduction')}
          status={(row) => (row.isActive ? 'Active' : 'Inactive')}
        />
      ) : null}

      <CompactFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Add"
        width="lg"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={create.isPending} onClick={() => create.mutate()}>
              Save
            </Button>
          </>
        }
      >
          <div className="grid gap-3">
            {['interviews', 'offers', 'candidate-documents', 'team-training'].includes(section) ? (
              <Field label={section === 'team-training' ? 'Employee' : 'Candidate'}>
                <Select value={extra || '__none'} onValueChange={(value) => setExtra(value === '__none' ? '' : value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Select…</SelectItem>
                    {(section === 'team-training'
                      ? lookups.data?.employees ?? []
                      : candidates.data?.items ?? []
                    ).map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : null}
            {section === 'team-training' ? (
              <Field label="Program">
                <Select value={title || '__none'} onValueChange={(value) => setTitle(value === '__none' ? '' : value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Select…</SelectItem>
                    {(training.data?.items ?? []).map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : (
              <Field
                label={
                  section === 'interviews'
                    ? 'Date & time'
                    : section === 'offers'
                      ? 'Salary'
                      : section === 'candidate-documents'
                        ? 'Document type'
                        : 'Title / name'
                }
              >
                <Input
                  type={section === 'interviews' ? 'datetime-local' : section === 'offers' ? 'number' : 'text'}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Field>
            )}
            {section !== 'team-training' && section !== 'offers' && section !== 'payroll-policy' ? (
              <Field label={section === 'statutory-rules' ? 'Rule type' : 'Details'}>
                <Textarea value={body} onChange={(e) => setBody(e.target.value)} />
              </Field>
            ) : null}
            {[
              'knowledge-base',
              'sms-templates',
              'payroll-policy',
              'statutory-rules',
              'biometric-devices',
              'approval-workflows',
              'integrations',
              'payroll-calendar',
              'allowances',
              'deductions',
            ].includes(section) ? (
              <Field
                label={
                  section === 'approval-workflows'
                    ? 'Entity type'
                    : section === 'integrations'
                      ? 'Integration type'
                      : section === 'payroll-calendar'
                        ? 'Location'
                        : 'Code / category'
                }
              >
                <Input value={extra} onChange={(e) => setExtra(e.target.value)} />
              </Field>
            ) : null}
          </div>
      </CompactFormSheet>
    </LifecycleOpsShell>
  );
}

const KPI_TONE_CYCLE: MetricTone[] = ['info', 'violet', 'warning', 'success'];

function Kpi({ label, value, toneIndex = 0 }: { label: string; value?: number; toneIndex?: number }) {
  return (
    <MetricCard
      label={label}
      value={value ?? '—'}
      tone={KPI_TONE_CYCLE[toneIndex % KPI_TONE_CYCLE.length]}
    />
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

function SimpleRows<T extends { id: string }>({
  loading,
  error,
  items,
  title,
  detail,
  status,
}: {
  loading: boolean;
  error: unknown;
  items: T[];
  title: (row: T) => string;
  detail: (row: T) => string;
  status: (row: T) => string;
}) {
  if (loading) return <LoadingState variant="rows" />;
  if (error) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        {getErrorMessage(error)}
      </p>
    );
  }
  if (items.length === 0) return <EmptyState title="Nothing here yet." />;
  return (
    <ul className="divide-y rounded-lg border">
      {items.map((row) => (
        <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="font-medium">{title(row)}</p>
            <p className="text-sm text-muted-foreground">{detail(row)}</p>
          </div>
          <StatusBadge label={status(row)} tone={lifecycleTone(status(row))} />
        </li>
      ))}
    </ul>
  );
}

function ApprovalRows<T extends { id: string }>({
  loading,
  error,
  items,
  title,
  detail,
  status,
  onDecide,
}: {
  loading: boolean;
  error: unknown;
  items: T[];
  title: (row: T) => string;
  detail: (row: T) => string;
  status: (row: T) => string;
  onDecide: (id: string, approve: boolean) => void;
}) {
  if (loading) return <LoadingState variant="rows" />;
  if (error) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        {getErrorMessage(error)}
      </p>
    );
  }
  if (items.length === 0) return <EmptyState title="Nothing pending." />;
  return (
    <ul className="divide-y rounded-lg border">
      {items.map((row) => (
        <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="font-medium">{title(row)}</p>
            <p className="text-sm text-muted-foreground">{detail(row)}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge label={status(row)} tone={lifecycleTone(status(row))} />
            <Button type="button" size="sm" onClick={() => onDecide(row.id, true)}>
              Approve
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => onDecide(row.id, false)}>
              Reject
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
