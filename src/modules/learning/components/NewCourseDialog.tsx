import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { SwitchField } from '@/components/forms/SwitchField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import {
  COURSE_CATEGORY_OPTIONS,
  COURSE_DURATION_LIMITS,
  COURSE_FORMAT_OPTIONS,
} from '../constants/learning.constants';
import { useCreateCourse } from '../hooks/useLearning';
import {
  newCourseSchema,
  type NewCourseInput,
  type NewCourseValues,
} from '../schemas/course.schema';

interface NewCourseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewCourseDialog({ open, onOpenChange }: NewCourseDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New course"
      description="Adds the course to the catalogue. Assign it to people afterwards."
    >
      {open && <NewCourseForm onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function NewCourseForm({ onClose }: { onClose: () => void }) {
  const create = useCreateCourse();
  const form = useZodForm<NewCourseInput, NewCourseValues>(newCourseSchema, {
    defaultValues: { category: 'TECHNICAL', format: 'SELF_PACED', mandatory: false },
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
        <TextField name="title" label="Course title" required className="sm:col-span-2" />
        <TextField
          name="description"
          label="Description"
          required
          multiline
          className="sm:col-span-2"
          placeholder="What learners will be able to do afterwards"
        />
        <SelectField name="category" label="Category" required options={COURSE_CATEGORY_OPTIONS} />
        <SelectField name="format" label="Format" required options={COURSE_FORMAT_OPTIONS} />
        <TextField
          name="durationMinutes"
          label="Duration (minutes)"
          type="number"
          required
          description={`${COURSE_DURATION_LIMITS.min} to ${COURSE_DURATION_LIMITS.max} minutes.`}
        />
        <SwitchField
          name="mandatory"
          label="Mandatory for everyone assigned"
          className="self-center"
        />
        <div className="sm:col-span-2">
          <FormActions submitLabel="Create course" onCancel={onClose} pending={create.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
