import { z } from 'zod';

import { zEnum } from '@/utils/validation/zodHelpers';

import {
  APPROVER_ROLES,
  APPROVER_TYPES,
  CONDITION_FIELDS,
  CONDITION_OPERATORS,
  ESCALATION_TARGETS,
  WORKFLOW_LIMITS,
} from '../constants/workflows.constants';

const hours = (label: string) =>
  z
    .number({ error: `${label} is required` })
    .int(`${label} must be whole hours`)
    .min(1, `${label} must be at least 1 hour`)
    .max(
      WORKFLOW_LIMITS.maxSlaHours,
      `${label} must be at most ${WORKFLOW_LIMITS.maxSlaHours} hours`,
    );

export const workflowStepSchema = z
  .object({
    approverType: zEnum(APPROVER_TYPES, 'Approver'),
    role: z.enum(APPROVER_ROLES).optional(),
    slaHours: hours('SLA'),
    escalate: z.boolean(),
    escalateAfterHours: hours('Escalate after').optional(),
    escalateTo: z.enum(ESCALATION_TARGETS).optional(),
    conditional: z.boolean(),
    conditionField: z.enum(CONDITION_FIELDS).optional(),
    conditionOperator: z.enum(CONDITION_OPERATORS).optional(),
    conditionValue: z.number().positive('Must be more than 0').optional(),
  })
  .superRefine((values, context) => {
    const require = (path: string, message: string) =>
      context.addIssue({ code: 'custom', path: [path], message });

    if (values.approverType === 'SPECIFIC_ROLE' && !values.role) {
      require('role', 'Role is required');
    }
    if (values.escalate) {
      if (values.escalateAfterHours === undefined) {
        require('escalateAfterHours', 'Escalate after is required');
      } else if (values.escalateAfterHours < values.slaHours) {
        require('escalateAfterHours', 'Escalate at or after the SLA');
      }
      if (!values.escalateTo) require('escalateTo', 'Escalate to is required');
      else if (values.escalateTo === values.approverType) {
        require('escalateTo', 'Pick someone other than the approver');
      }
    }
    if (values.conditional) {
      if (!values.conditionField) require('conditionField', 'Field is required');
      if (!values.conditionOperator) require('conditionOperator', 'Operator is required');
      if (values.conditionValue === undefined) require('conditionValue', 'Value is required');
    }
  });

export type WorkflowStepInput = z.input<typeof workflowStepSchema>;
export type WorkflowStepValues = z.output<typeof workflowStepSchema>;
