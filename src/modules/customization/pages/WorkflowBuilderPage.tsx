import { Download, FilePen, GitBranch, Hourglass, Workflow as WorkflowIcon } from 'lucide-react';
import { useRef, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { UnsavedChangesDialog } from '@/components/dialogs/UnsavedChangesDialog';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useUnsavedChangesGuard } from '@/hooks/forms/useUnsavedChangesGuard';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { useIsMobile } from '@/hooks/ui/useIsMobile';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { exportCsv } from '@/utils/export/exportCsv';

import { WorkflowCanvas } from '../components/workflows/WorkflowCanvas';
import { WorkflowList } from '../components/workflows/WorkflowList';
import { CUSTOMIZATION_ROUTES } from '../constants/customization.constants';
import { WORKFLOW_STATUS_META, WORKFLOW_TRIGGER_META } from '../constants/workflows.constants';
import { usePublishWorkflow, useSaveWorkflowDraft, useWorkflows } from '../hooks/useWorkflows';
import type { Workflow, WorkflowStep } from '../types/workflows.types';
import {
  approverLabel,
  editableSteps,
  formatHours,
  hasUnpublishedChanges,
  sameSteps,
  totalSlaHours,
} from '../utils/workflows';

/** SA-5: approval chains for every request type, edited visually and published as versions. */
export default function WorkflowBuilderPage() {
  const title = useNavItemLabel(CUSTOMIZATION_ROUTES.workflows, 'Workflow Builder');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canEdit = can(PERMISSIONS.CUSTOMIZATION.MANAGE_WORKFLOWS);
  const isMobile = useIsMobile();
  const query = useWorkflows();
  const saveDraft = useSaveWorkflowDraft();
  const publish = usePublishWorkflow();
  const builderRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string>();
  const [edits, setEdits] = useState<Record<string, WorkflowStep[]>>({});
  const [confirmingPublish, setConfirmingPublish] = useState(false);

  const workflows = query.data ?? [];
  const selected = workflows.find((workflow) => workflow.id === selectedId) ?? workflows[0];

  const unsavedIds = new Set(
    workflows
      .filter((workflow) => {
        const edited = edits[workflow.id];
        return edited !== undefined && !sameSteps(edited, editableSteps(workflow));
      })
      .map((workflow) => workflow.id),
  );
  const blocker = useUnsavedChangesGuard(unsavedIds.size > 0);

  const active = workflows.filter((workflow) => workflow.status === 'ACTIVE');
  const runs = active.reduce((total, workflow) => total + workflow.runsLast30Days, 0);
  const weightedHours = active.reduce(
    (total, workflow) => total + workflow.avgCompletionHours * workflow.runsLast30Days,
    0,
  );
  const pendingPublish = workflows.filter(hasUnpublishedChanges).length;
  const busiest = [...active].sort((a, b) => b.runsLast30Days - a.runsLast30Days)[0];

  const clearEdits = (workflowId: string) =>
    setEdits(({ [workflowId]: _dropped, ...rest }) => rest);

  const select = (workflow: Workflow) => {
    setSelectedId(workflow.id);
    if (isMobile) builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const exportWorkflows = () =>
    exportCsv('approval-workflows.csv', workflows, [
      { header: 'Workflow', value: (w) => w.name },
      { header: 'Trigger', value: (w) => WORKFLOW_TRIGGER_META[w.trigger].label },
      { header: 'Status', value: (w) => WORKFLOW_STATUS_META[w.status].label },
      { header: 'Version', value: (w) => w.version },
      { header: 'Approvers', value: (w) => w.steps.map(approverLabel).join(' > ') },
      { header: 'End-to-end SLA (hours)', value: (w) => totalSlaHours(w.steps) },
      { header: 'Runs (30 days)', value: (w) => w.runsLast30Days },
      { header: 'Avg completion (hours)', value: (w) => w.avgCompletionHours },
    ]);

  const steps = selected ? (edits[selected.id] ?? editableSteps(selected)) : [];
  const dirty = selected ? unsavedIds.has(selected.id) : false;

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Who approves what, in which order and how fast. Published changes apply to new requests; requests in progress finish on their version."
        actions={
          workflows.length > 0 && (
            <Button variant="outline" onClick={exportWorkflows}>
              <Download aria-hidden />
              Export
            </Button>
          )
        }
      />

      <StatGrid>
        <KpiCard
          label="Active workflows"
          value={String(active.length)}
          suffix={`of ${workflows.length}`}
          icon={WorkflowIcon}
          tone="primary"
          footnote={`${workflows.length - active.length} not yet published`}
        />
        <KpiCard
          label="Requests routed"
          value={format.number(runs)}
          suffix="in 30 days"
          icon={GitBranch}
          tone="info"
          footnote={busiest ? `Busiest: ${busiest.name}` : 'No requests yet'}
        />
        <KpiCard
          label="Avg completion"
          value={runs ? formatHours(weightedHours / runs) : '—'}
          icon={Hourglass}
          tone="success"
          footnote="Weighted by volume, submit to final decision"
        />
        <KpiCard
          label="Waiting to publish"
          value={String(pendingPublish)}
          icon={FilePen}
          tone="warning"
          footnote={
            unsavedIds.size
              ? `${unsavedIds.size} with unsaved edits here`
              : 'Drafts and saved edits'
          }
        />
      </StatGrid>

      <QueryState
        query={query}
        loading={<LoadingState rows={6} />}
        isEmpty={(loaded) => loaded.length === 0}
        empty={
          <EmptyState
            icon={WorkflowIcon}
            title="No workflows yet"
            description="Approval workflows appear here once modules that need approvals are enabled."
          />
        }
      >
        {(loaded) => (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
            <WorkflowList
              workflows={loaded}
              selectedId={selected?.id}
              unsavedIds={unsavedIds}
              onSelect={select}
            />
            <div ref={builderRef} className="min-w-0 scroll-mt-20">
              {selected && (
                <WorkflowCanvas
                  workflow={selected}
                  steps={steps}
                  editable={canEdit}
                  dirty={dirty}
                  saving={saveDraft.isPending || publish.isPending}
                  onChange={(next) => setEdits((current) => ({ ...current, [selected.id]: next }))}
                  onDiscard={() => clearEdits(selected.id)}
                  onSaveDraft={() =>
                    saveDraft.mutate(
                      { workflow: selected, steps },
                      { onSuccess: () => clearEdits(selected.id) },
                    )
                  }
                  onPublish={() => setConfirmingPublish(true)}
                />
              )}
            </div>
          </div>
        )}
      </QueryState>

      <ConfirmDialog
        open={confirmingPublish}
        onOpenChange={setConfirmingPublish}
        title={
          selected ? `Publish ${selected.name} v${selected.version + 1}?` : 'Publish workflow?'
        }
        description={
          selected &&
          `New requests follow these ${steps.length} ${steps.length === 1 ? 'step' : 'steps'} (${steps.map(approverLabel).join(' → ')}).${selected.version ? ` Requests already in progress finish on v${selected.version}.` : ''}`
        }
        confirmLabel="Publish"
        onConfirm={async () => {
          if (!selected) return;
          await publish.mutateAsync({ workflow: selected, steps });
          clearEdits(selected.id);
        }}
      />
      <UnsavedChangesDialog blocker={blocker} />
    </PageTransition>
  );
}
