import { FormProvider, useWatch } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { FormField } from '@/components/forms/FormField';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import {
  BUILDER_SOURCE_META,
  REPORT_SCHEDULE_OPTIONS,
  SHAREABLE_ROLE_LABELS,
  SHAREABLE_ROLES,
  type ShareableRole,
} from '../../constants/reports.constants';
import { useSaveCustomReport } from '../../hooks/useReports';
import {
  saveCustomReportSchema,
  type SaveCustomReportInput,
  type SaveCustomReportValues,
} from '../../schemas/customReport.schema';
import type { BuilderConfig, CustomReport } from '../../types/reports.types';

interface SaveReportDialogProps {
  open: boolean;
  config: BuilderConfig;
  onOpenChange: (open: boolean) => void;
  onSaved: (report: CustomReport) => void;
}

export function SaveReportDialog({ open, config, onOpenChange, onSaved }: SaveReportDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Save report"
      description={`${BUILDER_SOURCE_META[config.source].label} report with ${config.columns.length} columns. Saved reports keep their filters and can be emailed on a schedule.`}
    >
      {open && (
        <SaveReportForm config={config} onClose={() => onOpenChange(false)} onSaved={onSaved} />
      )}
    </FormDialog>
  );
}

function SaveReportForm({
  config,
  onClose,
  onSaved,
}: {
  config: BuilderConfig;
  onClose: () => void;
  onSaved: (report: CustomReport) => void;
}) {
  const save = useSaveCustomReport();
  const form = useZodForm<SaveCustomReportInput, SaveCustomReportValues>(saveCustomReportSchema, {
    defaultValues: { sharedWith: ['HR_ADMIN'], schedule: 'NONE' },
  });
  const applyServerErrors = useServerErrors(form);
  const schedule = useWatch({ control: form.control, name: 'schedule' });

  const submit = form.handleSubmit(async (values) => {
    try {
      onSaved(await save.mutateAsync({ ...values, config }));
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
          label="Report name"
          required
          placeholder="e.g. Sales joiners this quarter"
        />
        <FormField name="sharedWith" label="Share with">
          {(field, a11y) => {
            const selected: ShareableRole[] = Array.isArray(field.value) ? field.value : [];
            const toggle = (role: ShareableRole, checked: boolean) =>
              field.onChange(
                checked ? [...selected, role] : selected.filter((item) => item !== role),
              );
            return (
              <div
                id={a11y.id}
                role="group"
                aria-label="Share with roles"
                aria-describedby={a11y['aria-describedby']}
                className="grid grid-cols-2 gap-2 rounded-lg border p-3"
              >
                {SHAREABLE_ROLES.map((role) => {
                  const id = `${a11y.id}-${role}`;
                  return (
                    <div key={role} className="flex items-center gap-2">
                      <Checkbox
                        id={id}
                        checked={selected.includes(role)}
                        onCheckedChange={(checked) => toggle(role, checked === true)}
                        onBlur={field.onBlur}
                      />
                      <Label htmlFor={id} className="font-normal">
                        {SHAREABLE_ROLE_LABELS[role]}
                      </Label>
                    </div>
                  );
                })}
              </div>
            );
          }}
        </FormField>
        <SelectField
          name="schedule"
          label="Schedule"
          required
          options={REPORT_SCHEDULE_OPTIONS}
          description="Scheduled reports are generated on the server and emailed as CSV."
        />
        {schedule !== 'NONE' && (
          <TextField
            name="recipients"
            label="Email recipients"
            required
            multiline
            placeholder="hr.ops@company.com, finance@company.com"
            description="Separate addresses with commas."
          />
        )}
        <FormActions submitLabel="Save report" onCancel={onClose} pending={save.isPending} />
      </form>
    </FormProvider>
  );
}
