import { addDays } from 'date-fns';
import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { SwitchField } from '@/components/forms/SwitchField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import type { Option } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';

import { ALL_EMPLOYEES, SURVEY_TYPE_OPTIONS } from '../constants/engagement.constants';
import { useLaunchSurvey } from '../hooks/useEngagement';
import {
  launchSurveySchema,
  type LaunchSurveyInput,
  type LaunchSurveyValues,
} from '../schemas/launchSurvey.schema';

/** Default response window for a new survey. */
const DEFAULT_OPEN_DAYS = 14;

interface LaunchSurveyDialogProps {
  open: boolean;
  departments: Option[];
  onOpenChange: (open: boolean) => void;
}

export function LaunchSurveyDialog({ open, departments, onOpenChange }: LaunchSurveyDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Launch survey"
      description="Goes live straight away and emails everyone in the audience."
    >
      {open && <LaunchSurveyForm departments={departments} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function LaunchSurveyForm({
  departments,
  onClose,
}: {
  departments: Option[];
  onClose: () => void;
}) {
  const launch = useLaunchSurvey();
  const form = useZodForm<LaunchSurveyInput, LaunchSurveyValues>(launchSurveySchema, {
    defaultValues: {
      type: 'PULSE',
      audience: ALL_EMPLOYEES,
      closesOn: toISODate(addDays(new Date(), DEFAULT_OPEN_DAYS)),
      anonymous: true,
    },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await launch.mutateAsync(values);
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
          label="Survey title"
          required
          className="sm:col-span-2"
          placeholder="e.g. Q4 eNPS pulse"
        />
        <SelectField
          name="type"
          label="Survey type"
          required
          className="sm:col-span-2"
          options={SURVEY_TYPE_OPTIONS}
        />
        <SelectField
          name="audience"
          label="Audience"
          required
          options={[{ value: ALL_EMPLOYEES, label: 'Everyone' }, ...departments]}
        />
        <DateField name="closesOn" label="Closes on" required />
        <SwitchField
          name="anonymous"
          label="Anonymous responses (shown only by department)"
          className="sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <FormActions submitLabel="Launch survey" onCancel={onClose} pending={launch.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
