import { ShieldCheck } from 'lucide-react';
import { FormProvider, useWatch } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import {
  CALCULATION_OPTIONS,
  COMPONENT_TYPE_META,
  COMPONENT_TYPE_OPTIONS,
} from '../constants/payroll.constants';
import { useSaveComponent } from '../hooks/usePayrollConfig';
import {
  salaryComponentSchema,
  type SalaryComponentInput,
  type SalaryComponentValues,
} from '../schemas/payroll.schema';
import type { SalaryComponent } from '../types/payroll.types';

import { SettingSwitch } from './SettingSwitch';

interface ComponentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null to add a component. */
  component: SalaryComponent | null;
}

export function ComponentDialog({ open, onOpenChange, component }: ComponentDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={component ? `Edit ${component.name}` : 'New salary component'}
      description="Components make up salary structures and appear as lines on the payslip."
      className="sm:max-w-2xl"
    >
      {open && <ComponentForm component={component} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function ComponentForm({
  component,
  onClose,
}: {
  component: SalaryComponent | null;
  onClose: () => void;
}) {
  const save = useSaveComponent();
  const form = useZodForm<SalaryComponentInput, SalaryComponentValues>(salaryComponentSchema, {
    defaultValues: component
      ? {
          name: component.name,
          code: component.code,
          type: component.type,
          calculation: component.calculation,
          value: component.value,
          formula: component.formula,
          taxable: component.taxable,
          pfApplicable: component.pfApplicable,
          onPayslip: component.onPayslip,
          active: component.active,
        }
      : {
          type: 'EARNING',
          calculation: 'FIXED',
          value: 0,
          taxable: true,
          pfApplicable: false,
          onPayslip: true,
          active: true,
        },
  });
  const applyServerErrors = useServerErrors(form);
  const calculation = useWatch({ control: form.control, name: 'calculation' });
  const locked = component?.statutory ?? false;

  const submit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        ...values,
        formula: values.calculation === 'FORMULA' ? values.formula : undefined,
        componentId: component?.id,
      });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        {locked && component && (
          <div className="flex items-start gap-2 rounded-lg bg-info/10 px-3 py-2.5 text-[13px] text-info sm:col-span-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {`${component.code} is a statutory ${COMPONENT_TYPE_META[component.type].label.toLowerCase()}. `}
              Its code and type are fixed and its rate is set on the Statutory tab.
            </span>
          </div>
        )}
        <TextField
          name="name"
          label="Name"
          required
          autoComplete="off"
          placeholder="e.g. Internet allowance"
        />
        {!locked && (
          <TextField name="code" label="Code" required autoComplete="off" placeholder="INTERNET" />
        )}
        {!locked && (
          <SelectField name="type" label="Type" required options={COMPONENT_TYPE_OPTIONS} />
        )}
        <SelectField
          name="calculation"
          label="Calculation"
          required
          options={CALCULATION_OPTIONS}
        />
        <TextField
          name="value"
          label={
            calculation === 'FIXED'
              ? 'Amount a month'
              : calculation === 'FORMULA'
                ? 'Reference value'
                : 'Percentage'
          }
          type="number"
          required
        />
        {calculation === 'FORMULA' && (
          <TextField
            name="formula"
            label="Formula"
            required
            multiline
            placeholder="e.g. Basic × 4.81% (gratuity accrual)"
            className="sm:col-span-2"
          />
        )}
        <SettingSwitch
          name="taxable"
          label="Taxable"
          description="Counts towards taxable income."
        />
        <SettingSwitch
          name="pfApplicable"
          label="Counts towards PF wages"
          description="Earnings only."
        />
        <SettingSwitch name="onPayslip" label="Show on payslip" />
        {!locked && <SettingSwitch name="active" label="Active" />}
        <div className="sm:col-span-2">
          <FormActions
            submitLabel={component ? 'Save component' : 'Add component'}
            onCancel={onClose}
            pending={save.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
