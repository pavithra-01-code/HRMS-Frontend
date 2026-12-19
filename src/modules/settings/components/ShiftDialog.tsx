import { Moon } from 'lucide-react';
import { FormProvider, useWatch } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { useSaveShift } from '../hooks/useTimeMasters';
import { shiftSchema, type ShiftFormInput, type ShiftFormValues } from '../schemas/time.schema';
import type { Shift } from '../types/time.types';
import {
  crossesMidnight,
  formatDuration,
  isValidTime,
  netShiftMinutes,
  shiftSpanMinutes,
} from '../utils/timeMasters';

import { SettingSwitch } from './SettingSwitch';

interface ShiftDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null to add a shift. */
  shift: Shift | null;
}

export function ShiftDialog({ open, onOpenChange, shift }: ShiftDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={shift ? `Edit ${shift.name} shift` : 'New shift'}
      description="An end time earlier than the start runs past midnight into the next day."
    >
      {open && <ShiftForm shift={shift} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function ShiftForm({ shift, onClose }: { shift: Shift | null; onClose: () => void }) {
  const save = useSaveShift();
  const form = useZodForm<ShiftFormInput, ShiftFormValues>(shiftSchema, {
    defaultValues: shift
      ? {
          code: shift.code,
          name: shift.name,
          start: shift.start,
          end: shift.end,
          breakMinutes: shift.breakMinutes,
          nightAllowance: shift.nightAllowance,
          active: shift.active,
        }
      : { start: '09:30', end: '18:30', breakMinutes: 60, nightAllowance: false, active: true },
  });
  const applyServerErrors = useServerErrors(form);
  const [start = '', end = '', breakMinutes] = useWatch({
    control: form.control,
    name: ['start', 'end', 'breakMinutes'],
  });
  const timesValid = isValidTime(start) && isValidTime(end) && start !== end;

  const submit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ ...values, shiftId: shift?.id });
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
          label="Shift name"
          required
          autoComplete="off"
          placeholder="General"
        />
        <TextField name="code" label="Code" required autoComplete="off" placeholder="GEN" />
        <TextField name="start" label="Starts" type="time" required />
        <TextField name="end" label="Ends" type="time" required />
        <TextField
          name="breakMinutes"
          label="Break (minutes)"
          type="number"
          required
          className="sm:col-span-2"
        />

        <div
          aria-live="polite"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-muted/60 px-4 py-3 text-[13px] sm:col-span-2"
        >
          {timesValid ? (
            <>
              <span>
                Span{' '}
                <strong className="tabular-nums">
                  {formatDuration(shiftSpanMinutes(start, end))}
                </strong>
              </span>
              <span>
                Net{' '}
                <strong className="tabular-nums">
                  {formatDuration(netShiftMinutes(start, end, Number(breakMinutes) || 0))}
                </strong>
              </span>
              {crossesMidnight(start, end) && (
                <span className="inline-flex items-center gap-1 text-violet">
                  <Moon className="size-3.5" aria-hidden />
                  Ends next day
                </span>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">
              Pick a start and end time to see the duration.
            </span>
          )}
        </div>

        <SettingSwitch
          name="nightAllowance"
          label="Night allowance"
          description="Paid for each day worked on this shift."
        />
        <SettingSwitch
          name="active"
          label="Active"
          description="Inactive shifts cannot be rostered."
        />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel={shift ? 'Save shift' : 'Add shift'}
            onCancel={onClose}
            pending={save.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
