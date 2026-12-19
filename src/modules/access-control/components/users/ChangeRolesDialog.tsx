import { FormProvider } from 'react-hook-form';

import { StatusBadge } from '@/components/common/StatusBadge';
import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { FormField } from '@/components/forms/FormField';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { ROLE_KIND_META } from '../../constants/accessControl.constants';
import { useChangeUserRoles } from '../../hooks/useAccessControl';
import {
  changeRolesSchema,
  type ChangeRolesInput,
  type ChangeRolesValues,
} from '../../schemas/accessControl.schema';
import type { AccessRole, AccessUser } from '../../types/accessControl.types';
import { roleLevelLabel } from '../../utils/permissionMatrix';

interface ChangeRolesDialogProps {
  user: AccessUser | null;
  roles: readonly AccessRole[];
  onOpenChange: (open: boolean) => void;
}

export function ChangeRolesDialog({ user, roles, onOpenChange }: ChangeRolesDialogProps) {
  return (
    <FormDialog
      open={user !== null}
      onOpenChange={onOpenChange}
      title={user ? `Roles for ${user.fullName}` : 'Change roles'}
      description="People get the combined permissions of all their roles; their widest role decides their home and sidebar. Changes apply at the next sign-in."
    >
      {user && <ChangeRolesForm user={user} roles={roles} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function ChangeRolesForm({
  user,
  roles,
  onClose,
}: {
  user: AccessUser;
  roles: readonly AccessRole[];
  onClose: () => void;
}) {
  const change = useChangeUserRoles();
  const form = useZodForm<ChangeRolesInput, ChangeRolesValues>(changeRolesSchema, {
    defaultValues: { roleIds: user.roleIds },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async ({ roleIds }) => {
    try {
      await change.mutateAsync({ user, roleIds });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <FormField name="roleIds" label="Roles" required>
          {(field, a11y) => {
            const selected: string[] = Array.isArray(field.value) ? field.value : [];
            const toggle = (roleId: string, checked: boolean) =>
              field.onChange(
                checked ? [...selected, roleId] : selected.filter((item) => item !== roleId),
              );
            return (
              <div
                id={a11y.id}
                role="group"
                aria-label="Roles"
                aria-describedby={a11y['aria-describedby']}
                aria-invalid={a11y['aria-invalid']}
                className="divide-y rounded-lg border"
              >
                {roles.map((role) => {
                  const id = `${a11y.id}-${role.id}`;
                  const kind = ROLE_KIND_META[role.builtIn ? 'BUILT_IN' : 'CUSTOM'];
                  return (
                    <div key={role.id} className="flex items-start gap-3 p-3">
                      <Checkbox
                        id={id}
                        className="mt-0.5"
                        checked={selected.includes(role.id)}
                        onCheckedChange={(checked) => toggle(role.id, checked === true)}
                        onBlur={field.onBlur}
                      />
                      <Label htmlFor={id} className="grid min-w-0 flex-1 gap-0.5 font-normal">
                        <span className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                          {role.name}
                          <StatusBadge
                            tone={kind.tone}
                            label={role.builtIn ? roleLevelLabel(role.level) : kind.label}
                            dot={false}
                            className="h-5 px-2 text-[11px]"
                          />
                        </span>
                        <span className="text-xs text-muted-foreground">{role.description}</span>
                      </Label>
                    </div>
                  );
                })}
              </div>
            );
          }}
        </FormField>
        <FormActions submitLabel="Save roles" onCancel={onClose} pending={change.isPending} />
      </form>
    </FormProvider>
  );
}
