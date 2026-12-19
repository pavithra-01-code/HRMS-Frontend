import { addDays } from 'date-fns';
import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useDepartmentOptions, useEmployeeOptions } from '@/modules/employee';
import type { Option } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';

import { CHECKLIST_TEMPLATE } from '../constants/onboarding.constants';
import { useAddJoiner } from '../hooks/useOnboarding';
import {
  joinerSchema,
  type JoinerFormInput,
  type JoinerFormValues,
} from '../schemas/joiner.schema';

const DEFAULT_LEAD_DAYS = 14;

interface AddJoinerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locations: string[];
}

export function AddJoinerDialog({ open, onOpenChange, locations }: AddJoinerDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add new joiner"
      description={`They get the standard ${CHECKLIST_TEMPLATE.length}-step checklist, with tasks assigned to HR, IT, Admin and their manager.`}
      className="sm:max-w-xl"
    >
      {open && <JoinerForm locations={locations} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function JoinerForm({ locations, onClose }: { locations: string[]; onClose: () => void }) {
  const add = useAddJoiner();
  const departments = useDepartmentOptions();
  const employees = useEmployeeOptions();
  const form = useZodForm<JoinerFormInput, JoinerFormValues>(joinerSchema, {
    defaultValues: { joiningDate: toISODate(addDays(new Date(), DEFAULT_LEAD_DAYS)) },
  });
  const applyServerErrors = useServerErrors(form);
  const locationOptions: Option[] = locations.map((value) => ({ value, label: value }));
  const people = employees.data ?? [];
  const peoplePlaceholder = employees.isPending ? 'Loading…' : 'Choose an employee';

  const submit = form.handleSubmit(async (values) => {
    try {
      await add.mutateAsync(values);
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField name="fullName" label="Full name" required autoComplete="off" />
        <TextField name="email" label="Personal email" type="email" required autoComplete="off" />
        <TextField
          name="designation"
          label="Designation"
          required
          placeholder="e.g. Senior Software Engineer"
        />
        <SelectField
          name="departmentId"
          label="Department"
          required
          options={departments.data ?? []}
        />
        <SelectField name="location" label="Location" required options={locationOptions} />
        <DateField name="joiningDate" label="Joining date" required />
        <SelectField
          name="managerId"
          label="Reporting manager"
          required
          options={people}
          placeholder={peoplePlaceholder}
        />
        <SelectField
          name="buddyId"
          label="Onboarding buddy"
          options={people}
          placeholder={peoplePlaceholder}
        />
        <div className="sm:col-span-2">
          <FormActions submitLabel="Start onboarding" onCancel={onClose} pending={add.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
