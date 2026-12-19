import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import {
  HOLIDAY_TYPE_META,
  HOLIDAY_TYPE_OPTIONS,
  HOLIDAY_TYPES,
} from '../constants/holidays.constants';
import { useAddHoliday } from '../hooks/useHolidays';
import { holidaySchema, type HolidayInput, type HolidayValues } from '../schemas/holiday.schema';
import type { HolidayCalendar } from '../types/holidays.types';

interface AddHolidayDialogProps {
  calendar: HolidayCalendar | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddHolidayDialog({ calendar, open, onOpenChange }: AddHolidayDialogProps) {
  return (
    <FormDialog
      open={open && calendar !== null}
      onOpenChange={onOpenChange}
      title="Add holiday"
      description={calendar ? `${calendar.name} · ${calendar.year}` : undefined}
    >
      {calendar && <AddHolidayForm calendar={calendar} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function AddHolidayForm({ calendar, onClose }: { calendar: HolidayCalendar; onClose: () => void }) {
  const add = useAddHoliday();
  const form = useZodForm<HolidayInput, HolidayValues>(holidaySchema, {
    defaultValues: { type: 'PUBLIC' },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await add.mutateAsync({ calendarId: calendar.id, ...values });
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
          label="Holiday name"
          required
          className="sm:col-span-2"
          placeholder="e.g. Diwali"
        />
        <DateField name="date" label="Date" required description={`Within ${calendar.year}.`} />
        <SelectField name="type" label="Type" required options={HOLIDAY_TYPE_OPTIONS} />
        <ul className="space-y-1 text-xs text-muted-foreground sm:col-span-2">
          {HOLIDAY_TYPES.map((type) => (
            <li key={type}>
              <span className="font-medium text-foreground">{HOLIDAY_TYPE_META[type].label}:</span>{' '}
              {HOLIDAY_TYPE_META[type].description}
            </li>
          ))}
        </ul>
        <div className="sm:col-span-2">
          <FormActions submitLabel="Add holiday" onCancel={onClose} pending={add.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
