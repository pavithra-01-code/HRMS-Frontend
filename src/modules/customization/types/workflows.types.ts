import type { ID } from '@/types/common/common.types';

import type {
  ApproverRole,
  ApproverType,
  ConditionField,
  ConditionOperator,
  WorkflowConfigKey,
  WorkflowStatus,
  WorkflowTrigger,
} from '../constants/workflows.constants';

export interface StepCondition {
  field: ConditionField;
  operator: ConditionOperator;
  value: number;
}

export interface WorkflowStep {
  id: ID;
  approverType: ApproverType;
  /** Only for SPECIFIC_ROLE. */
  role?: ApproverRole;
  slaHours: number;
  escalateAfterHours?: number;
  escalateTo?: ApproverType;
  /** The step only runs when this holds; otherwise it is skipped. */
  condition?: StepCondition;
}

export interface Workflow {
  id: ID;
  name: string;
  description: string;
  trigger: WorkflowTrigger;
  status: WorkflowStatus;
  /** Published version; 0 until first published. */
  version: number;
  /** What runs today (for a draft, what was last saved). */
  steps: WorkflowStep[];
  /** Saved but unpublished edits to an active workflow. */
  draftSteps?: WorkflowStep[];
  runsLast30Days: number;
  avgCompletionHours: number;
  updatedAt: string;
  updatedBy: string;
  /** Set when the product default comes from the client configuration's `workflows`. */
  configKey?: WorkflowConfigKey;
}

export interface SaveWorkflowPayload {
  steps: WorkflowStep[];
}

export interface WorkflowIssue {
  /** Missing when the issue is about the whole workflow. */
  stepId?: ID;
  message: string;
}
