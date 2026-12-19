import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { REJECT_REASON_OPTIONS } from '../constants/privacy.constants';
import { useRejectRequest } from '../hooks/usePrivacy';
import {
  rejectRequestSchema,
  type RejectRequestInput,
  type RejectRequestValues,
} from '../schemas/privacy.schema';
import type { DataRequest } from '../types/privacy.types';

interface RejectRequestDialogProps {
  request: DataRequest | null;
  onOpenChange: (open: boolean) => void;
}

export function RejectRequestDialog({ request, onOpenChange }: RejectRequestDialogProps) {
  return (
    <FormDialog
      open={request !== null}
      onOpenChange={onOpenChange}
      title={request ? `Reject ${request.reference}` : ''}
      description="The requester receives your explanation and how to appeal to the Data Protection Board."
    >
      {request && <RejectRequestForm request={request} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function RejectRequestForm({ request, onClose }: { request: DataRequest; onClose: () => void }) {
  const reject = useRejectRequest();
  const form = useZodForm<RejectRequestInput, RejectRequestValues>(rejectRequestSchema);
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await reject.mutateAsync({ ...values, request });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <SelectField name="reason" label="Reason" required options={REJECT_REASON_OPTIONS} />
        <TextField
          name="details"
          label="Explanation to the requester"
          required
          multiline
          placeholder="e.g. Payslips for the last 8 years must be kept under the Income-tax Act; we have erased everything else."
        />
        <FormActions submitLabel="Reject request" onCancel={onClose} pending={reject.isPending} />
      </form>
    </FormProvider>
  );
}
