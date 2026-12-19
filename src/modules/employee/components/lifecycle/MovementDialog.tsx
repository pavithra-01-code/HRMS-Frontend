import { addMonths, startOfMonth } from 'date-fns';
import { FormProvider, useWatch } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { toISODate } from '@/utils/date/parseDate';

import { MOVEMENT_TYPE_META, MOVEMENT_TYPES } from '../../constants/lifecycle.constants';
import { useDepartmentOptions } from '../../hooks/useDepartmentOptions';
import { useEmployees } from '../../hooks/useEmployees';
import { useCreateMovement } from '../../hooks/useLifecycle';
import {
  movementSchema,
  type MovementFormInput,
  type MovementFormValues,
} from '../../schemas/movement.schema';

const EMPLOYEE_PICKER_PARAMS = { page: 1, pageSize: 500, sortBy: 'fullName' } as const;
const TYPE_OPTIONS = MOVEMENT_TYPES.map((type) => ({
  value: type,
  label: MOVEMENT_TYPE_META[type].label,
}));

interface MovementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MovementDialog({ open, onOpenChange }: MovementDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New movement"
      description="Promote, transfer or change the role of an employee. It goes for approval first."
    >
      {open && <MovementForm onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function MovementForm({ onClose }: { onClose: () => void }) {
  const employees = useEmployees(EMPLOYEE_PICKER_PARAMS);
  const departments = useDepartmentOptions();
  const create = useCreateMovement();
  const form = useZodForm<MovementFormInput, MovementFormValues>(movementSchema, {
    defaultValues: {
      type: 'PROMOTION',
      effectiveDate: toISODate(startOfMonth(addMonths(new Date(), 1))),
    },
  });
  const applyServerErrors = useServerErrors(form);
  const employeeId = useWatch({ control: form.control, name: 'employeeId' });
  const selected = employees.data?.items.find((employee) => employee.id === employeeId);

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
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="employeeId"
          label="Employee"
          required
          className="sm:col-span-2"
          placeholder={employees.isPending ? 'Loading employees…' : 'Choose an employee'}
          options={(employees.data?.items ?? []).map((employee) => ({
            value: employee.id,
            label: `${employee.fullName} · ${employee.code}`,
          }))}
          description={selected && `Currently ${selected.designation}, ${selected.departmentName}`}
        />
        <SelectField name="type" label="Movement type" required options={TYPE_OPTIONS} />
        <DateField name="effectiveDate" label="Effective from" required />
        <SelectField
          name="departmentId"
          label="New department"
          required
          options={departments.data ?? []}
        />
        <TextField name="designation" label="New designation" required autoComplete="off" />
        <TextField
          name="salaryChange"
          label="Salary revision (%)"
          type="number"
          placeholder="0"
          className="sm:col-span-2"
          description="Leave empty when the salary stays the same."
        />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel="Send for approval"
            onCancel={onClose}
            pending={create.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
