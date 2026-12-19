import { FormProvider, useWatch } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { SwitchField } from '@/components/forms/SwitchField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { toISODate } from '@/utils/date/parseDate';

import { usePublishPolicyVersion } from '../hooks/useCommunications';
import {
  publishVersionSchema,
  type PublishVersionInput,
  type PublishVersionValues,
} from '../schemas/communications.schema';
import type { Policy } from '../types/communications.types';
import { nextVersion } from '../utils/communicationStats';

interface PublishVersionDialogProps {
  policy: Policy | null;
  onOpenChange: (open: boolean) => void;
}

export function PublishVersionDialog({ policy, onOpenChange }: PublishVersionDialogProps) {
  return (
    <FormDialog
      open={policy !== null}
      onOpenChange={onOpenChange}
      title={policy ? `New version of ${policy.title}` : ''}
      description="Employees are notified. If sign-off is required, everyone acknowledges again."
    >
      {policy && <PublishVersionForm policy={policy} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function PublishVersionForm({ policy, onClose }: { policy: Policy; onClose: () => void }) {
  const publish = usePublishPolicyVersion();
  const form = useZodForm<PublishVersionInput, PublishVersionValues>(publishVersionSchema, {
    defaultValues: {
      effectiveFrom: toISODate(new Date()),
      major: false,
      requiresAck: policy.requiresAck,
    },
  });
  const applyServerErrors = useServerErrors(form);
  const major = useWatch({ control: form.control, name: 'major' });

  const submit = form.handleSubmit(async (values) => {
    try {
      await publish.mutateAsync({ ...values, policy });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <p className="rounded-lg bg-muted px-3 py-2 text-[13px] sm:col-span-2">
          v{policy.version} becomes{' '}
          <span className="font-semibold">v{nextVersion(policy.version, Boolean(major))}</span>
        </p>
        <TextField
          name="summary"
          label="What changed"
          required
          multiline
          className="sm:col-span-2"
          placeholder="e.g. Adds the hybrid work allowance and updates the approval matrix"
        />
        <DateField name="effectiveFrom" label="Effective from" required />
        <SwitchField name="major" label="Major change" />
        <SwitchField
          name="requiresAck"
          label="Employees must acknowledge"
          className="sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel="Publish version"
            onCancel={onClose}
            pending={publish.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
