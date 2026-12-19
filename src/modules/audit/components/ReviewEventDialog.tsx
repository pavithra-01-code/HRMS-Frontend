import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { useReviewAuditEvent } from '../hooks/useAudit';
import { reviewSchema, type ReviewInput, type ReviewValues } from '../schemas/audit.schema';
import type { AuditEvent } from '../types/audit.types';

interface ReviewEventDialogProps {
  event: AuditEvent | null;
  onOpenChange: (open: boolean) => void;
}

export function ReviewEventDialog({ event, onOpenChange }: ReviewEventDialogProps) {
  return (
    <FormDialog
      open={event !== null}
      onOpenChange={onOpenChange}
      title="Mark critical event as reviewed"
      description="The review is added to the audit trail and cannot be edited later."
    >
      {event && <ReviewEventForm event={event} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function ReviewEventForm({ event, onClose }: { event: AuditEvent; onClose: () => void }) {
  const review = useReviewAuditEvent();
  const form = useZodForm<ReviewInput, ReviewValues>(reviewSchema);
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await review.mutateAsync({ ...values, event });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <p className="rounded-lg bg-muted px-3 py-2 text-[13px]">
          <span className="font-semibold">{event.summary}</span> by {event.actor.name}
        </p>
        <TextField
          name="note"
          label="Review note"
          required
          multiline
          placeholder="e.g. Confirmed with the HR head; access granted for the Q3 audit and expires on 31 October"
        />
        <FormActions submitLabel="Mark reviewed" onCancel={onClose} pending={review.isPending} />
      </form>
    </FormProvider>
  );
}
