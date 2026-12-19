import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import type { Option } from '@/types/common/common.types';

import { CANDIDATE_SOURCE_OPTIONS } from '../constants/recruitment.constants';
import { useAddCandidate } from '../hooks/useRecruitment';
import {
  candidateSchema,
  type CandidateFormInput,
  type CandidateFormValues,
} from '../schemas/recruitment.schema';
import type { Job } from '../types/recruitment.types';

interface AddCandidateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobs: Job[];
  /** Pre-selected job, e.g. the one the board is filtered to. */
  jobId?: string;
}

export function AddCandidateDialog({ open, onOpenChange, jobs, jobId }: AddCandidateDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add candidate"
      description="The candidate starts in Applied; you can move them along the pipeline later."
    >
      {open && <CandidateForm jobs={jobs} jobId={jobId} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function CandidateForm({
  jobs,
  jobId,
  onClose,
}: Pick<AddCandidateDialogProps, 'jobs' | 'jobId'> & { onClose: () => void }) {
  const add = useAddCandidate();
  const form = useZodForm<CandidateFormInput, CandidateFormValues>(candidateSchema, {
    defaultValues: { jobId, source: 'CAREERS' },
  });
  const applyServerErrors = useServerErrors(form);
  const jobOptions: Option[] = jobs.map((job) => ({
    value: job.id,
    label: `${job.title} · ${job.location}`,
  }));

  const submit = form.handleSubmit(async (values) => {
    try {
      await add.mutateAsync(values);
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField name="fullName" label="Full name" required autoComplete="off" />
        <TextField name="email" label="Email" type="email" required autoComplete="off" />
        <TextField name="phone" label="Phone" type="tel" required placeholder="+91 98765 43210" />
        <SelectField name="source" label="Source" required options={CANDIDATE_SOURCE_OPTIONS} />
        <SelectField
          name="jobId"
          label="Job"
          required
          className="sm:col-span-2"
          options={jobOptions}
        />
        <TextField name="experienceYears" label="Experience (years)" type="number" required />
        <TextField name="currentCompany" label="Current company" />
        <TextField
          name="expectedCtc"
          label="Expected CTC (annual)"
          type="number"
          className="sm:col-span-2"
          description="Optional; helps when you make the offer."
        />
        <div className="sm:col-span-2">
          <FormActions submitLabel="Add candidate" onCancel={onClose} pending={add.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
