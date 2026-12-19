import {
  APPROVER_ROLE_LABELS,
  APPROVER_TYPE_LABELS,
  CONDITION_FIELD_META,
  CONDITION_OPERATOR_SYMBOLS,
  WORKFLOW_LIMITS,
} from '../constants/workflows.constants';
import type {
  StepCondition,
  Workflow,
  WorkflowIssue,
  WorkflowStep,
} from '../types/workflows.types';

/** "Reporting manager", or the role's name for a specific-role step. */
export const approverLabel = (step: Pick<WorkflowStep, 'approverType' | 'role'>) =>
  step.approverType === 'SPECIFIC_ROLE' && step.role
    ? APPROVER_ROLE_LABELS[step.role]
    : APPROVER_TYPE_LABELS[step.approverType];

const approverIdentity = (step: WorkflowStep) =>
  step.approverType === 'SPECIFIC_ROLE'
    ? `${step.approverType}:${step.role ?? ''}`
    : step.approverType;

/** Everything that stops a workflow from being published, in step order. */
export function validateWorkflow(steps: readonly WorkflowStep[]): WorkflowIssue[] {
  const issues: WorkflowIssue[] = [];
  if (steps.length === 0) issues.push({ message: 'Add at least one approval step' });
  if (steps.length > WORKFLOW_LIMITS.maxSteps) {
    issues.push({ message: `Use at most ${WORKFLOW_LIMITS.maxSteps} steps` });
  }

  steps.forEach((step, index) => {
    const label = `Step ${index + 1}`;
    const add = (message: string) =>
      issues.push({ stepId: step.id, message: `${label}: ${message}` });

    if (step.approverType === 'SPECIFIC_ROLE' && !step.role) add('pick the role that approves');
    if (!(step.slaHours > 0)) add('SLA must be more than 0 hours');
    else if (step.slaHours > WORKFLOW_LIMITS.maxSlaHours) {
      add(`SLA must be at most ${WORKFLOW_LIMITS.maxSlaHours} hours`);
    }

    if (step.escalateAfterHours !== undefined || step.escalateTo !== undefined) {
      if (!step.escalateTo) add('choose who the request escalates to');
      else if (step.escalateTo === step.approverType) {
        add('escalation must go to someone other than the approver');
      }
      if (!(step.escalateAfterHours !== undefined && step.escalateAfterHours > 0)) {
        add('escalation needs a delay of more than 0 hours');
      } else if (step.slaHours > 0 && step.escalateAfterHours < step.slaHours) {
        add('escalation fires before the SLA ends');
      }
    }

    if (step.condition && !(step.condition.value > 0)) add('the condition needs a value above 0');

    const previous = steps[index - 1];
    if (previous && approverIdentity(previous) === approverIdentity(step)) {
      add(`${approverLabel(step)} already approves in step ${index}`);
    }
  });

  return issues;
}

/** Worst case end to end if every step uses its full SLA. */
export const totalSlaHours = (steps: readonly WorkflowStep[]) =>
  steps.reduce((total, step) => total + step.slaHours, 0);

/** "18h", "1.5d", "3d". */
export function formatHours(hours: number): string {
  if (hours < 24) return `${Math.round(hours * 10) / 10}h`;
  return `${Math.round((hours / 24) * 10) / 10}d`;
}

/** "Amount > ₹25,000", "Leave days > 3 days". */
export function describeCondition(
  condition: StepCondition,
  formatMoney: (amount: number) => string,
): string {
  const { label, unit } = CONDITION_FIELD_META[condition.field];
  const { value } = condition;
  const amount = {
    CURRENCY: formatMoney(value),
    DAYS: `${value} ${value === 1 ? 'day' : 'days'}`,
    HOURS: `${value} h`,
    COUNT: String(value),
    PERCENT: `${value}%`,
  }[unit];
  return `${label} ${CONDITION_OPERATOR_SYMBOLS[condition.operator]} ${amount}`;
}

/** Swaps a step with its neighbour; out-of-range moves return the same list. */
export function moveStep<T>(steps: readonly T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (index < 0 || index >= steps.length || target < 0 || target >= steps.length) return [...steps];
  const next = [...steps];
  [next[index], next[target]] = [next[target] as T, next[index] as T];
  return next;
}

export function insertStep<T>(steps: readonly T[], index: number, step: T): T[] {
  const at = Math.max(0, Math.min(index, steps.length));
  return [...steps.slice(0, at), step, ...steps.slice(at)];
}

/** The steps being edited: unpublished draft edits if any, else what is live. */
export const editableSteps = (workflow: Workflow) => workflow.draftSteps ?? workflow.steps;

export const hasUnpublishedChanges = (workflow: Workflow) =>
  workflow.status === 'DRAFT' || workflow.draftSteps !== undefined;

const canonical = (step: WorkflowStep) => [
  step.id,
  step.approverType,
  step.role ?? null,
  step.slaHours,
  step.escalateAfterHours ?? null,
  step.escalateTo ?? null,
  step.condition ? [step.condition.field, step.condition.operator, step.condition.value] : null,
];

/** Same steps in the same order, however the objects were built. */
export const sameSteps = (a: readonly WorkflowStep[], b: readonly WorkflowStep[]) =>
  JSON.stringify(a.map(canonical)) === JSON.stringify(b.map(canonical));
