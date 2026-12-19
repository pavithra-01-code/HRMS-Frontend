import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { toISODate } from '@/utils/date/parseDate';

import { FILING_TYPE_META } from '../constants/reports.constants';
import { useFileFiling } from '../hooks/useReports';
import {
  fileFilingSchema,
  type FileFilingInput,
  type FileFilingValues,
} from '../schemas/fileFiling.schema';
import type { Filing } from '../types/reports.types';

interface FileFilingDialogProps {
  filing: Filing | null;
  onOpenChange: (open: boolean) => void;
}

export function FileFilingDialog({ filing, onOpenChange }: FileFilingDialogProps) {
  return (
    <FormDialog
      open={filing !== null}
      onOpenChange={onOpenChange}
      title={filing ? `Mark ${FILING_TYPE_META[filing.type].label} as filed` : ''}
      description="Record the acknowledgement from the portal so auditors can trace it."
    >
      {filing && <FileFilingForm filing={filing} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function FileFilingForm({ filing, onClose }: { filing: Filing; onClose: () => void }) {
  const format = useFormatters();
  const file = useFileFiling();
  const form = useZodForm<FileFilingInput, FileFilingValues>(fileFilingSchema, {
    defaultValues: { filedOn: toISODate(new Date()) },
  });
  const applyServerErrors = useServerErrors(form);
  const meta = FILING_TYPE_META[filing.type];

  const submit = form.handleSubmit(async (values) => {
    try {
      await file.mutateAsync({ ...values, filing });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-muted px-3 py-2.5 text-[13px] sm:col-span-2">
          <div>
            <dt className="text-xs text-muted-foreground">Period</dt>
            <dd className="font-medium">{filing.period}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              {filing.amount === undefined ? 'Due' : 'Amount'}
            </dt>
            <dd className="font-medium tabular-nums">
              {filing.amount === undefined
                ? format.date(filing.dueDate)
                : format.currency(filing.amount)}
            </dd>
          </div>
        </dl>
        <TextField
          name="reference"
          label="Acknowledgement number"
          required
          placeholder={`${meta.form} reference`}
        />
        <DateField name="filedOn" label="Filed on" required />
        <div className="sm:col-span-2">
          <FormActions submitLabel="Mark filed" onCancel={onClose} pending={file.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
