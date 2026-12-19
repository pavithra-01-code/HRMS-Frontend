import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, UserPlus } from 'lucide-react';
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
  workforceLifecycleKeys,
  workforceOnboardingApi,
} from '@/services/hrms/workforceLifecycle';
import { notify } from '@/services/notification/toast.service';

import { LifecycleOpsShell } from '../components/LifecycleOpsShell';
import { dayLabel, lifecycleTone, todayIso } from '../utils/status';

type OnboardingSection = 'dashboard' | 'in-progress' | 'completed';

const META: Record<OnboardingSection, { title: string; description: string; status?: string }> = {
  dashboard: {
    title: 'Employee Onboarding',
    description: 'Post-hire onboarding cases for new employees.',
  },
  'in-progress': {
    title: 'Onboarding in progress',
    description: 'Active post-hire onboarding cases.',
    status: 'InProgress',
  },
  completed: {
    title: 'Onboarding completed',
    description: 'Completed post-hire onboarding cases.',
    status: 'Completed',
  },
};

export default function OnboardingDeskPage({ section }: { section: OnboardingSection }) {
  const meta = META[section];
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [startDate, setStartDate] = useState(todayIso());

  const lookups = useQuery({
    queryKey: workforceLifecycleKeys.onboardingLookups,
    queryFn: workforceOnboardingApi.lookups,
  });
  const filters = useMemo(
    () => ({
      searchTerm: searchTerm || undefined,
      status: meta.status,
    }),
    [meta.status, searchTerm],
  );
  const board = useQuery({
    queryKey: workforceLifecycleKeys.onboarding(filters),
    queryFn: () => workforceOnboardingApi.list(filters),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['workforce-onboarding'] });

  const initiate = useMutation({
    mutationFn: () => workforceOnboardingApi.initiate(employeeId, startDate),
    onSuccess: async () => {
      notify.success('Onboarding started');
      setCreateOpen(false);
      setEmployeeId('');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not start onboarding'),
  });

  const complete = useMutation({
    mutationFn: workforceOnboardingApi.complete,
    onSuccess: async () => {
      notify.success('Onboarding completed');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Complete failed'),
  });

  const cancel = useMutation({
    mutationFn: workforceOnboardingApi.cancel,
    onSuccess: async () => {
      notify.success('Onboarding cancelled');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Cancel failed'),
  });

  const rows = board.data?.items ?? [];

  return (
    <LifecycleOpsShell
      title={meta.title}
      description={meta.description}
      actions={
        section === 'dashboard' ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <Plus />
            Start onboarding
          </Button>
        ) : null
      }
    >
      {section === 'dashboard' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Kpi label="Total" value={board.data?.kpis.total} toneIndex={0} />
          <Kpi label="In progress" value={board.data?.kpis.inProgress} toneIndex={1} />
          <Kpi label="Completed" value={board.data?.kpis.completed} toneIndex={2} />
          <Kpi label="Cancelled" value={board.data?.kpis.cancelled} toneIndex={3} />
          <Kpi label="Completed this month" value={board.data?.kpis.completedMonth} toneIndex={4} />
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
        <div className="space-y-1">
          <Label>Search</Label>
          <Input className="w-64" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {board.isLoading ? <LoadingState variant="rows" /> : null}
      {board.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(board.error)}
        </p>
      ) : null}
      {!board.isLoading && rows.length === 0 ? (
        <EmptyState title="No onboarding cases" description="Start onboarding for a new employee." />
      ) : (
        <ul className="divide-y rounded-lg border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">
                  {row.employeeName} · {row.employeeCode}
                </p>
                <p className="text-sm text-muted-foreground">
                  {row.department} · Start {dayLabel(row.startDate)} · Checklist {row.checklistDone}/
                  {row.checklistTotal}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
                {row.canComplete ? (
                  <Button type="button" size="sm" onClick={() => complete.mutate(row.id)}>
                    Complete
                  </Button>
                ) : null}
                {row.canCancel ? (
                  <Button type="button" size="sm" variant="outline" onClick={() => cancel.mutate(row.id)}>
                    Cancel
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      <CompactFormSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Start employee onboarding"
        description="Open a post-hire onboarding case for a new employee."
        summary={
          <CompactSummaryCard
            icon={<UserPlus className="size-5" />}
            title="Employee onboarding"
            subtitle="Post-hire case"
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
              disabled={initiate.isPending || !employeeId}
              onClick={() => initiate.mutate()}
            >
              {initiate.isPending ? 'Starting…' : 'Start'}
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label>
            Employee <span className="text-destructive">*</span>
          </Label>
          <Select
            value={employeeId || '__none'}
            onValueChange={(value) => setEmployeeId(value === '__none' ? '' : value)}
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
          <Label>Start date</Label>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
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
