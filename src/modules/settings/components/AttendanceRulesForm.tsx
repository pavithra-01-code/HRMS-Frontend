import { Clock3 } from 'lucide-react';
import { useMemo } from 'react';
import { FormProvider, useWatch } from 'react-hook-form';

import { TextField } from '@/components/forms/TextField';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { useReportDirty } from '../hooks/useGuardedTabs';
import { useSaveAttendanceRules } from '../hooks/useTimeMasters';
import {
  attendanceRulesSchema,
  type AttendanceRulesInput,
  type AttendanceRulesValues,
} from '../schemas/time.schema';
import type { AttendanceRules, Shift } from '../types/time.types';
import { fromMinutes, toMinutes } from '../utils/timeMasters';

import { SettingsSaveBar } from './SettingsSaveBar';
import { SettingSwitch } from './SettingSwitch';

const FORM_ID = 'attendance-rules-form';

const toFormValues = (rules: AttendanceRules): AttendanceRulesInput => ({
  graceMinutes: rules.graceMinutes,
  halfDayHours: rules.halfDayHours,
  fullDayHours: rules.fullDayHours,
  lateMarksPerHalfDay: rules.lateMarksPerHalfDay,
  overtimeEnabled: rules.overtimeEnabled,
  overtimeAfterHours: rules.overtimeAfterHours,
  geofenceRequired: rules.geofenceRequired,
  selfieRequired: rules.selfieRequired,
  regularisationsPerMonth: rules.regularisationsPerMonth,
});

interface AttendanceRulesFormProps {
  rules: AttendanceRules;
  /** The shift the "how a day is marked" example is worked against. */
  referenceShift?: Shift;
  canEdit: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

export function AttendanceRulesForm({
  rules,
  referenceShift,
  canEdit,
  onDirtyChange,
}: AttendanceRulesFormProps) {
  const format = useFormatters();
  const save = useSaveAttendanceRules();
  const values = useMemo(() => toFormValues(rules), [rules]);
  const form = useZodForm<AttendanceRulesInput, AttendanceRulesValues>(attendanceRulesSchema, {
    values,
  });
  const applyServerErrors = useServerErrors(form);
  const dirty = form.formState.isDirty;
  useReportDirty(dirty, onDirtyChange);

  const watched = useWatch({ control: form.control });
  const overtimeEnabled = Boolean(watched.overtimeEnabled);

  const submit = form.handleSubmit(async (submitted) => {
    try {
      await save.mutateAsync(submitted);
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form
        id={FORM_ID}
        onSubmit={submit}
        noValidate
        className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]"
      >
        <div className="min-w-0 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Day marking</CardTitle>
              <CardDescription>
                How worked hours and late check-ins turn into present, half day or absent.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                name="graceMinutes"
                label="Grace period (minutes)"
                type="number"
                required
                disabled={!canEdit}
                description="Check-ins within this window after shift start are on time."
              />
              <TextField
                name="lateMarksPerHalfDay"
                label="Late marks per half-day deduction"
                type="number"
                required
                disabled={!canEdit}
              />
              <TextField
                name="fullDayHours"
                label="Full day (hours)"
                type="number"
                required
                disabled={!canEdit}
              />
              <TextField
                name="halfDayHours"
                label="Half day from (hours)"
                type="number"
                required
                disabled={!canEdit}
                description="Less than this is marked absent."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Overtime</CardTitle>
              <CardDescription>
                Hours beyond the threshold go to the manager for approval.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SettingSwitch
                name="overtimeEnabled"
                label="Track overtime"
                description="Only for employees eligible under their grade."
                disabled={!canEdit}
              />
              <fieldset
                disabled={!canEdit || !overtimeEnabled}
                className="min-w-0 disabled:opacity-60"
              >
                <TextField
                  name="overtimeAfterHours"
                  label="Overtime after (hours worked)"
                  type="number"
                  required
                />
              </fieldset>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Check-in &amp; corrections</CardTitle>
              <CardDescription>
                Applies to the mobile app; biometric devices follow their own configuration.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SettingSwitch
                name="geofenceRequired"
                label="Require geo-fence"
                description="Check in only within a location's radius."
                disabled={!canEdit}
              />
              <SettingSwitch
                name="selfieRequired"
                label="Require selfie"
                description="Photo captured with each check-in."
                disabled={!canEdit}
              />
              <TextField
                name="regularisationsPerMonth"
                label="Regularisations per month"
                type="number"
                required
                disabled={!canEdit}
                description="Missed punches a person can correct without HR."
              />
            </CardContent>
          </Card>

          <SettingsSaveBar
            formId={FORM_ID}
            dirty={dirty}
            pending={save.isPending}
            canEdit={canEdit}
            onDiscard={() => form.reset()}
            lastSaved={`Last saved ${format.dateTime(rules.updatedAt)} by ${rules.updatedBy}`}
          />
        </div>

        <DayMarkingExample
          shift={referenceShift}
          graceMinutes={Number(watched.graceMinutes) || 0}
          halfDayHours={Number(watched.halfDayHours) || 0}
          fullDayHours={Number(watched.fullDayHours) || 0}
          lateMarks={Number(watched.lateMarksPerHalfDay) || 0}
          overtimeAfterHours={overtimeEnabled ? Number(watched.overtimeAfterHours) || 0 : undefined}
        />
      </form>
    </FormProvider>
  );
}

interface DayMarkingExampleProps {
  shift?: Shift;
  graceMinutes: number;
  halfDayHours: number;
  fullDayHours: number;
  lateMarks: number;
  overtimeAfterHours?: number;
}

function DayMarkingExample({
  shift,
  graceMinutes,
  halfDayHours,
  fullDayHours,
  lateMarks,
  overtimeAfterHours,
}: DayMarkingExampleProps) {
  const rows: { label: string; value: string; hint: string }[] = [
    { label: 'Absent', value: `< ${halfDayHours} h`, hint: 'Worked hours in the day' },
    {
      label: 'Half day',
      value: `${halfDayHours} – ${fullDayHours} h`,
      hint: 'Half a day of leave or LOP',
    },
    { label: 'Present', value: `≥ ${fullDayHours} h`, hint: 'Full day' },
    {
      label: 'Late marks',
      value: lateMarks ? `Every ${lateMarks}` : '—',
      hint: 'Cost half a day in the month',
    },
  ];
  if (shift) {
    rows.unshift({
      label: 'Late after',
      value: fromMinutes(toMinutes(shift.start) + graceMinutes),
      hint: `${shift.name} starts ${shift.start}`,
    });
  }
  if (overtimeAfterHours !== undefined) {
    rows.push({ label: 'Overtime', value: `> ${overtimeAfterHours} h`, hint: 'Sent for approval' });
  }

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Clock3 className="size-4 text-primary" aria-hidden />
          How a day is marked
        </CardTitle>
        <CardDescription className="text-[13px]">Updates as you edit the rules.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="divide-y text-[13px]">
          {rows.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <dt className="font-medium">{row.label}</dt>
                <dd className="text-xs text-muted-foreground">{row.hint}</dd>
              </div>
              <dd className="shrink-0 font-semibold tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
