import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { MetricCard, type MetricTone } from '@/components/common/MetricCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { workplaceApi, workplaceKeys } from '@/services/hrms/workplace';
import { notify } from '@/services/notification/toast.service';

export type WorkplaceSection =
  | 'expense-approvals'
  | 'helpdesk'
  | 'announcements'
  | 'training'
  | 'performance'
  | 'surveys'
  | 'jobs'
  | 'candidates'
  | 'rosters'
  | 'lookup-values'
  | 'reports';

const META: Record<WorkplaceSection, { title: string; description: string }> = {
  'expense-approvals': { title: 'Expense Approvals', description: 'Approve or reject pending claims.' },
  helpdesk: { title: 'Help Desk Tickets', description: 'All employee support tickets.' },
  announcements: { title: 'Announcements', description: 'Company-wide notices.' },
  training: { title: 'Training Programs', description: 'Create and publish training.' },
  performance: { title: 'Team Performance', description: 'Goals across your team.' },
  surveys: { title: 'Manage Surveys', description: 'Engagement surveys.' },
  jobs: { title: 'Job Requisitions', description: 'Open roles.' },
  candidates: { title: 'Candidates', description: 'Applicants against open roles.' },
  rosters: { title: 'Rosters', description: 'Daily shift assignments.' },
  'lookup-values': { title: 'Lookup Values', description: 'Values under each lookup category.' },
  reports: { title: 'Reports', description: 'Workforce snapshot from live modules.' },
};

