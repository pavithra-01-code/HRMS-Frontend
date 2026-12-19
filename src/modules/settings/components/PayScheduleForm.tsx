import { CalendarClock, KeyRound } from 'lucide-react';
import { useMemo } from 'react';
import { FormProvider, useWatch } from 'react-hook-form';

import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';

import {
  BANK_FILE_OPTIONS,
  PAY_DAY_OPTIONS,
  PAY_DAY_RULES,
  PAYSLIP_PASSWORD_META,
  PAYSLIP_PASSWORD_OPTIONS,
  PAYSLIP_PASSWORDS,
} from '../constants/payroll.constants';
import { useReportDirty } from '../hooks/useGuardedTabs';
import { useSaveSchedule } from '../hooks/usePayrollConfig';
import {
  payScheduleSchema,
  type PayScheduleInput,
  type PayScheduleValues,
} from '../schemas/payroll.schema';
import type { PaySchedule, PayrollConfigMeta } from '../types/payroll.types';
import { cutoffDateFor, payDateFor } from '../utils/paySchedule';

import { SettingsSaveBar } from './SettingsSaveBar';
import { SettingSwitch } from './SettingSwitch';

const FORM_ID = 'pay-schedule-form';

const toFormValues = (schedule: PaySchedule): PayScheduleInput => ({
  payDayRule: schedule.payDayRule,
  payDay: schedule.payDay,
  attendanceCutoffDay: schedule.attendanceCutoffDay,
  lockAfterApproval: schedule.lockAfterApproval,
  lockInputsAtCutoff: schedule.lockInputsAtCutoff,
  payslipPassword: schedule.payslipPassword,
  bankFileFormat: schedule.bankFileFormat,
});

interface PayScheduleFormProps {
  schedule: PaySchedule & PayrollConfigMeta;
  canEdit: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

export function PayScheduleForm({ schedule, canEdit, onDirtyChange }: PayScheduleFormProps) {
  const format = useFormatters();
  const save = useSaveSchedule();
  const values = useMemo(() => toFormValues(schedule), [schedule]);
  const form = useZodForm<PayScheduleInput, PayScheduleValues>(payScheduleSchema, { values });
  const applyServerErrors = useServerErrors(form);
  const dirty = form.formState.isDirty;
  useReportDirty(dirty, onDirtyChange);

  const [ruleValue, payDay, cutoffDay, passwordValue] = useWatch({
    control: form.control,
    name: ['payDayRule', 'payDay', 'attendanceCutoffDay', 'payslipPassword'],
  });
  const rule = PAY_DAY_RULES.find((item) => item === ruleValue) ?? schedule.payDayRule;
  const password = PAYSLIP_PASSWORDS.find((item) => item === passwordValue);

  const today = new Date();
  const payDate = payDateFor(rule, Number(payDay) || 1, today.getFullYear(), today.getMonth());
  const cutoff = cutoffDateFor(Number(cutoffDay) || 1, today.getFullYear(), today.getMonth());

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
          <fieldset disabled={!canEdit} className="min-w-0 space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>Pay cycle</CardTitle>
                <CardDescription>
                  When salaries are credited, and when attendance and other inputs stop counting for
                  the month.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectField
                  name="payDayRule"
                  label="Pay day"
                  required
                  options={PAY_DAY_OPTIONS}
                  className={rule === 'FIXED_DAY' ? undefined : 'sm:col-span-2'}
                />
                {rule === 'FIXED_DAY' && (
                  <TextField name="payDay" label="Day of month" type="number" required />
                )}
                <TextField
                  name="attendanceCutoffDay"
                  label="Attendance cut-off day"
                  type="number"
                  required
                  description="Later attendance and LOP roll into next month's payroll."
                  className="sm:col-span-2"
                />
                <SettingSwitch
                  name="lockInputsAtCutoff"
                  label="Lock inputs at cut-off"
                  description="Managers can't approve leave or regularisations for the month after it."
                />
                <SettingSwitch
                  name="lockAfterApproval"
                  label="Lock payroll once approved"
                  description="Changes need a reopen by a payroll admin, and are audited."
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payslips &amp; payouts</CardTitle>
                <CardDescription>
                  How payslips are protected and salaries reach the bank.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectField
                  name="payslipPassword"
                  label="Payslip PDF password"
                  required
                  options={PAYSLIP_PASSWORD_OPTIONS}
                  description={
                    password && password !== 'NONE'
                      ? `For example ${PAYSLIP_PASSWORD_META[password].example}`
                      : 'Payslips are emailed unprotected.'
                  }
                />
                <SelectField
                  name="bankFileFormat"
                  label="Bank transfer file"
                  required
                  options={BANK_FILE_OPTIONS}
                />
              </CardContent>
            </Card>
          </fieldset>

          <SettingsSaveBar
            formId={FORM_ID}
            dirty={dirty}
            pending={save.isPending}
            canEdit={canEdit}
            onDiscard={() => form.reset()}
            lastSaved={`Last saved ${format.dateTime(schedule.updatedAt)} by ${schedule.updatedBy}`}
          />
        </div>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="size-4 text-primary" aria-hidden />
              {format.pattern(today, 'MMMM yyyy')} payroll
            </CardTitle>
            <CardDescription className="text-[13px]">With the settings as edited.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="relative space-y-4 border-l pl-5 text-[13px]">
              <li>
                <span className="absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-card bg-warning" />
                <p className="font-medium">Inputs close</p>
                <p className="text-xs text-muted-foreground">{format.date(cutoff)}</p>
              </li>
              <li>
                <span className="absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-card bg-info" />
                <p className="font-medium">Run, review &amp; approve</p>
                <p className="text-xs text-muted-foreground">Between cut-off and pay day</p>
              </li>
              <li>
                <span className="absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-card bg-success" />
                <p className="font-medium">Salaries credited</p>
                <p className="text-xs text-muted-foreground">{format.date(payDate)}</p>
              </li>
            </ol>
            {password && password !== 'NONE' && (
              <p className="mt-5 flex items-start gap-2 rounded-lg bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
                <KeyRound className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                Payslip PDF password: {PAYSLIP_PASSWORD_META[password].label}.
              </p>
            )}
          </CardContent>
        </Card>
      </form>
    </FormProvider>
  );
}
