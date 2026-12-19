import { FormProvider, useWatch } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { SwitchField } from '@/components/forms/SwitchField';
import { TextField } from '@/components/forms/TextField';
import { useZodForm } from '@/hooks/forms/useZodForm';

import {
  APPROVER_ROLE_OPTIONS,
  APPROVER_TYPE_OPTIONS,
  CONDITION_FIELD_META,
  CONDITION_OPERATOR_OPTIONS,
  ESCALATION_TARGET_OPTIONS,
  ESCALATION_TARGETS,
  WORKFLOW_TRIGGER_META,
  type WorkflowTrigger,
} from '../../constants/workflows.constants';
import {
  workflowStepSchema,
  type WorkflowStepInput,
  type WorkflowStepValues,
} from '../../schemas/workflowStep.schema';
import type { WorkflowStep } from '../../types/workflows.types';

/** A new step starts with a one-working-day SLA. */
const DEFAULT_SLA_HOURS = 24;

function toFormValues(step: WorkflowStep | undefined, trigger: WorkflowTrigger): WorkflowStepInput {
  const [firstField] = WORKFLOW_TRIGGER_META[trigger].conditionFields;
  return {
    approverType: step?.approverType ?? 'REPORTING_MANAGER',
    role: step?.role,
    slaHours: step?.slaHours ?? DEFAULT_SLA_HOURS,
    escalate: step?.escalateTo !== undefined || step?.escalateAfterHours !== undefined,
    escalateAfterHours: step?.escalateAfterHours,
    escalateTo: ESCALATION_TARGETS.find((target) => target === step?.escalateTo),
    conditional: step?.condition !== undefined,
    conditionField: step?.condition?.field ?? firstField,
    conditionOperator: step?.condition?.operator ?? 'GT',
    conditionValue: step?.condition?.value,
  };
}

function toStep(values: WorkflowStepValues, id: string): WorkflowStep {
  const { conditionField, conditionOperator, conditionValue } = values;
  return {
    id,
    approverType: values.approverType,
    role: values.approverType === 'SPECIFIC_ROLE' ? values.role : undefined,
    slaHours: values.slaHours,
    escalateAfterHours: values.escalate ? values.escalateAfterHours : undefined,
    escalateTo: values.escalate ? values.escalateTo : undefined,
    condition:
      values.conditional && conditionField && conditionOperator && conditionValue !== undefined
        ? { field: conditionField, operator: conditionOperator, value: conditionValue }
        : undefined,
  };
}

interface StepDialogProps {
  open: boolean;
  /** The step being edited; a new step is added when missing. */
  step: WorkflowStep | undefined;
  stepNumber: number;
  trigger: WorkflowTrigger;
  onOpenChange: (open: boolean) => void;
  onSave: (step: WorkflowStep) => void;
}

export function StepDialog({
  open,
  step,
  stepNumber,
  trigger,
  onOpenChange,
  onSave,
}: StepDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={step ? `Edit step ${stepNumber}` : `Add step ${stepNumber}`}
      description="Who approves, how fast, what happens if they don't, and when the step applies."
    >
      {open && (
        <StepForm
          step={step}
          trigger={trigger}
          onClose={() => onOpenChange(false)}
          onSave={(saved) => {
            onSave(saved);
            onOpenChange(false);
          }}
        />
      )}
    </FormDialog>
  );
}

function StepForm({
  step,
  trigger,
  onClose,
  onSave,
}: {
  step: WorkflowStep | undefined;
  trigger: WorkflowTrigger;
  onClose: () => void;
  onSave: (step: WorkflowStep) => void;
}) {
  const form = useZodForm<WorkflowStepInput, WorkflowStepValues>(workflowStepSchema, {
    defaultValues: toFormValues(step, trigger),
  });
  const [approverType, escalate, conditional] = useWatch({
    control: form.control,
    name: ['approverType', 'escalate', 'conditional'],
  });
  const conditionOptions = WORKFLOW_TRIGGER_META[trigger].conditionFields.map((field) => ({
    value: field,
    label: CONDITION_FIELD_META[field].label,
  }));

  const submit = form.handleSubmit((values) =>
    onSave(toStep(values, step?.id ?? crypto.randomUUID())),
  );

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="approverType"
          label="Approver"
          required
          options={APPROVER_TYPE_OPTIONS}
        />
        <TextField
          name="slaHours"
          label="SLA (hours)"
          type="number"
          required
          description="Time the approver has to act."
        />
        {approverType === 'SPECIFIC_ROLE' && (
          <SelectField
            name="role"
            label="Role"
            required
            options={APPROVER_ROLE_OPTIONS}
            className="sm:col-span-2"
          />
        )}

        <div className="rounded-lg border p-3 sm:col-span-2">
          <SwitchField name="escalate" label="Escalate if not actioned" />
          {escalate && (
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <TextField
                name="escalateAfterHours"
                label="Escalate after (hours)"
                type="number"
                required
              />
              <SelectField
                name="escalateTo"
                label="Escalate to"
                required
                options={ESCALATION_TARGET_OPTIONS}
              />
            </div>
          )}
        </div>

        <div className="rounded-lg border p-3 sm:col-span-2">
          <SwitchField
            name="conditional"
            label="Only run this step when…"
            description="Otherwise the request skips straight to the next step."
          />
          {conditional && (
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_5rem_minmax(0,1fr)] gap-3">
              <SelectField
                name="conditionField"
                label="Field"
                required
                options={conditionOptions}
              />
              <SelectField
                name="conditionOperator"
                label="Is"
                required
                options={CONDITION_OPERATOR_OPTIONS}
              />
              <TextField name="conditionValue" label="Value" type="number" required />
            </div>
          )}
        </div>

        <div className="sm:col-span-2">
          <FormActions submitLabel={step ? 'Update step' : 'Add step'} onCancel={onClose} />
        </div>
      </form>
    </FormProvider>
  );
}
