import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import {
  ADJUSTMENT_KIND_OPTIONS,
  ADJUSTMENT_REASON_OPTIONS,
  MAX_ADJUSTMENT_DAYS,
} from '../constants/leave.constants';
import { useAdjustBalance } from '../hooks/useLeaveBalances';
import {
  adjustBalanceSchema,
  type AdjustBalanceInput,
  type AdjustBalanceValues,
} from '../schemas/adjustBalance.schema';
import type { EmployeeBalances, LeavePolicy } from '../types/leave.types';

interface AdjustBalanceDialogProps {
  employee: EmployeeBalances | null;
  policies: readonly LeavePolicy[];
  onOpenChange: (open: boolean) => void;
}

export function AdjustBalanceDialog({
  employee,
  policies,
  onOpenChange,
}: AdjustBalanceDialogProps) {
  return (
    <FormDialog
      open={employee !== null}
      onOpenChange={onOpenChange}
      title="Adjust leave balance"
      description={
        employee
          ? `${employee.employee.fullName} · the change is logged and shown on their leave statement.`
          : undefined
      }
    >
      {employee && (
        <AdjustBalanceForm
          employee={employee}
          policies={policies}
          onClose={() => onOpenChange(false)}
        />
      )}
    </FormDialog>
  );
}

function AdjustBalanceForm({
  employee,
  policies,
  onClose,
}: {
  employee: EmployeeBalances;
  policies: readonly LeavePolicy[];
  onClose: () => void;
}) {
  const adjust = useAdjustBalance();
  const form = useZodForm<AdjustBalanceInput, AdjustBalanceValues>(adjustBalanceSchema, {
    defaultValues: { code: policies[0]?.code, kind: 'CREDIT' },
  });
  const applyServerErrors = useServerErrors(form);
  const policyOptions = policies.map((policy) => {
    const available = employee.balances.find((item) => item.code === policy.code)?.available;
    return {
      value: policy.code,
      label: available === undefined ? policy.name : `${policy.name} · ${available} available`,
    };
  });

  const submit = form.handleSubmit(async (values) => {
    try {
      await adjust.mutateAsync({ employeeId: employee.employee.id, ...values });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="code"
          label="Leave type"
          required
          className="sm:col-span-2"
          options={policyOptions}
        />
        <SelectField name="kind" label="Adjustment" required options={ADJUSTMENT_KIND_OPTIONS} />
        <TextField
          name="days"
          label="Days"
          type="number"
          required
          description={`Whole or half days, up to ${MAX_ADJUSTMENT_DAYS}.`}
        />
        <SelectField
          name="reason"
          label="Reason"
          required
          className="sm:col-span-2"
          options={ADJUSTMENT_REASON_OPTIONS}
        />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel="Save adjustment"
            onCancel={onClose}
            pending={adjust.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
