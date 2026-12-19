import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import {
  LEAVE_ACCRUAL_OPTIONS,
  LEAVE_EMPLOYMENT_OPTIONS,
  LEAVE_GENDER_OPTIONS,
} from '../constants/time.constants';
import { useSaveLeaveType } from '../hooks/useTimeMasters';
import {
  leaveTypeSchema,
  type LeaveTypeFormInput,
  type LeaveTypeFormValues,
} from '../schemas/time.schema';
import type { LeaveType } from '../types/time.types';

import { SettingSwitch } from './SettingSwitch';

interface LeaveTypeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null to add a leave type. */
  leaveType: LeaveType | null;
}

export function LeaveTypeDialog({ open, onOpenChange, leaveType }: LeaveTypeDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={leaveType ? `Edit ${leaveType.name}` : 'New leave type'}
      description="Changes to quota and accrual apply from the next accrual run; balances already credited stay."
      className="sm:max-w-2xl"
    >
      {open && <LeaveTypeForm leaveType={leaveType} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function LeaveTypeForm({
  leaveType,
  onClose,
}: {
  leaveType: LeaveType | null;
  onClose: () => void;
}) {
  const save = useSaveLeaveType();
  const form = useZodForm<LeaveTypeFormInput, LeaveTypeFormValues>(leaveTypeSchema, {
    defaultValues: leaveType
      ? {
          code: leaveType.code,
          name: leaveType.name,
          annualQuota: leaveType.annualQuota,
          accrual: leaveType.accrual,
          carryForwardCap: leaveType.carryForwardCap,
          encashable: leaveType.encashable,
          gender: leaveType.gender,
          employmentScope: leaveType.employmentScope,
          paid: leaveType.paid,
          active: leaveType.active,
        }
      : {
          annualQuota: 12,
          accrual: 'MONTHLY',
          carryForwardCap: 0,
          encashable: false,
          gender: 'ALL',
          employmentScope: 'PERMANENT',
          paid: true,
          active: true,
        },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ ...values, leaveTypeId: leaveType?.id });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="name"
          label="Name"
          required
          autoComplete="off"
          placeholder="e.g. Bereavement leave"
        />
        <TextField name="code" label="Code" required autoComplete="off" placeholder="BL" />
        <TextField
          name="annualQuota"
          label="Annual quota (days)"
          type="number"
          required
          description="0 for leave earned per event (comp-off) or unlimited unpaid leave."
        />
        <SelectField name="accrual" label="Accrual" required options={LEAVE_ACCRUAL_OPTIONS} />
        <TextField name="carryForwardCap" label="Carry-forward cap (days)" type="number" required />
        <SelectField
          name="employmentScope"
          label="Employment type"
          required
          options={LEAVE_EMPLOYMENT_OPTIONS}
        />
        <SelectField
          name="gender"
          label="Applies to"
          required
          options={LEAVE_GENDER_OPTIONS}
          className="sm:col-span-2"
        />
        <SettingSwitch
          name="paid"
          label="Paid leave"
          description="Unpaid days are deducted as LOP."
        />
        <SettingSwitch
          name="encashable"
          label="Encashable"
          description="Unused balance is paid out at year end or exit."
        />
        <SettingSwitch
          name="active"
          label="Active"
          description="Inactive types cannot be applied for."
          className="sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel={leaveType ? 'Save leave type' : 'Add leave type'}
            onCancel={onClose}
            pending={save.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
