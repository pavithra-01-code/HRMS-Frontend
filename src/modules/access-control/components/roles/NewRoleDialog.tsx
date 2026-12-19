import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { START_BLANK } from '../../constants/accessControl.constants';
import { useCreateRole } from '../../hooks/useAccessControl';
import {
  newRoleSchema,
  type NewRoleInput,
  type NewRoleValues,
} from '../../schemas/accessControl.schema';
import type { AccessRole } from '../../types/accessControl.types';

interface NewRoleDialogProps {
  /** Null when closed; `copyFrom` preselects the role to duplicate. */
  state: { copyFrom?: string } | null;
  roles: readonly AccessRole[];
  onOpenChange: (open: boolean) => void;
  onCreated: (role: AccessRole) => void;
}

export function NewRoleDialog({ state, roles, onOpenChange, onCreated }: NewRoleDialogProps) {
  const source = roles.find((role) => role.id === state?.copyFrom);
  return (
    <FormDialog
      open={state !== null}
      onOpenChange={onOpenChange}
      title={source ? `Duplicate ${source.name}` : 'New role'}
      description="Custom roles start with the permissions you copy and can be edited at any time. Assign them to people from the Users tab."
    >
      {state && (
        <NewRoleForm
          roles={roles}
          source={source}
          onClose={() => onOpenChange(false)}
          onCreated={onCreated}
        />
      )}
    </FormDialog>
  );
}

function NewRoleForm({
  roles,
  source,
  onClose,
  onCreated,
}: {
  roles: readonly AccessRole[];
  source: AccessRole | undefined;
  onClose: () => void;
  onCreated: (role: AccessRole) => void;
}) {
  const create = useCreateRole();
  const form = useZodForm<NewRoleInput, NewRoleValues>(newRoleSchema, {
    defaultValues: {
      name: source ? `${source.name} (custom)` : undefined,
      description: source?.description,
      copyFrom: source?.id ?? START_BLANK,
    },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async ({ copyFrom, ...values }) => {
    try {
      const role = await create.mutateAsync({
        ...values,
        copyFromRoleId: copyFrom === START_BLANK ? undefined : copyFrom,
      });
      onCreated(role);
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <TextField
          name="name"
          label="Role name"
          required
          placeholder="e.g. Payroll Specialist"
          autoComplete="off"
        />
        <TextField
          name="description"
          label="Description"
          required
          multiline
          placeholder="Who is this role for and what can they do?"
        />
        <SelectField
          name="copyFrom"
          label="Starting permissions"
          required
          options={[
            { value: START_BLANK, label: 'Start with no permissions' },
            ...roles.map((role) => ({
              value: role.id,
              label: `Copy from ${role.name} (${role.permissions.length})`,
            })),
          ]}
          description="Copying a role also copies its field-level security rules."
        />
        <FormActions submitLabel="Create role" onCancel={onClose} pending={create.isPending} />
      </form>
    </FormProvider>
  );
}
