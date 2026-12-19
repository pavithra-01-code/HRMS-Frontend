import { FormProvider, useWatch } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import {
  DATA_CATEGORY_META,
  RETENTION_ACTION_OPTIONS,
  RETENTION_LIMITS,
} from '../constants/privacy.constants';
import { useUpdateRetentionPolicy } from '../hooks/usePrivacy';
import {
  retentionPolicySchema,
  type RetentionPolicyInput,
  type RetentionPolicyValues,
} from '../schemas/privacy.schema';
import type { RetentionPolicy } from '../types/privacy.types';
import { formatRetention } from '../utils/privacyRules';

interface EditRetentionDialogProps {
  policy: RetentionPolicy | null;
  onOpenChange: (open: boolean) => void;
}

export function EditRetentionDialog({ policy, onOpenChange }: EditRetentionDialogProps) {
  return (
    <FormDialog
      open={policy !== null}
      onOpenChange={onOpenChange}
      title={policy ? `${DATA_CATEGORY_META[policy.category].label} retention` : ''}
      description="Changes apply from the next nightly purge run. Shortening a period can schedule records for purge immediately."
    >
      {policy && <EditRetentionForm policy={policy} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function EditRetentionForm({ policy, onClose }: { policy: RetentionPolicy; onClose: () => void }) {
  const update = useUpdateRetentionPolicy();
  const form = useZodForm<RetentionPolicyInput, RetentionPolicyValues>(retentionPolicySchema, {
    defaultValues: {
      retentionMonths: policy.retentionMonths,
      action: policy.action,
      legalBasis: policy.legalBasis,
    },
  });
  const applyServerErrors = useServerErrors(form);
  const months = useWatch({ control: form.control, name: 'retentionMonths' });
  const valid =
    typeof months === 'number' &&
    Number.isInteger(months) &&
    months >= RETENTION_LIMITS.minMonths &&
    months <= RETENTION_LIMITS.maxMonths;

  const submit = form.handleSubmit(async (values) => {
    try {
      await update.mutateAsync({ ...values, policy });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="retentionMonths"
          label="Retention period (months)"
          type="number"
          required
          description={
            valid
              ? `${formatRetention(months)} ${DATA_CATEGORY_META[policy.category].trigger}`
              : undefined
          }
        />
        <SelectField
          name="action"
          label="Action at end"
          required
          options={RETENTION_ACTION_OPTIONS}
        />
        <TextField
          name="legalBasis"
          label="Legal basis"
          required
          multiline
          className="sm:col-span-2"
          placeholder="e.g. Income-tax Act 1961 s.44AA; EPF Scheme record-keeping"
        />
        {policy.legalHold && (
          <p className="rounded-lg bg-warning/10 px-3 py-2 text-[13px] sm:col-span-2">
            This category is under legal hold, so nothing is purged until the hold is lifted.
          </p>
        )}
        <div className="sm:col-span-2">
          <FormActions submitLabel="Save policy" onCancel={onClose} pending={update.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
