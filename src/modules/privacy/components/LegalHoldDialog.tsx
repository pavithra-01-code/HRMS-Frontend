import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { DATA_CATEGORY_META } from '../constants/privacy.constants';
import { useSetLegalHold } from '../hooks/usePrivacy';
import {
  legalHoldSchema,
  type LegalHoldInput,
  type LegalHoldValues,
} from '../schemas/privacy.schema';
import type { RetentionPolicy } from '../types/privacy.types';

interface LegalHoldDialogProps {
  policy: RetentionPolicy | null;
  onOpenChange: (open: boolean) => void;
}

/** Places a hold; lifting one is a confirmation on the page. */
export function LegalHoldDialog({ policy, onOpenChange }: LegalHoldDialogProps) {
  return (
    <FormDialog
      open={policy !== null}
      onOpenChange={onOpenChange}
      title={
        policy
          ? `Place a legal hold on ${DATA_CATEGORY_META[policy.category].label.toLowerCase()}`
          : ''
      }
      description="Purges and erasure requests for this category are paused until the hold is lifted."
    >
      {policy && <LegalHoldForm policy={policy} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function LegalHoldForm({ policy, onClose }: { policy: RetentionPolicy; onClose: () => void }) {
  const setHold = useSetLegalHold();
  const form = useZodForm<LegalHoldInput, LegalHoldValues>(legalHoldSchema);
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await setHold.mutateAsync({ ...values, legalHold: true, policy });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <TextField
          name="holdReason"
          label="Reason for the hold"
          required
          multiline
          placeholder="e.g. Labour court matter 214/2026 filed by two former employees; Legal asked us to preserve records"
        />
        <FormActions submitLabel="Place hold" onCancel={onClose} pending={setHold.isPending} />
      </form>
    </FormProvider>
  );
}
