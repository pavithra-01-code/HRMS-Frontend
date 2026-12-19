import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { REJECTION_REASON_OPTIONS } from '../constants/recruitment.constants';
import { useRejectCandidate } from '../hooks/useRecruitment';
import {
  rejectCandidateSchema,
  type RejectCandidateInput,
  type RejectCandidateValues,
} from '../schemas/recruitment.schema';
import type { Candidate } from '../types/recruitment.types';

interface RejectCandidateDialogProps {
  candidate: Candidate | null;
  onOpenChange: (open: boolean) => void;
  onRejected: (candidate: Candidate) => void;
}

export function RejectCandidateDialog({
  candidate,
  onOpenChange,
  onRejected,
}: RejectCandidateDialogProps) {
  return (
    <FormDialog
      open={candidate !== null}
      onOpenChange={onOpenChange}
      title={candidate ? `Reject ${candidate.fullName}?` : 'Reject candidate'}
      description="They leave the pipeline and get a polite regret email."
    >
      {candidate && (
        <RejectForm
          candidate={candidate}
          onClose={() => onOpenChange(false)}
          onRejected={onRejected}
        />
      )}
    </FormDialog>
  );
}

function RejectForm({
  candidate,
  onClose,
  onRejected,
}: {
  candidate: Candidate;
  onClose: () => void;
  onRejected: (candidate: Candidate) => void;
}) {
  const reject = useRejectCandidate();
  const form = useZodForm<RejectCandidateInput, RejectCandidateValues>(rejectCandidateSchema);
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async ({ reason }) => {
    try {
      await reject.mutateAsync({ candidate, reason });
      onRejected(candidate);
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <SelectField name="reason" label="Reason" required options={REJECTION_REASON_OPTIONS} />
        <FormActions submitLabel="Reject candidate" onCancel={onClose} pending={reject.isPending} />
      </form>
    </FormProvider>
  );
}
