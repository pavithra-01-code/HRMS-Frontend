import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';

import {
  ATTENDANCE_STATUS_META,
  MARKABLE_STATUSES,
  type MarkableStatus,
} from '../constants/attendance.constants';
import { useMarkAttendance } from '../hooks/useAttendance';
import {
  markAttendanceSchema,
  type MarkAttendanceInput,
  type MarkAttendanceValues,
} from '../schemas/markAttendance.schema';
import type { AttendanceRecord } from '../types/attendance.types';

const STATUS_OPTIONS = MARKABLE_STATUSES.map((status) => ({
  value: status,
  label: ATTENDANCE_STATUS_META[status].label,
}));

export interface MarkRequest {
  record: AttendanceRecord;
  status: MarkableStatus;
}

interface MarkAttendanceDialogProps {
  request: MarkRequest | null;
  date: string;
  onOpenChange: (open: boolean) => void;
}

export function MarkAttendanceDialog({ request, date, onOpenChange }: MarkAttendanceDialogProps) {
  const format = useFormatters();
  return (
    <FormDialog
      open={request !== null}
      onOpenChange={onOpenChange}
      title="Correct attendance"
      description={
        request
          ? `${request.record.employee.fullName} · ${format.pattern(date, 'EEEE, d MMMM yyyy')}`
          : undefined
      }
    >
      {request && <MarkAttendanceForm request={request} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function MarkAttendanceForm({ request, onClose }: { request: MarkRequest; onClose: () => void }) {
  const mark = useMarkAttendance();
  const form = useZodForm<MarkAttendanceInput, MarkAttendanceValues>(markAttendanceSchema, {
    defaultValues: { status: request.status },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await mark.mutateAsync({ record: request.record, ...values });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <SelectField name="status" label="Mark as" required options={STATUS_OPTIONS} />
        <TextField
          name="reason"
          label="Reason"
          required
          multiline
          placeholder="e.g. Biometric device was down; manager confirmed the employee was in office."
          description="Kept on the attendance audit trail and shown to the employee."
        />
        <FormActions submitLabel="Save correction" onCancel={onClose} pending={mark.isPending} />
      </form>
    </FormProvider>
  );
}
