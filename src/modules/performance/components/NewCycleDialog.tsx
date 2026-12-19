import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { CYCLE_TYPE_OPTIONS, MIN_GOALS } from '../constants/performance.constants';
import { useCreateCycle } from '../hooks/usePerformanceCycles';
import {
  newCycleSchema,
  type NewCycleInput,
  type NewCycleValues,
} from '../schemas/newCycle.schema';
import type { ReviewCycle } from '../types/performance.types';

interface NewCycleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (cycle: ReviewCycle) => void;
}

export function NewCycleDialog({ open, onOpenChange, onCreated }: NewCycleDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New review cycle"
      description={`Everyone eligible is enrolled and asked to set at least ${MIN_GOALS} goals.`}
    >
      {open && (
        <NewCycleForm
          onClose={() => onOpenChange(false)}
          onCreated={(cycle) => {
            onCreated(cycle);
            onOpenChange(false);
          }}
        />
      )}
    </FormDialog>
  );
}

function NewCycleForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (cycle: ReviewCycle) => void;
}) {
  const create = useCreateCycle();
  const form = useZodForm<NewCycleInput, NewCycleValues>(newCycleSchema, {
    defaultValues: { type: 'QUARTERLY' },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      onCreated(await create.mutateAsync(values));
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="name"
          label="Cycle name"
          required
          className="sm:col-span-2"
          placeholder="e.g. Q4 check-in 2026"
        />
        <SelectField
          name="type"
          label="Cycle type"
          required
          className="sm:col-span-2"
          options={CYCLE_TYPE_OPTIONS}
        />
        <DateField name="periodStart" label="Review period start" required />
        <DateField name="periodEnd" label="Review period end" required />
        <div className="sm:col-span-2">
          <FormActions submitLabel="Launch cycle" onCancel={onClose} pending={create.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
