import { MailCheck } from 'lucide-react';
import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { ROLES } from '@/constants/role.constants';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { useInviteUser } from '../../hooks/useAccessControl';
import {
  inviteUserSchema,
  type InviteUserInput,
  type InviteUserValues,
} from '../../schemas/accessControl.schema';
import type { AccessRole } from '../../types/accessControl.types';

interface InviteUserDialogProps {
  open: boolean;
  roles: readonly AccessRole[];
  onOpenChange: (open: boolean) => void;
}

export function InviteUserDialog({ open, roles, onOpenChange }: InviteUserDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Invite user"
      description="They get an email with a sign-in link valid for 7 days and set up MFA on first sign-in."
    >
      {open && <InviteUserForm roles={roles} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function InviteUserForm({ roles, onClose }: { roles: readonly AccessRole[]; onClose: () => void }) {
  const invite = useInviteUser();
  const form = useZodForm<InviteUserInput, InviteUserValues>(inviteUserSchema, {
    defaultValues: { roleId: ROLES.MEMBER },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await invite.mutateAsync(values);
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="fullName"
          label="Full name"
          required
          className="sm:col-span-2"
          placeholder="e.g. Ananya Rao"
          autoComplete="off"
        />
        <TextField
          name="email"
          label="Work email"
          type="email"
          required
          placeholder="ananya.rao@company.com"
          autoComplete="off"
        />
        <SelectField
          name="roleId"
          label="Role"
          required
          options={roles.map((role) => ({ value: role.id, label: role.name }))}
        />
        <p className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground sm:col-span-2">
          <MailCheck className="mt-px size-4 shrink-0 text-primary" aria-hidden />
          The account stays “Invited” until they accept. You can change their roles or suspend the
          invitation from the Users tab at any time.
        </p>
        <div className="sm:col-span-2">
          <FormActions
            submitLabel="Send invitation"
            onCancel={onClose}
            pending={invite.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
