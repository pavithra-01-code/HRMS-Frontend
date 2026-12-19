import { UserPlus } from 'lucide-react';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { notify } from '@/services/notification/toast.service';

import { useCreateEmployee } from '../queries/employee.mutations';
import type { Employee } from '../types/employee.types';

import { EmployeeForm } from './EmployeeForm';

interface AddEmployeeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after the record is saved and the dialog closes. */
  onCreated?: (employee: Employee) => void;
}

/** Same multi-step flow as the add-employee page, in a modal. */
export function AddEmployeeDialog({ open, onOpenChange, onCreated }: AddEmployeeDialogProps) {
  const createEmployee = useCreateEmployee();

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Add employee"
      description="Create a new employee record."
      width="2xl"
      summary={
        <CompactSummaryCard
          icon={<UserPlus className="size-5" />}
          title="New employee"
          subtitle="Multi-step profile and employment details"
        />
      }
    >
      {open ? (
        <EmployeeForm
          key="add-employee"
          submitLabel="Add employee"
          pending={createEmployee.isPending}
          onCancel={() => onOpenChange(false)}
          onSubmit={async (values) => {
            const employee = await createEmployee.mutateAsync(values);
            notify.success(`${employee.fullName} added`);
            onOpenChange(false);
            onCreated?.(employee);
          }}
        />
      ) : null}
    </CompactFormSheet>
  );
}
