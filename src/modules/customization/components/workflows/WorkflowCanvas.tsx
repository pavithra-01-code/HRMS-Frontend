import { CircleCheckBig, Plus, Rocket, Save, Settings2, Undo2, Zap } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { useClientConfig } from '@/stores/client/client.store';

import {
  CONFIG_APPROVER_LABELS,
  WORKFLOW_LIMITS,
  WORKFLOW_STATUS_META,
  WORKFLOW_TRIGGER_META,
} from '../../constants/workflows.constants';
import type { Workflow, WorkflowStep } from '../../types/workflows.types';
import {
  formatHours,
  hasUnpublishedChanges,
  insertStep,
  moveStep,
  totalSlaHours,
  validateWorkflow,
} from '../../utils/workflows';

import { StepCard } from './StepCard';
import { StepDialog } from './StepDialog';

type DialogState = { mode: 'add'; at: number } | { mode: 'edit'; index: number } | null;

function Connector({ onInsert, label }: { onInsert?: () => void; label: string }) {
  return (
    <div className="flex h-10 flex-col items-center" aria-hidden={!onInsert}>
      <span className="w-px flex-1 bg-border" />
      {onInsert && (
        <Button
          variant="outline"
          size="icon-xs"
          className="rounded-full"
          aria-label={label}
          title={label}
          onClick={onInsert}
        >
          <Plus aria-hidden />
        </Button>
      )}
      <span className="w-px flex-1 bg-border" />
    </div>
  );
}

interface WorkflowCanvasProps {
  workflow: Workflow;
  steps: WorkflowStep[];
  editable: boolean;
  dirty: boolean;
  saving: boolean;
  onChange: (steps: WorkflowStep[]) => void;
  onDiscard: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
}

/** Vertical builder: trigger, ordered approval steps with connectors, and the end state. */
export function WorkflowCanvas({
  workflow,
  steps,
  editable,
  dirty,
  saving,
  onChange,
  onDiscard,
  onSaveDraft,
  onPublish,
}: WorkflowCanvasProps) {
  const format = useFormatters();
  const { workflows: configured } = useClientConfig();
  const [dialog, setDialog] = useState<DialogState>(null);

  const issues = validateWorkflow(steps);
  const general = issues.filter((issue) => !issue.stepId);
  const status = WORKFLOW_STATUS_META[workflow.status];
  const canAdd = editable && steps.length < WORKFLOW_LIMITS.maxSteps;
  const pendingPublish = dirty || hasUnpublishedChanges(workflow);
  const configLevels = workflow.configKey ? configured[workflow.configKey].levels : undefined;

  const editing = dialog?.mode === 'edit' ? steps[dialog.index] : undefined;
  const dialogNumber = dialog ? (dialog.mode === 'edit' ? dialog.index : dialog.at) + 1 : 1;

  const save = (step: WorkflowStep) => {
    if (!dialog) return;
    onChange(
      dialog.mode === 'edit'
        ? steps.map((item, index) => (index === dialog.index ? step : item))
        : insertStep(steps, dialog.at, step),
    );
  };

  return (
    <Card>
      <CardHeader className="gap-3 border-b">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{workflow.name}</h2>
              <StatusBadge
                tone={status.tone}
                label={workflow.version ? `${status.label} · v${workflow.version}` : status.label}
              />
              {dirty && <StatusBadge tone="danger" label="Unsaved edits" />}
              {!dirty && workflow.status === 'ACTIVE' && hasUnpublishedChanges(workflow) && (
                <StatusBadge tone="info" label="Draft saved, not published" />
              )}
            </div>
            <p className="text-sm text-muted-foreground">{workflow.description}</p>
            <p className="text-xs text-muted-foreground">
              Last changed by {workflow.updatedBy} · {format.dateTime(workflow.updatedAt)}
            </p>
          </div>
          {editable && (
            <div className="flex flex-wrap gap-2">
              {dirty && (
                <Button variant="ghost" onClick={onDiscard} disabled={saving}>
                  <Undo2 aria-hidden />
                  Discard
                </Button>
              )}
              <Button variant="outline" onClick={onSaveDraft} disabled={!dirty || saving}>
                <Save aria-hidden />
                Save draft
              </Button>
              <Button onClick={onPublish} disabled={!pendingPublish || issues.length > 0 || saving}>
                <Rocket aria-hidden />
                Publish
              </Button>
            </div>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-muted/50 p-3 text-center sm:grid-cols-4">
          {[
            ['Steps', String(steps.length)],
            ['End-to-end SLA', formatHours(totalSlaHours(steps))],
            ['Runs in 30 days', format.number(workflow.runsLast30Days)],
            [
              'Avg completion',
              workflow.avgCompletionHours ? formatHours(workflow.avgCompletionHours) : '—',
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-[11px] text-muted-foreground">{label}</dt>
              <dd className="text-sm font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {workflow.configKey && configLevels && (
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <Settings2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span>
              Product default from the client configuration (
              <code className="font-mono">workflows.{workflow.configKey}</code>):{' '}
              {configLevels.map((level) => CONFIG_APPROVER_LABELS[level]).join(' → ')}
            </span>
          </p>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {issues.length > 0 && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs"
          >
            <p className="font-semibold text-destructive">
              Fix {issues.length === 1 ? 'this' : `these ${issues.length} issues`} before publishing
            </p>
            {general.length > 0 && (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-destructive">
                {general.map((issue) => (
                  <li key={issue.message}>{issue.message}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="mx-auto flex max-w-2xl flex-col items-stretch">
          <div className="flex items-center gap-3 rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 p-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-gradient text-primary-foreground">
              <Zap className="size-[18px]" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wide text-primary uppercase">
                Trigger
              </p>
              <p className="text-sm font-semibold">
                {WORKFLOW_TRIGGER_META[workflow.trigger].label}
              </p>
            </div>
          </div>

          {steps.map((step, index) => (
            <div key={step.id} className="flex flex-col items-stretch">
              <Connector
                label={`Add a step before step ${index + 1}`}
                onInsert={canAdd ? () => setDialog({ mode: 'add', at: index }) : undefined}
              />
              <StepCard
                step={step}
                index={index}
                count={steps.length}
                issues={issues
                  .filter((issue) => issue.stepId === step.id)
                  .map((issue) => issue.message)}
                editable={editable}
                onEdit={() => setDialog({ mode: 'edit', index })}
                onRemove={() => onChange(steps.filter((item) => item.id !== step.id))}
                onMove={(direction) => onChange(moveStep(steps, index, direction))}
              />
            </div>
          ))}

          <Connector
            label="Add a step at the end"
            onInsert={canAdd ? () => setDialog({ mode: 'add', at: steps.length }) : undefined}
          />
          {editable && (
            <Button
              variant="outline"
              className="mb-3 self-center border-dashed"
              disabled={!canAdd}
              onClick={() => setDialog({ mode: 'add', at: steps.length })}
            >
              <Plus aria-hidden />
              Add approval step
            </Button>
          )}

          <div className="flex items-center gap-3 rounded-xl border bg-success/8 p-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
              <CircleCheckBig className="size-[18px]" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">Approved</p>
              <p className="text-xs text-muted-foreground">
                The request completes and the employee is notified. A rejection at any step ends the
                workflow.
              </p>
            </div>
          </div>
        </div>
      </CardContent>

      <StepDialog
        open={dialog !== null}
        step={editing}
        stepNumber={dialogNumber}
        trigger={workflow.trigger}
        onOpenChange={(open) => !open && setDialog(null)}
        onSave={save}
      />
    </Card>
  );
}
