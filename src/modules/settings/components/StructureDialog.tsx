import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { GRADE_OPTIONS, PF_MODE_OPTIONS } from '../constants/payroll.constants';
import { useSaveStructure } from '../hooks/usePayrollConfig';
import {
  salaryStructureSchema,
  type SalaryStructureInput,
  type SalaryStructureValues,
} from '../schemas/payroll.schema';
import type { SalaryStructure } from '../types/payroll.types';

interface StructureDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null to create a structure. */
  structure: SalaryStructure | null;
}

export function StructureDialog({ open, onOpenChange, structure }: StructureDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={structure ? `Edit ${structure.name}` : 'New salary structure'}
      description="Changes apply to new offers and revisions; existing salaries are not recomputed."
    >
      {open && <StructureForm structure={structure} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function StructureForm({
  structure,
  onClose,
}: {
  structure: SalaryStructure | null;
  onClose: () => void;
}) {
  const save = useSaveStructure();
  const form = useZodForm<SalaryStructureInput, SalaryStructureValues>(salaryStructureSchema, {
    defaultValues: structure
      ? {
          name: structure.name,
          gradeFrom: structure.gradeFrom,
          gradeTo: structure.gradeTo,
          basicPercentOfCtc: structure.basicPercentOfCtc,
          hraPercentOfBasic: structure.hraPercentOfBasic,
          pfMode: structure.pfMode,
        }
      : { basicPercentOfCtc: 40, hraPercentOfBasic: 50, pfMode: 'CAPPED' },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ ...values, structureId: structure?.id });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="name"
          label="Structure name"
          required
          autoComplete="off"
          placeholder="e.g. Leadership"
          className="sm:col-span-2"
        />
        <SelectField name="gradeFrom" label="From grade" required options={GRADE_OPTIONS} />
        <SelectField name="gradeTo" label="To grade" required options={GRADE_OPTIONS} />
        <TextField
          name="basicPercentOfCtc"
          label="Basic (% of CTC)"
          type="number"
          required
          description="Between 30% and 60%."
        />
        <TextField
          name="hraPercentOfBasic"
          label="HRA (% of Basic)"
          type="number"
          required
          description="50% for metro cities, 40% elsewhere."
        />
        <SelectField
          name="pfMode"
          label="PF contribution"
          required
          options={PF_MODE_OPTIONS}
          className="sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel={structure ? 'Save structure' : 'Create structure'}
            onCancel={onClose}
            pending={save.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
