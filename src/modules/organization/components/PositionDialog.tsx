import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import type { Option } from '@/types/common/common.types';

import { useCreatePosition } from '../hooks/useOrganization';
import {
  positionSchema,
  type PositionFormInput,
  type PositionFormValues,
} from '../schemas/position.schema';

interface PositionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departments: Option[];
  grades: string[];
  locations: string[];
}

const toOptions = (values: string[]): Option[] => values.map((value) => ({ value, label: value }));

export function PositionDialog({ open, onOpenChange, ...lookups }: PositionDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New position"
      description="Approve a seat in the organisation; it shows as open until someone fills it."
    >
      {open && <PositionForm onClose={() => onOpenChange(false)} {...lookups} />}
    </FormDialog>
  );
}

function PositionForm({
  onClose,
  departments,
  grades,
  locations,
}: Omit<PositionDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const create = useCreatePosition();
  const form = useZodForm<PositionFormInput, PositionFormValues>(positionSchema, {
    defaultValues: { budgeted: 1 },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await create.mutateAsync(values);
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="title"
          label="Position title"
          required
          autoComplete="off"
          className="sm:col-span-2"
          placeholder="e.g. Senior Data Engineer"
        />
        <SelectField name="departmentId" label="Department" required options={departments} />
        <SelectField name="grade" label="Grade" required options={toOptions(grades)} />
        <SelectField name="location" label="Location" required options={toOptions(locations)} />
        <TextField name="budgeted" label="Budgeted headcount" type="number" required />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel="Create position"
            onCancel={onClose}
            pending={create.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
