import { addDays } from 'date-fns';
import { Calculator } from 'lucide-react';
import { FormProvider, useWatch, type Control } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';
import type { Option } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';

import {
  CTC_LIMITS,
  MIN_JOINING_LEAD_DAYS,
  VARIABLE_PAY_OPTIONS,
} from '../constants/recruitment.constants';
import { useCreateOffer } from '../hooks/useRecruitment';
import {
  offerSchema,
  type OfferFormInput,
  type OfferFormValues,
} from '../schemas/recruitment.schema';
import type { Candidate, Job } from '../types/recruitment.types';
import { computeCtcBreakup } from '../utils/ctcBreakup';
import { CtcBreakupTable } from './CtcBreakupTable';

const DEFAULT_VARIABLE_PCT = '10';

interface CreateOfferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Shortlisted candidates without a live offer. */
  candidates: Candidate[];
  jobsById: ReadonlyMap<string, Job>;
  grades: string[];
}

export function CreateOfferDialog({ open, onOpenChange, ...props }: CreateOfferDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Create offer"
      description="The offer goes to an approver first; once approved, the candidate gets the letter by email."
      className="sm:max-w-2xl"
    >
      {open && <OfferForm {...props} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function OfferForm({
  candidates,
  jobsById,
  grades,
  onClose,
}: Omit<CreateOfferDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const create = useCreateOffer();
  const form = useZodForm<OfferFormInput, OfferFormValues>(offerSchema, {
    defaultValues: {
      variablePct: DEFAULT_VARIABLE_PCT,
      joiningDate: toISODate(addDays(new Date(), 30)),
    },
  });
  const applyServerErrors = useServerErrors(form);
  const candidateOptions: Option[] = candidates.map((candidate) => ({
    value: candidate.id,
    label: `${candidate.fullName} · ${jobsById.get(candidate.jobId)?.title ?? 'Candidate'}`,
  }));
  const gradeOptions: Option[] = grades.map((grade) => ({ value: grade, label: grade }));

  const pickCandidate = (id: string) => {
    const candidate = candidates.find((item) => item.id === id);
    if (!candidate) return;
    if (candidate.expectedCtc && !form.getValues('ctc')) {
      form.setValue('ctc', candidate.expectedCtc, { shouldValidate: true });
    }
    form.setValue(
      'joiningDate',
      toISODate(addDays(new Date(), Math.max(candidate.noticeDays, MIN_JOINING_LEAD_DAYS))),
    );
  };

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
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            name="candidateId"
            label="Candidate"
            required
            className="sm:col-span-2"
            options={candidateOptions}
            placeholder={
              candidates.length ? 'Choose a shortlisted candidate' : 'No one is shortlisted yet'
            }
            onValueChange={pickCandidate}
          />
          <TextField name="ctc" label="Annual CTC" type="number" required />
          <SelectField
            name="variablePct"
            label="Variable pay"
            required
            options={VARIABLE_PAY_OPTIONS}
          />
          <SelectField name="grade" label="Grade" required options={gradeOptions} />
          <DateField name="joiningDate" label="Joining date" required />
        </div>
        <BreakupPreview control={form.control} />
        <FormActions
          submitLabel="Submit for approval"
          onCancel={onClose}
          pending={create.isPending}
        />
      </form>
    </FormProvider>
  );
}

function BreakupPreview({
  control,
}: {
  control: Control<OfferFormInput, unknown, OfferFormValues>;
}) {
  const format = useFormatters();
  const [ctc, variablePct] = useWatch({ control, name: ['ctc', 'variablePct'] });
  const valid = typeof ctc === 'number' && ctc >= CTC_LIMITS.min && ctc <= CTC_LIMITS.max;

  if (!valid) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        <Calculator className="size-5 shrink-0" aria-hidden />
        Enter the annual CTC to preview the salary structure.
      </div>
    );
  }
  const breakup = computeCtcBreakup(ctc, Number(variablePct ?? 0));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold">Salary structure preview</p>
        <p className="text-xs text-muted-foreground">
          Gross monthly{' '}
          <span className="font-semibold text-foreground">
            {format.currency(breakup.grossMonthly)}
          </span>
        </p>
      </div>
      <CtcBreakupTable breakup={breakup} />
    </div>
  );
}
