import { addDays } from 'date-fns';
import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useEmployeeOptions } from '@/modules/employee';
import { toISODate } from '@/utils/date/parseDate';

import {
  DEFAULT_NOTICE_DAYS,
  EXIT_REASON_OPTIONS,
  EXIT_TYPE_OPTIONS,
} from '../constants/offboarding.constants';
import { useInitiateExit } from '../hooks/useOffboarding';
import {
  initiateExitSchema,
  type InitiateExitInput,
  type InitiateExitValues,
} from '../schemas/exit.schema';

interface InitiateExitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InitiateExitDialog({ open, onOpenChange }: InitiateExitDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Initiate exit"
      description="Starts the notice period, opens department clearances and drafts the F&F settlement."
    >
      {open && <InitiateExitForm onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function InitiateExitForm({ onClose }: { onClose: () => void }) {
  const initiate = useInitiateExit();
  const employees = useEmployeeOptions();
  const today = new Date();
  const form = useZodForm<InitiateExitInput, InitiateExitValues>(initiateExitSchema, {
    defaultValues: {
      exitType: 'RESIGNATION',
      resignedOn: toISODate(today),
      lastWorkingDay: toISODate(addDays(today, DEFAULT_NOTICE_DAYS)),
    },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await initiate.mutateAsync(values);
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="employeeId"
          label="Employee"
          required
          className="sm:col-span-2"
          options={employees.data ?? []}
          placeholder={employees.isPending ? 'Loading…' : 'Choose an employee'}
        />
        <SelectField name="exitType" label="Exit type" required options={EXIT_TYPE_OPTIONS} />
        <SelectField name="reason" label="Reason" required options={EXIT_REASON_OPTIONS} />
        <DateField name="resignedOn" label="Resignation date" required />
        <DateField
          name="lastWorkingDay"
          label="Last working day"
          required
          description={`Policy notice is ${DEFAULT_NOTICE_DAYS} days.`}
        />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel="Initiate exit"
            onCancel={onClose}
            pending={initiate.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
