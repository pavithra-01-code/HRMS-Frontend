import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { useSaveGrade } from '../hooks/useOrgSettings';
import {
  gradeSchema,
  type GradeFormInput,
  type GradeFormValues,
} from '../schemas/orgSettings.schema';
import type { GradeBand } from '../types/orgSettings.types';

interface GradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null to add a band. */
  grade: GradeBand | null;
  nextCode: string;
}

export function GradeDialog({ open, onOpenChange, grade, nextCode }: GradeDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={grade ? `Edit ${grade.code} · ${grade.name}` : 'New grade band'}
      description="Bands set the CTC range for offers and increments; designations map people to a band."
    >
      {open && <GradeForm grade={grade} nextCode={nextCode} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function GradeForm({
  grade,
  nextCode,
  onClose,
}: Omit<GradeDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const save = useSaveGrade();
  const form = useZodForm<GradeFormInput, GradeFormValues>(gradeSchema, {
    defaultValues: grade
      ? {
          code: grade.code,
          name: grade.name,
          designations: grade.designations.join(', '),
          minCtc: grade.minCtc,
          maxCtc: grade.maxCtc,
        }
      : { code: nextCode },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ ...values, gradeId: grade?.id });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField name="code" label="Grade code" required autoComplete="off" placeholder="G9" />
        <TextField
          name="name"
          label="Band name"
          required
          autoComplete="off"
          placeholder="e.g. Principal"
        />
        <TextField
          name="designations"
          label="Designations"
          required
          multiline
          className="sm:col-span-2"
          placeholder="Principal Engineer, Principal Designer"
          description="Separate with commas."
        />
        <TextField name="minCtc" label="Minimum annual CTC" type="number" required />
        <TextField name="maxCtc" label="Maximum annual CTC" type="number" required />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel={grade ? 'Save band' : 'Add band'}
            onCancel={onClose}
            pending={save.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
