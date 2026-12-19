import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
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
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  peopleInductionApi,
  peopleInductionKeys,
  type CreateInductionChecklist,
} from '@/services/hrms/peopleInduction';
import { notify } from '@/services/notification/toast.service';

import { LifecycleOpsShell } from '../components/LifecycleOpsShell';
import { dayLabel, lifecycleTone, todayIso } from '../utils/status';
import { InductionTemplateEditor, InductionWorkbench } from './InductionOpsPages';

type InductionSection = 'dashboard' | 'in-progress' | 'completed' | 'checklists' | 'reports';

const META: Record<InductionSection, { title: string; description: string; status?: string }> = {
  dashboard: {
    title: 'Induction desk',
    description: 'Programs, progress, and verification for new joiners.',
  },
  'in-progress': {
    title: 'Induction in progress',
    description: 'Active induction checklists.',
    status: 'InProgress',
  },
  completed: {
    title: 'Induction completed',
    description: 'Completed induction checklists.',
    status: 'Completed',
  },
  checklists: {
    title: 'Induction checklists / templates',
    description: 'Templates used to generate induction items.',
  },
  reports: {
    title: 'Induction reports',
    description: 'Progress and delay report.',
  },
};

export default function InductionDeskPage({
  section,
  eventType,
}: {
  section: InductionSection;
  eventType?: string;
}) {
  const meta = META[section];
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [applied, setApplied] = useState({ searchTerm: '' });
  const [openId, setOpenId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<CreateInductionChecklist>({
    employeeId: '',
    eventType: 'Joining',
    templateId: null,
    startDate: todayIso(),
    dueDate: null,
    generateItems: true,
  });

  const access = useQuery({
    queryKey: [...peopleInductionKeys.all, 'access'],
    queryFn: peopleInductionApi.access,
  });
  const lookups = useQuery({
    queryKey: peopleInductionKeys.lookups,
    queryFn: peopleInductionApi.lookups,
  });
  const kpis = useQuery({
    queryKey: peopleInductionKeys.kpis,
    queryFn: peopleInductionApi.kpis,
    enabled: section === 'dashboard',
  });

  const filters = useMemo(
    () => ({
      searchTerm: applied.searchTerm || undefined,
      status: meta.status,
      pageNumber: '1',
      pageSize: '100',
    }),
    [applied.searchTerm, meta.status],
  );

  const list = useQuery({
    queryKey: peopleInductionKeys.list(section, filters),
    queryFn: () => peopleInductionApi.filter(filters),
    enabled: section !== 'checklists' && section !== 'reports',
  });
  const templates = useQuery({
    queryKey: peopleInductionKeys.templates({}),
    queryFn: () => peopleInductionApi.templates({}),
    enabled: section === 'checklists' || createOpen,
  });
  const reports = useQuery({
    queryKey: [...peopleInductionKeys.all, 'reports', applied] as const,
    queryFn: () => peopleInductionApi.reports(applied),
    enabled: section === 'reports',
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: peopleInductionKeys.all });
  };

  const create = useMutation({
    mutationFn: () => peopleInductionApi.create(form),
    onSuccess: async (row) => {
      notify.success('Induction checklist created');
      setCreateOpen(false);
      await refresh();
      setOpenId(row.id);
    },
    onError: (error) => notify.error(error, 'Create failed'),
  });

  return (
    <LifecycleOpsShell
      title={meta.title}
      description={meta.description}
      actions={
        access.data?.canCreate && section !== 'reports' && section !== 'checklists' ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <Plus />
            New checklist
          </Button>
        ) : null
      }
    >
      {section === 'dashboard' ? (
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <Kpi label="Active" value={kpis.data?.totalActive} toneIndex={0} />
          <Kpi label="In progress" value={kpis.data?.inProgress} toneIndex={1} />
          <Kpi label="Overdue" value={kpis.data?.overdue} toneIndex={2} />
          <Kpi label="Awaiting verify" value={kpis.data?.waitingForVerification} toneIndex={3} />
          <Kpi label="Completed month" value={kpis.data?.completedThisMonth} toneIndex={4} />
          <Kpi label="Completed" value={kpis.data?.completed} toneIndex={5} />
        </div>
      ) : null}

      {section !== 'checklists' ? (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
          <div className="space-y-1">
            <Label>Search</Label>
            <Input
              className="w-56"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button type="button" onClick={() => setApplied({ searchTerm })}>
            Apply
          </Button>
        </div>
      ) : null}

      {section === 'checklists' ? <InductionTemplateEditor initialEventType={eventType} /> : null}

      {section === 'reports' ? (
        <>
          {reports.isLoading ? <LoadingState variant="rows" /> : null}
          {(reports.data?.length ?? 0) === 0 && !reports.isLoading ? (
            <EmptyState title="No report rows" />
          ) : (
            <ul className="divide-y rounded-lg border">
              {(reports.data ?? []).map((row, index) => (
                <li
                  key={`${row.checklistNumber}-${index}`}
                  className="flex flex-wrap justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="font-medium">
                      {row.checklistNumber} · {row.employeeOrGroup}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {row.departmentName} · {row.progressPercent}% · Delay {row.delayDays}d
                    </p>
                  </div>
                  <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}

      {section !== 'checklists' && section !== 'reports' ? (
        <>
          {list.isLoading ? <LoadingState variant="rows" /> : null}
          {list.isError ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
              {getErrorMessage(list.error)}
            </p>
          ) : null}
          {(list.data?.items.length ?? 0) === 0 && !list.isLoading ? (
            <EmptyState title="No induction programs" description="Create a checklist for a joiner." />
          ) : (
            <ul className="divide-y rounded-lg border">
              {(list.data?.items ?? []).map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <button
                      type="button"
                      className="font-medium text-primary hover:underline"
                      onClick={() => setOpenId(row.id)}
                    >
                      {row.checklistNumber} · {row.employeeName}
                    </button>
                    <p className="text-sm text-muted-foreground">
                      {row.programLabel || row.eventType} · Due {dayLabel(row.dueDate)} ·{' '}
                      {row.progressPercent ?? 0}%
                    </p>
                  </div>
                  <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}

      <CompactFormSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="New induction checklist"
        description="Start an induction program for a new joiner."
        summary={
          <CompactSummaryCard
            icon={<ClipboardList className="size-5" />}
            title="Induction checklist"
            subtitle={form.eventType || 'Joining'}
          />
        }
        width="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={create.isPending || !form.employeeId}
              onClick={() => create.mutate()}
            >
              {create.isPending ? 'Creating…' : 'Create'}
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label>
            Employee <span className="text-destructive">*</span>
          </Label>
          <Select
            value={form.employeeId || '__none'}
            onValueChange={(value) =>
              setForm((c) => ({ ...c, employeeId: value === '__none' ? '' : value }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select" />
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
        </div>
        <div className="space-y-1.5">
          <Label>Template</Label>
          <Select
            value={form.templateId || '__none'}
            onValueChange={(value) =>
              setForm((c) => ({ ...c, templateId: value === '__none' ? null : value }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Optional" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">None</SelectItem>
              {(templates.data?.items ?? []).map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  {template.templateName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Start date</Label>
          <Input
            type="date"
            value={form.startDate}
            onChange={(e) => setForm((c) => ({ ...c, startDate: e.target.value }))}
          />
        </div>
      </CompactFormSheet>

      {openId ? <InductionWorkbench checklistId={openId} onClose={() => setOpenId(null)} /> : null}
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
