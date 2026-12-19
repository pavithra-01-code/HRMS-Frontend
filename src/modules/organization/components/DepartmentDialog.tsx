import { FormProvider } from 'react-hook-form';

import { DEFAULT_DEPARTMENT_ICON } from '@/components/common/departmentIcons';
import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { NONE } from '../constants/orgSettings.constants';
import { useSaveDepartment } from '../hooks/useOrgSettings';
import {
  departmentSchema,
  type DepartmentFormInput,
  type DepartmentFormValues,
} from '../schemas/orgSettings.schema';
import type { DepartmentHead, OrgDepartment } from '../types/orgSettings.types';
import { wouldCreateCycle } from '../utils/orgSettings';

import { DepartmentIconField } from './DepartmentIconField';

interface DepartmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null to create a department. */
  department: OrgDepartment | null;
  departments: OrgDepartment[];
  people: DepartmentHead[];
}

export function DepartmentDialog({
  open,
  onOpenChange,
  department,
  ...lookups
}: DepartmentDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={department ? `Edit ${department.name}` : 'New department'}
      description="Departments group people for reporting, approvals and cost allocation."
    >
      {open && (
        <DepartmentForm department={department} onClose={() => onOpenChange(false)} {...lookups} />
      )}
    </FormDialog>
  );
}

function DepartmentForm({
  department,
  departments,
  people,
  onClose,
}: Omit<DepartmentDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const save = useSaveDepartment();
  const form = useZodForm<DepartmentFormInput, DepartmentFormValues>(departmentSchema, {
    defaultValues: {
      name: department?.name,
      code: department?.code,
      icon: department?.icon ?? DEFAULT_DEPARTMENT_ICON,
      headId: department?.head?.id ?? NONE,
      parentId: department?.parentId ?? NONE,
      costCentre: department?.costCentre,
    },
  });
  const applyServerErrors = useServerErrors(form);

  const parentOptions = [
    { value: NONE, label: 'None (top level)' },
    ...departments
      .filter(
        (item) =>
          item.status === 'ACTIVE' && !wouldCreateCycle(departments, department?.id, item.id),
      )
      .map((item) => ({ value: item.id, label: item.name })),
  ];
  const headOptions = [
    { value: NONE, label: 'Not assigned' },
    ...people.map((person) => ({
      value: person.id,
      label: `${person.fullName} · ${person.designation}`,
    })),
  ];

  const submit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        ...values,
        headId: values.headId === NONE ? undefined : values.headId,
        parentId: values.parentId === NONE ? undefined : values.parentId,
        departmentId: department?.id,
      });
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
          label="Department name"
          required
          autoComplete="off"
          className="sm:col-span-2"
          placeholder="e.g. Data Platform"
        />
        <TextField name="code" label="Code" required autoComplete="off" placeholder="DATA" />
        <TextField
          name="costCentre"
          label="Cost centre"
          required
          autoComplete="off"
          placeholder="CC-1130"
        />
        <SelectField name="parentId" label="Parent department" options={parentOptions} />
        <SelectField name="headId" label="Department head" options={headOptions} />
        <DepartmentIconField name="icon" label="Icon" required className="sm:col-span-2" />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel={department ? 'Save department' : 'Create department'}
            onCancel={onClose}
            pending={save.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
