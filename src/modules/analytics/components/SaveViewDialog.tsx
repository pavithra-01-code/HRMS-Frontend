import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import {
  CHART_TYPE_LABELS,
  DIMENSION_LABELS,
  METRIC_META,
  type ChartType,
} from '../constants/analytics.constants';
import { useSaveView } from '../hooks/useAnalytics';
import {
  saveViewSchema,
  type SaveViewInput,
  type SaveViewValues,
} from '../schemas/analytics.schema';
import type { ExploreQuery, SavedView } from '../types/analytics.types';

interface SaveViewDialogProps {
  open: boolean;
  query: ExploreQuery;
  chartType: ChartType;
  onOpenChange: (open: boolean) => void;
  onSaved: (view: SavedView) => void;
}

export function SaveViewDialog({
  open,
  query,
  chartType,
  onOpenChange,
  onSaved,
}: SaveViewDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Save view"
      description={`${METRIC_META[query.metric].label} by ${DIMENSION_LABELS[
        query.dimension
      ].toLowerCase()}, last ${query.months} months, ${CHART_TYPE_LABELS[chartType].toLowerCase()} chart.`}
    >
      {open && (
        <SaveViewForm
          query={query}
          chartType={chartType}
          onClose={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      )}
    </FormDialog>
  );
}

function SaveViewForm({
  query,
  chartType,
  onClose,
  onSaved,
}: {
  query: ExploreQuery;
  chartType: ChartType;
  onClose: () => void;
  onSaved: (view: SavedView) => void;
}) {
  const save = useSaveView();
  const form = useZodForm<SaveViewInput, SaveViewValues>(saveViewSchema, {
    defaultValues: {
      name: `${METRIC_META[query.metric].label} by ${DIMENSION_LABELS[query.dimension].toLowerCase()}`,
    },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      onSaved(await save.mutateAsync({ ...query, chartType, name: values.name }));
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
          label="View name"
          required
          placeholder="e.g. Sales attrition, last 12 months"
        />
        <FormActions submitLabel="Save view" onCancel={onClose} pending={save.isPending} />
      </form>
    </FormProvider>
  );
}
