import { MapPin } from 'lucide-react';
import { useMemo } from 'react';
import { FormProvider, useFieldArray, useWatch } from 'react-hook-form';

import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Card, CardContent } from '@/components/ui/card';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { WEEKLY_OFF_OPTIONS, WEEKLY_OFF_PATTERNS } from '../constants/time.constants';
import { useReportDirty } from '../hooks/useGuardedTabs';
import { useSaveWeeklyOff } from '../hooks/useTimeMasters';
import { weeklyOffSchema, type WeeklyOffInput, type WeeklyOffValues } from '../schemas/time.schema';
import type { WeeklyOffSettings } from '../types/time.types';
import { workingDaysInMonth } from '../utils/timeMasters';

import { SettingsSaveBar } from './SettingsSaveBar';

const FORM_ID = 'weekly-off-form';

const toFormValues = (settings: WeeklyOffSettings): WeeklyOffInput => ({
  policies: settings.policies.map((policy) => ({
    locationId: policy.locationId,
    pattern: policy.pattern,
    holidayCalendar: policy.holidayCalendar,
    optionalHolidays: policy.optionalHolidays,
  })),
});

const isPattern = (value: unknown) => WEEKLY_OFF_PATTERNS.find((pattern) => pattern === value);

interface WeeklyOffFormProps {
  settings: WeeklyOffSettings;
  canEdit: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

export function WeeklyOffForm({ settings, canEdit, onDirtyChange }: WeeklyOffFormProps) {
  const format = useFormatters();
  const save = useSaveWeeklyOff();
  const values = useMemo(() => toFormValues(settings), [settings]);
  const form = useZodForm<WeeklyOffInput, WeeklyOffValues>(weeklyOffSchema, { values });
  const applyServerErrors = useServerErrors(form);
  const dirty = form.formState.isDirty;
  useReportDirty(dirty, onDirtyChange);

  const { fields } = useFieldArray({ control: form.control, name: 'policies' });
  const watched = useWatch({ control: form.control, name: 'policies' });
  const calendarOptions = settings.calendars.map((calendar) => ({
    value: calendar,
    label: calendar,
  }));

  const today = new Date();
  const monthLabel = format.pattern(today, 'MMMM');

  const submit = form.handleSubmit(async (submitted) => {
    try {
      await save.mutateAsync(submitted);
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form id={FORM_ID} onSubmit={submit} noValidate className="space-y-5">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {fields.map((field, index) => {
            const policy = settings.policies.find((item) => item.locationId === field.locationId);
            const pattern = isPattern(watched[index]?.pattern);
            const workingDays = pattern
              ? workingDaysInMonth(pattern, today.getFullYear(), today.getMonth())
              : undefined;
            return (
              <Card key={field.id} className="min-w-0">
                <CardContent className="space-y-4 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                        <MapPin className="size-[18px]" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold">
                          {policy?.locationName ?? field.locationId}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{policy?.state}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold tabular-nums">
                        {workingDays === undefined ? '—' : format.number(workingDays)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        working days in {monthLabel}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_8rem]">
                    <SelectField
                      name={`policies.${index}.pattern`}
                      label="Weekly off"
                      required
                      options={WEEKLY_OFF_OPTIONS}
                      disabled={!canEdit}
                    />
                    <SelectField
                      name={`policies.${index}.holidayCalendar`}
                      label="Holiday calendar"
                      required
                      options={calendarOptions}
                      disabled={!canEdit}
                    />
                    <TextField
                      name={`policies.${index}.optionalHolidays`}
                      label="Optional holidays"
                      type="number"
                      required
                      disabled={!canEdit}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <SettingsSaveBar
          formId={FORM_ID}
          dirty={dirty}
          pending={save.isPending}
          canEdit={canEdit}
          onDiscard={() => form.reset()}
          lastSaved={`Last saved ${format.dateTime(settings.updatedAt)} by ${settings.updatedBy}`}
        />
      </form>
    </FormProvider>
  );
}
