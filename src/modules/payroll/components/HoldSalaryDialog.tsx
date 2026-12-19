import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { HOLD_REASON_OPTIONS } from '../constants/payroll.constants';
import { useHoldSalary } from '../hooks/usePayroll';
import {
  holdSalarySchema,
  type HoldSalaryInput,
  type HoldSalaryValues,
} from '../schemas/holdSalary.schema';
import type { PayrollEntry } from '../types/payroll.types';

interface HoldSalaryDialogProps {
  entry: PayrollEntry | null;
  onOpenChange: (open: boolean) => void;
}

export function HoldSalaryDialog({ entry, onOpenChange }: HoldSalaryDialogProps) {
  const format = useFormatters();
  return (
    <FormDialog
      open={entry !== null}
      onOpenChange={onOpenChange}
      title="Hold salary"
      description={
        entry
          ? `${entry.employee.fullName}'s net pay of ${format.currency(entry.net)} stays out of the bank file until released.`
          : undefined
      }
    >
      {entry && <HoldSalaryForm entry={entry} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function HoldSalaryForm({ entry, onClose }: { entry: PayrollEntry; onClose: () => void }) {
  const hold = useHoldSalary();
  const form = useZodForm<HoldSalaryInput, HoldSalaryValues>(holdSalarySchema);
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async ({ reason }) => {
    try {
      await hold.mutateAsync({ entry, hold: true, reason });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <SelectField name="reason" label="Reason" required options={HOLD_REASON_OPTIONS} />
        <FormActions submitLabel="Hold salary" onCancel={onClose} pending={hold.isPending} />
      </form>
    </FormProvider>
  );
}
