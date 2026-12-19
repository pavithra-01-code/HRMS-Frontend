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

import {
  ALL_EMPLOYEES,
  ANNOUNCEMENT_CATEGORY_OPTIONS,
} from '../constants/communications.constants';
import { usePublishAnnouncement } from '../hooks/useCommunications';
import {
  newAnnouncementSchema,
  type NewAnnouncementInput,
  type NewAnnouncementValues,
} from '../schemas/communications.schema';

interface NewAnnouncementDialogProps {
  open: boolean;
  departments: Option[];
  onOpenChange: (open: boolean) => void;
}

export function NewAnnouncementDialog({
  open,
  departments,
  onOpenChange,
}: NewAnnouncementDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New announcement"
      description="Shows on the home page and is emailed to the audience. Pick a later date to schedule it."
    >
      {open && (
        <NewAnnouncementForm departments={departments} onClose={() => onOpenChange(false)} />
      )}
    </FormDialog>
  );
}

function NewAnnouncementForm({
  departments,
  onClose,
}: {
  departments: Option[];
  onClose: () => void;
}) {
  const publish = usePublishAnnouncement();
  const form = useZodForm<NewAnnouncementInput, NewAnnouncementValues>(newAnnouncementSchema, {
    defaultValues: {
      category: 'COMPANY',
      audience: ALL_EMPLOYEES,
      publishOn: toISODate(new Date()),
      pinned: false,
    },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await publish.mutateAsync(values);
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
          label="Headline"
          required
          className="sm:col-span-2"
          placeholder="e.g. Office closed for Diwali on 20 October"
        />
        <TextField
          name="body"
          label="Message"
          required
          multiline
          className="sm:col-span-2"
          placeholder="What do people need to know?"
        />
        <SelectField
          name="category"
          label="Category"
          required
          options={ANNOUNCEMENT_CATEGORY_OPTIONS}
        />
        <SelectField
          name="audience"
          label="Audience"
          required
          options={[{ value: ALL_EMPLOYEES, label: 'Everyone' }, ...departments]}
        />
        <DateField name="publishOn" label="Publish on" required />
        <SwitchField name="pinned" label="Pin to the top of the feed" />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel="Publish announcement"
            onCancel={onClose}
            pending={publish.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
