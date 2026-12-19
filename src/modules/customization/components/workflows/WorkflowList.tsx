import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { WORKFLOW_STATUS_META, WORKFLOW_TRIGGER_META } from '../../constants/workflows.constants';
import type { Workflow } from '../../types/workflows.types';
import { formatHours, hasUnpublishedChanges, totalSlaHours } from '../../utils/workflows';

const BADGE = 'h-5 px-2 text-[11px]';

interface WorkflowListProps {
  workflows: readonly Workflow[];
  selectedId: string | undefined;
  /** Workflows with edits in this browser that are not saved yet. */
  unsavedIds: ReadonlySet<string>;
  onSelect: (workflow: Workflow) => void;
}

export function WorkflowList({ workflows, selectedId, unsavedIds, onSelect }: WorkflowListProps) {
  const format = useFormatters();

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="border-b py-4">
        <CardTitle>Workflows</CardTitle>
        <CardDescription>Pick one to edit its approval chain.</CardDescription>
      </CardHeader>
      <ul className="divide-y">
        {workflows.map((workflow) => {
          const selected = workflow.id === selectedId;
          const status = WORKFLOW_STATUS_META[workflow.status];
          return (
            <li key={workflow.id}>
              <button
                type="button"
                onClick={() => onSelect(workflow)}
                aria-current={selected || undefined}
                className={cn(
                  'w-full space-y-1.5 border-l-2 border-transparent px-4 py-3 text-left transition-colors hover:bg-muted/50',
                  selected && 'border-l-primary bg-primary/5 hover:bg-primary/5',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">{workflow.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {WORKFLOW_TRIGGER_META[workflow.trigger].label}
                    </p>
                  </div>
                  <StatusBadge
                    tone={status.tone}
                    label={
                      workflow.version ? `${status.label} · v${workflow.version}` : status.label
                    }
                    className={cn(BADGE, 'shrink-0')}
                  />
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                  <span>{workflow.steps.length} steps</span>
                  <span>SLA {formatHours(totalSlaHours(workflow.steps))}</span>
                  <span>{format.number(workflow.runsLast30Days)} runs / 30d</span>
                  {workflow.avgCompletionHours > 0 && (
                    <span>avg {formatHours(workflow.avgCompletionHours)}</span>
                  )}
                </div>
                {(unsavedIds.has(workflow.id) ||
                  (workflow.status === 'ACTIVE' && hasUnpublishedChanges(workflow))) && (
                  <div className="flex flex-wrap gap-1.5">
                    {unsavedIds.has(workflow.id) && (
                      <StatusBadge
                        tone="danger"
                        label="Unsaved edits"
                        dot={false}
                        className={BADGE}
                      />
                    )}
                    {workflow.status === 'ACTIVE' && hasUnpublishedChanges(workflow) && (
                      <StatusBadge tone="info" label="Draft saved" dot={false} className={BADGE} />
                    )}
                  </div>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
