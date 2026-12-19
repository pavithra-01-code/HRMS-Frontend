import { addDays } from 'date-fns';
import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import type { Option } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';

import { ALL_DEPARTMENTS, DEFAULT_DUE_DAYS } from '../constants/learning.constants';
import { useAssignCourse } from '../hooks/useLearning';
import {
  assignCourseSchema,
  type AssignCourseInput,
  type AssignCourseValues,
} from '../schemas/course.schema';
import type { Course } from '../types/learning.types';

interface AssignCourseDialogProps {
  course: Course | null;
  departments: Option[];
  onOpenChange: (open: boolean) => void;
}

export function AssignCourseDialog({ course, departments, onOpenChange }: AssignCourseDialogProps) {
  return (
    <FormDialog
      open={course !== null}
      onOpenChange={onOpenChange}
      title="Assign course"
      description={course ? `${course.title} · people already enrolled are skipped.` : undefined}
    >
      {course && (
        <AssignCourseForm
          course={course}
          departments={departments}
          onClose={() => onOpenChange(false)}
        />
      )}
    </FormDialog>
  );
}

function AssignCourseForm({
  course,
  departments,
  onClose,
}: {
  course: Course;
  departments: Option[];
  onClose: () => void;
}) {
  const assign = useAssignCourse();
  const form = useZodForm<AssignCourseInput, AssignCourseValues>(assignCourseSchema, {
    defaultValues: {
      audience: ALL_DEPARTMENTS,
      dueDate: toISODate(addDays(new Date(), DEFAULT_DUE_DAYS)),
    },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await assign.mutateAsync({ course, ...values });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="audience"
          label="Assign to"
          required
          options={[{ value: ALL_DEPARTMENTS, label: 'Everyone' }, ...departments]}
        />
        <DateField name="dueDate" label="Due date" required />
        <div className="sm:col-span-2">
          <FormActions submitLabel="Assign course" onCancel={onClose} pending={assign.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
