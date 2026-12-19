import { useEffect, useRef } from 'react';
import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { MODULE_ICON_OPTIONS } from '../../constants/addOns.constants';
import { useCreateCustomModule } from '../../hooks/useAddOns';
import {
  newCustomModuleSchema,
  type NewCustomModuleInput,
  type NewCustomModuleValues,
} from '../../schemas/customModule.schema';
import { slugifyModuleKey } from '../../utils/addOns';

interface NewCustomModuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewCustomModuleDialog({ open, onOpenChange }: NewCustomModuleDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New custom module"
      description="Starts as a draft only admins can see. Add forms and fields, then publish it."
    >
      {open && <NewCustomModuleForm onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function NewCustomModuleForm({ onClose }: { onClose: () => void }) {
  const create = useCreateCustomModule();
  const form = useZodForm<NewCustomModuleInput, NewCustomModuleValues>(newCustomModuleSchema, {
    defaultValues: { icon: 'clipboard-list' },
  });
  const applyServerErrors = useServerErrors(form);
  const keyEdited = useRef(false);

  // The key follows the name until someone types their own; clearing it hands it back.
  useEffect(() => {
    const subscription = form.watch((values, { name, type }) => {
      if (name === 'key' && type === 'change') keyEdited.current = Boolean(values.key);
      if (name === 'name' && !keyEdited.current) {
        form.setValue('key', slugifyModuleKey(values.name ?? ''), {
          shouldValidate: form.getFieldState('key').isTouched,
        });
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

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
          name="name"
          label="Module name"
          required
          className="sm:col-span-2"
          placeholder="e.g. Visitor Log"
        />
        <TextField
          name="key"
          label="Key"
          required
          description="Used in URLs, the API and reports. It cannot change after publishing."
          placeholder="visitor-log"
        />
        <SelectField name="icon" label="Icon" required options={MODULE_ICON_OPTIONS} />
        <TextField
          name="description"
          label="Description"
          required
          multiline
          className="sm:col-span-2"
          placeholder="What process does it cover, and who uses it?"
        />
        <div className="sm:col-span-2">
          <FormActions submitLabel="Create draft" onCancel={onClose} pending={create.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
