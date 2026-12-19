import { useState } from 'react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { StackField } from '@/components/forms/StackField';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useEssInduction, useEssUpdateInductionItem } from '@/modules/ess/hooks/useEssInduction';
import { formatDayLabel } from '@/modules/ess/utils/dates';
import { statusTone } from '@/modules/ess/utils/statusTone';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { InductionTask } from '@/services/hrms/induction';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { SectionCard } from '../components/SectionCard';

function MyInductionScreen() {
  const program = useEssInduction();
  const update = useEssUpdateInductionItem();
  const [task, setTask] = useState<InductionTask | null>(null);
  const [status, setStatus] = useState('Completed');
  const [remarks, setRemarks] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const data = program.data;
  const percent =
    data && data.totalItems > 0
      ? Math.round((data.completedItems / data.totalItems) * 100)
      : 0;

  function openTask(row: InductionTask) {
    setTask(row);
    setStatus(data?.itemStatuses?.[0] || 'Completed');
    setRemarks('');
    setFile(null);
  }

  return (
    <MemberScreen
      title="My Induction"
      description="Complete onboarding checklist items assigned to you."
    >
      {program.isLoading ? <LoadingState variant="page" /> : null}
      {program.isError ? <PageNotice tone="danger">{getErrorMessage(program.error)}</PageNotice> : null}

      {data && !data.hasProgram ? (
        <EmptyState
          title="No induction program"
          description="HR has not assigned an induction checklist to your profile yet."
        />
      ) : null}

      {data?.hasProgram ? (
        <>
          <SectionCard title={data.program || 'Induction'} description={data.checklistNumber || undefined}>
            <div className="mb-3 space-y-2">
              <ProgressBar value={percent} label="Induction progress" />
              <p className="text-sm text-muted-foreground">
                {data.completedItems}/{data.totalItems} items · Mandatory {data.mandatoryDone}/
                {data.mandatoryTotal} · {data.status}
              </p>
              <p className="text-xs text-muted-foreground">
                {data.departmentName} · {data.designationName}
                {data.dueDate ? ` · Due ${formatDayLabel(data.dueDate)}` : ''}
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {data.stages.map((stage) => (
                <div key={stage.key} className="rounded-lg border px-3 py-2 text-sm">
                  <p className="font-medium">{stage.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {stage.resolved}/{stage.total} · {stage.state}
                  </p>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="My tasks">
            {data.myTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No open tasks.</p>
            ) : (
              <ul className="divide-y rounded-lg border">
                {data.myTasks.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"
                  >
                    <div>
                      <p className="font-medium">{row.taskName}</p>
                      <p className="text-sm text-muted-foreground">
                        {row.stageLabel}
                        {row.dueDate ? ` · Due ${formatDayLabel(row.dueDate)}` : ''}
                        {row.isMandatory ? ' · Mandatory' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge label={row.displayStatus || row.status} tone={statusTone(row.status)} />
                      {row.canUpdate ? (
                        <Button type="button" size="sm" variant="outline" onClick={() => openTask(row)}>
                          Update
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </>
      ) : null}

      <Dialog open={Boolean(task)} onOpenChange={(next) => !next && setTask(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{task?.taskName}</DialogTitle>
            <DialogDescription>Update status and add remarks when you finish this item.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <StackField label="Status">
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(data?.itemStatuses?.length ? data.itemStatuses : ['Completed', 'InProgress']).map(
                    (item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </StackField>
            <StackField label="Remarks">
              <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} />
            </StackField>
            {task?.requiresEvidence ? (
              <StackField label="Evidence">
                <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </StackField>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTask(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={update.isPending || !task}
              onClick={async () => {
                if (!task) return;
                await update.mutateAsync({
                  id: task.id,
                  status,
                  remarks,
                  file,
                });
                setTask(null);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MemberScreen>
  );
}

export default memberOnly(MyInductionScreen, 'E-20', 'My Induction');
