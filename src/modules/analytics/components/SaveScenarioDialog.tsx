import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { useSaveScenario } from '../hooks/useAnalytics';
import {
  saveScenarioSchema,
  type SaveScenarioInput,
  type SaveScenarioValues,
} from '../schemas/analytics.schema';
import type { ScenarioInputs } from '../types/analytics.types';

interface SaveScenarioDialogProps {
  open: boolean;
  inputs: ScenarioInputs;
  onOpenChange: (open: boolean) => void;
}

export function SaveScenarioDialog({ open, inputs, onOpenChange }: SaveScenarioDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Save scenario"
      description={`${inputs.hiresPerQuarter} hires a quarter, ${inputs.incrementPct}% increment, ${inputs.attritionPct}% attrition and ${inputs.benefitsUpliftPct}% benefits uplift.`}
    >
      {open && <SaveScenarioForm inputs={inputs} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function SaveScenarioForm({ inputs, onClose }: { inputs: ScenarioInputs; onClose: () => void }) {
  const save = useSaveScenario();
  const form = useZodForm<SaveScenarioInput, SaveScenarioValues>(saveScenarioSchema, {
    defaultValues: {},
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ name: values.name, inputs });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <TextField
          name="name"
          label="Scenario name"
          required
          placeholder="e.g. FY27 budget, moderate hiring"
        />
        <FormActions submitLabel="Save scenario" onCancel={onClose} pending={save.isPending} />
      </form>
    </FormProvider>
  );
}