export default function WorkplaceDeskPage({ section }: { section: WorkplaceSection }) {
  const meta = META[section];
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [reason, setReason] = useState('');
  const [decisionId, setDecisionId] = useState<string | null>(null);
  const [extra, setExtra] = useState('');

  const lookups = useQuery({ queryKey: [...workplaceKeys.all, 'lookups'], queryFn: workplaceApi.lookups });
  const expenses = useQuery({
    queryKey: [...workplaceKeys.all, 'expense-approvals'],
    queryFn: () => workplaceApi.expenses(true),
    enabled: section === 'expense-approvals',
  });
  const tickets = useQuery({
    queryKey: [...workplaceKeys.all, 'tickets-all'],
    queryFn: () => workplaceApi.tickets(true),
    enabled: section === 'helpdesk',
  });
  const announcements = useQuery({
    queryKey: [...workplaceKeys.all, 'announcements'],
    queryFn: () => workplaceApi.announcements({ publishedOnly: false, pageSize: 200 }),
    enabled: section === 'announcements',
  });
  const training = useQuery({
    queryKey: [...workplaceKeys.all, 'training-admin'],
    queryFn: workplaceApi.training,
    enabled: section === 'training',
  });
  const goals = useQuery({
    queryKey: [...workplaceKeys.all, 'goals-team'],
    queryFn: () => workplaceApi.goals(true),
    enabled: section === 'performance',
  });
  const surveys = useQuery({
    queryKey: [...workplaceKeys.all, 'surveys-admin'],
    queryFn: workplaceApi.surveys,
    enabled: section === 'surveys',
  });
  const jobs = useQuery({
    queryKey: [...workplaceKeys.all, 'jobs'],
    queryFn: workplaceApi.jobs,
    enabled: section === 'jobs' || section === 'candidates',
  });
  const candidates = useQuery({
    queryKey: [...workplaceKeys.all, 'candidates'],
    queryFn: workplaceApi.candidates,
    enabled: section === 'candidates',
  });
  const rosters = useQuery({
    queryKey: [...workplaceKeys.all, 'rosters'],
    queryFn: workplaceApi.rosters,
    enabled: section === 'rosters',
  });
  const values = useQuery({
    queryKey: [...workplaceKeys.all, 'lookup-values'],
    queryFn: () => workplaceApi.lookupValues(),
    enabled: section === 'lookup-values',
  });
  const reports = useQuery({
    queryKey: [...workplaceKeys.all, 'reports'],
    queryFn: workplaceApi.reports,
    enabled: section === 'reports',
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: workplaceKeys.all });

  const approve = useMutation({
    mutationFn: (id: string) => workplaceApi.approveExpense(id),
    onSuccess: async () => {
      notify.success('Approved');
      setDecisionId(null);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Approve failed'),
  });
  const reject = useMutation({
    mutationFn: (id: string) => workplaceApi.rejectExpense(id, reason || 'Rejected'),
    onSuccess: async () => {
      notify.success('Rejected');
      setDecisionId(null);
      setReason('');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Reject failed'),
  });
  const create = useMutation({
    mutationFn: async () => {
      if (section === 'announcements')
        return workplaceApi.saveAnnouncement(null, {
          title,
          body,
          isPinned: false,
          status: 'Published',
          audienceType: 'All',
        });
      if (section === 'training') return workplaceApi.createTraining({ title, startDate: extra || new Date().toISOString().slice(0, 10) });
      if (section === 'surveys') return workplaceApi.createSurvey({ title, description: body });
      if (section === 'jobs') return workplaceApi.createJob({ title, openings: Number(extra || 1) });
      if (section === 'candidates')
        return workplaceApi.createCandidate({ firstName: title, lastName: body, email: extra, jobId: reason || undefined });
      if (section === 'rosters')
        return workplaceApi.saveRoster({ employeeId: extra, rosterDate: title, shiftId: reason || undefined, isWeekOff: false });
      if (section === 'lookup-values')
        return workplaceApi.saveLookupValue(null, { categoryId: extra, code: title, name: body, displayOrder: 0, isActive: true });
      if (section === 'helpdesk' && extra)
        return workplaceApi.setTicketStatus(extra, title || 'InProgress');
      throw new Error('Nothing to save.');
    },
    onSuccess: async () => {
      notify.success('Saved');
      setFormOpen(false);
      setTitle('');
      setBody('');
      setExtra('');
      setReason('');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });

  const canCreate = ['announcements', 'training', 'surveys', 'jobs', 'candidates', 'rosters', 'lookup-values'].includes(
    section,
  );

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
      {section === 'reports' && reports.data ? (
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <Kpi label="Employees" value={reports.data.employees} toneIndex={0} />
          <Kpi label="Pending expenses" value={reports.data.pendingExpenses} toneIndex={1} />
          <Kpi label="Open tickets" value={reports.data.openTickets} toneIndex={2} />
          <Kpi label="Open jobs" value={reports.data.openJobs} toneIndex={3} />
          <Kpi label="Surveys" value={reports.data.activeSurveys} toneIndex={4} />
          <Kpi label="Training" value={reports.data.trainingPrograms} toneIndex={5} />
        </div>
      ) : null}

      {section === 'expense-approvals' ? (
        <Rows
          loading={expenses.isLoading}
          error={expenses.error}
          empty="No pending claims."
          items={expenses.data?.items ?? []}
          id={(row) => row.id}
          title={(row) => `${row.claimNumber} · ${row.employeeName}`}
          detail={(row) => `₹ ${row.amount.toLocaleString('en-IN')} · ${row.categoryName}`}
          status={(row) => row.status}
          action={(row) => (
            <div className="flex gap-2">
              <Button type="button" size="sm" onClick={() => approve.mutate(row.id)}>
                Approve
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setDecisionId(row.id);
                  setReason('');
                }}
              >
                Reject
              </Button>
            </div>
          )}
        />
      ) : null}

      {section === 'helpdesk' ? (
        <Rows
          loading={tickets.isLoading}
          error={tickets.error}
          empty="No tickets."
          items={tickets.data?.items ?? []}
          id={(row) => row.id}
          title={(row) => `${row.ticketNumber} · ${row.subject}`}
          detail={(row) => `${row.employeeName} · ${row.category} · ${row.priority}`}
          status={(row) => row.status}
          action={(row) => (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setExtra(row.id);
                setTitle('Resolved');
                setFormOpen(true);
              }}
            >
              Update
            </Button>
          )}
        />
      ) : null}

      {section === 'announcements' ? (
        <Rows
          loading={announcements.isLoading}
          error={announcements.error}
          empty="No announcements."
          items={announcements.data?.items ?? []}
          id={(row) => row.id}
          title={(row) => row.title}
          detail={(row) => row.body}
          status={(row) => row.status || (row.isActive ? 'Published' : 'Draft')}
        />
      ) : null}

      {section === 'training' ? (
        <Rows
          loading={training.isLoading}
          error={training.error}
          empty="No programs."
          items={training.data?.items ?? []}
          id={(row) => row.id}
          title={(row) => `${row.title} · ${row.code}`}
          detail={(row) => `${row.trainingType} · ${row.startDate}`}
          status={(row) => row.status}
        />
      ) : null}

      {section === 'performance' ? (
        <Rows
          loading={goals.isLoading}
          error={goals.error}
          empty="No team goals."
          items={goals.data?.items ?? []}
          id={(row) => row.id}
          title={(row) => `${row.employeeName} · ${row.title}`}
          detail={(row) => `${row.progressPercent}% · Due ${row.targetDate}`}
          status={(row) => row.status}
        />
      ) : null}

      {section === 'surveys' ? (
        <Rows
          loading={surveys.isLoading}
          error={surveys.error}
          empty="No surveys."
          items={surveys.data?.items ?? []}
          id={(row) => row.id}
          title={(row) => row.title}
          detail={(row) => row.description || '—'}
          status={(row) => row.status}
        />
      ) : null}

      {section === 'jobs' ? (
        <Rows
          loading={jobs.isLoading}
          error={jobs.error}
          empty="No job requisitions."
          items={jobs.data?.items ?? []}
          id={(row) => row.id}
          title={(row) => `${row.jobCode} · ${row.title}`}
          detail={(row) => `${row.employmentType} · ${row.openings} openings`}
          status={(row) => row.status}
        />
      ) : null}

      {section === 'candidates' ? (
        <Rows
          loading={candidates.isLoading}
          error={candidates.error}
          empty="No candidates."
          items={candidates.data?.items ?? []}
          id={(row) => row.id}
          title={(row) => row.name}
          detail={(row) => `${row.email} · ${row.jobTitle || 'Unassigned'}`}
          status={(row) => row.status}
        />
      ) : null}

      {section === 'rosters' ? (
        <Rows
          loading={rosters.isLoading}
          error={rosters.error}
          empty="No roster rows."
          items={rosters.data?.items ?? []}
          id={(row) => row.id}
          title={(row) => `${row.employeeName} · ${row.rosterDate}`}
          detail={(row) => (row.isWeekOff ? 'Week off' : row.shiftName || 'Shift')}
          status={(row) => (row.isWeekOff ? 'Week off' : 'Rostered')}
        />
      ) : null}

      {section === 'lookup-values' ? (
        <Rows
          loading={values.isLoading}
          error={values.error}
          empty="No lookup values."
          items={values.data?.items ?? []}
          id={(row) => row.id}
          title={(row) => `${row.categoryName} · ${row.name}`}
          detail={(row) => row.code}
          status={(row) => (row.isActive ? 'Active' : 'Inactive')}
        />
      ) : null}

      <Dialog open={decisionId !== null} onOpenChange={(open) => !open && setDecisionId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject claim</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDecisionId(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={!decisionId} onClick={() => decisionId && reject.mutate(decisionId)}>
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
            {section === 'helpdesk' ? (
              <Field label="Status">
                <Select value={title || 'InProgress'} onValueChange={setTitle}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['Open', 'InProgress', 'Resolved', 'Closed'].map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : (
              <Field label={section === 'rosters' ? 'Date' : section === 'lookup-values' ? 'Code' : 'Title / name'}>
                <Input
                  type={section === 'rosters' ? 'date' : 'text'}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Field>
            )}
            {section !== 'training' && section !== 'jobs' && section !== 'helpdesk' ? (
              <Field label={section === 'candidates' ? 'Last name' : section === 'lookup-values' ? 'Name' : 'Details'}>
                <Textarea value={body} onChange={(e) => setBody(e.target.value)} />
              </Field>
            ) : null}
            {section === 'training' || section === 'jobs' ? (
              <Field label={section === 'training' ? 'Start date' : 'Openings'}>
                <Input
                  type={section === 'training' ? 'date' : 'number'}
                  value={extra}
                  onChange={(e) => setExtra(e.target.value)}
                />
              </Field>
            ) : null}
            {section === 'candidates' ? (
              <>
                <Field label="Email">
                  <Input value={extra} onChange={(e) => setExtra(e.target.value)} />
                </Field>
                <Field label="Job">
                  <Select value={reason || '__none'} onValueChange={(value) => setReason(value === '__none' ? '' : value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Optional" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">None</SelectItem>
                      {(jobs.data?.items ?? []).map((job) => (
                        <SelectItem key={job.id} value={job.id}>
                          {job.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </>
            ) : null}
            {section === 'rosters' ? (
              <>
                <Field label="Employee">
                  <Select value={extra || '__none'} onValueChange={(value) => setExtra(value === '__none' ? '' : value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">Select…</SelectItem>
                      {(lookups.data?.employees ?? []).map((employee) => (
                        <SelectItem key={employee.id} value={employee.id}>
                          {employee.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Shift">
                  <Select value={reason || '__none'} onValueChange={(value) => setReason(value === '__none' ? '' : value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">None</SelectItem>
                      {(lookups.data?.shifts ?? []).map((shift) => (
                        <SelectItem key={shift.id} value={shift.id}>
                          {shift.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </>
            ) : null}
            {section === 'lookup-values' ? (
              <Field label="Category">
                <Select value={extra || '__none'} onValueChange={(value) => setExtra(value === '__none' ? '' : value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Select…</SelectItem>
                    {(lookups.data?.lookupCategories ?? []).map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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

function Rows<T>({
  loading,
  error,
  empty,
  items,
  id,
  title,
  detail,
  status,
  action,
}: {
  loading: boolean;
  error: unknown;
  empty: string;
  items: T[];
  id: (row: T) => string;
  title: (row: T) => string;
  detail: (row: T) => string;
  status: (row: T) => string;
  action?: (row: T) => ReactNode;
}) {
  if (loading) return <LoadingState variant="rows" />;
  if (error) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        {getErrorMessage(error)}
      </p>
    );
  }
  if (items.length === 0) return <EmptyState title={empty} />;
  return (
    <ul className="divide-y rounded-lg border">
      {items.map((row) => (
        <li key={id(row)} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="font-medium">{title(row)}</p>
            <p className="text-sm text-muted-foreground">{detail(row)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge label={status(row)} tone={lifecycleTone(status(row))} />
            {action?.(row)}
          </div>
        </li>
      ))}
    </ul>
  );
}
