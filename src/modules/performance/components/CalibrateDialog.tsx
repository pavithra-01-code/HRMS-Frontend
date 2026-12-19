import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { RATING_META, RATING_OPTIONS } from '../constants/performance.constants';
import { useCalibrateRating } from '../hooks/usePerformanceCycles';
import {
  calibrateSchema,
  type CalibrateInput,
  type CalibrateValues,
} from '../schemas/calibrate.schema';
import type { CycleParticipant, ReviewCycle } from '../types/performance.types';
import { finalRating } from '../utils/cycleProgress';

interface CalibrateDialogProps {
  cycle: ReviewCycle;
  participant: CycleParticipant | null;
  onOpenChange: (open: boolean) => void;
}

export function CalibrateDialog({ cycle, participant, onOpenChange }: CalibrateDialogProps) {
  return (
    <FormDialog
      open={participant !== null}
      onOpenChange={onOpenChange}
      title="Calibrate rating"
      description={
        participant
          ? `${participant.employee.fullName} · ${
              participant.rating
                ? `${participant.manager.fullName} proposed ${RATING_META[participant.rating].label}.`
                : 'No rating proposed yet.'
            }`
          : undefined
      }
    >
      {participant && (
        <CalibrateForm
          cycle={cycle}
          participant={participant}
          onClose={() => onOpenChange(false)}
        />
      )}
    </FormDialog>
  );
}

function CalibrateForm({
  cycle,
  participant,
  onClose,
}: {
  cycle: ReviewCycle;
  participant: CycleParticipant;
  onClose: () => void;
}) {
  const calibrate = useCalibrateRating();
  const form = useZodForm<CalibrateInput, CalibrateValues>(calibrateSchema, {
    defaultValues: { rating: finalRating(participant) },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async ({ rating }) => {
    try {
      await calibrate.mutateAsync({ cycle, participant, rating });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <SelectField name="rating" label="Final rating" required options={RATING_OPTIONS} />
        <FormActions submitLabel="Save rating" onCancel={onClose} pending={calibrate.isPending} />
      </form>
    </FormProvider>
  );
}
