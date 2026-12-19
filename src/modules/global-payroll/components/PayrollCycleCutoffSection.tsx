import type { ReactNode } from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  PAYROLL_FREQUENCIES,
  type GlobalPayrollPayrollCycleSettings,
} from '../constants/globalPayroll.constants';

const PERIOD_GENERATION = [
  { value: 'CalendarMonth', label: 'Calendar month' },
  { value: 'FixedLength', label: 'Fixed length' },
  { value: 'Custom', label: 'Custom' },
] as const;

const PERIOD_START_RULES = [
  { value: 'MonthStart', label: 'Month start' },
  { value: 'FixedDay', label: 'Fixed day' },
  { value: 'Relative', label: 'Relative' },
] as const;

const PERIOD_END_RULES = [
  { value: 'MonthEnd', label: 'Month end' },
  { value: 'FixedDay', label: 'Fixed day' },
  { value: 'Relative', label: 'Relative' },
] as const;

const PERIOD_NUMBERING = [
  { value: 'YYYYMM', label: 'YYYYMM' },
  { value: 'Sequential', label: 'Sequential' },
  { value: 'Custom', label: 'Custom' },
] as const;

const CUTOFF_TYPES = [
  { value: 'DayOfMonth', label: 'Day of month' },
  { value: 'RelativeToPeriodEnd', label: 'Relative to period end' },
  { value: 'None', label: 'None' },
] as const;

const PAY_DATE_TYPES = [
  { value: 'FixedDay', label: 'Fixed day' },
  { value: 'RelativeToPeriodEnd', label: 'Relative to period end' },
  { value: 'MonthEnd', label: 'Month end' },
] as const;

const WEEKEND_ADJ = [
  { value: 'None', label: 'None' },
  { value: 'NextWorkingDay', label: 'Next working day' },
  { value: 'PreviousWorkingDay', label: 'Previous working day' },
] as const;

const ADJ_DIRECTION = [
  { value: 'Forward', label: 'Forward' },
  { value: 'Backward', label: 'Backward' },
] as const;

type CutoffKey = keyof GlobalPayrollPayrollCycleSettings['cutoffs'];

const CUTOFF_FIELDS: { key: CutoffKey; label: string }[] = [
  { key: 'attendance', label: 'Attendance cutoff' },
  { key: 'leave', label: 'Leave cutoff' },
  { key: 'overtime', label: 'Overtime cutoff' },
  { key: 'incentive', label: 'Incentive cutoff' },
  { key: 'variablePay', label: 'Variable-pay cutoff' },
  { key: 'adjustment', label: 'Adjustment cutoff' },
];

type Props = {
  value: GlobalPayrollPayrollCycleSettings;
  onChange: (next: GlobalPayrollPayrollCycleSettings) => void;
};

export function PayrollCycleCutoffSection({ value, onChange }: Props) {
  function patchCycle(
    patch: Partial<GlobalPayrollPayrollCycleSettings['cycle']>,
  ) {
    onChange({ ...value, cycle: { ...value.cycle, ...patch } });
  }

  function patchPayDate(
    patch: Partial<GlobalPayrollPayrollCycleSettings['payDate']>,
  ) {
    onChange({ ...value, payDate: { ...value.payDate, ...patch } });
  }

  function patchCutoff(
    key: CutoffKey,
    patch: Partial<GlobalPayrollPayrollCycleSettings['cutoffs'][CutoffKey]>,
  ) {
    onChange({
      ...value,
      cutoffs: {
        ...value.cutoffs,
        [key]: { ...value.cutoffs[key], ...patch },
      },
    });
  }

  return (
    <div className="space-y-4 rounded-lg border border-primary/30 bg-primary/10 p-3">
      <div>
        <p className="text-sm font-medium text-foreground">
          Payroll cycle &amp; cutoff
        </p>
        <p className="text-xs text-muted-foreground">
          Pay frequency, period rules, cutoffs and pay date. Working calendars,
          shifts and holidays stay in Time Masters — not duplicated here.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Payroll frequency">
          <Select
            value={value.cycle.frequency}
            onValueChange={(v) => patchCycle({ frequency: v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAYROLL_FREQUENCIES.filter((f) => f.value !== 'BiWeekly').map(
                (f) => (
                  <SelectItem key={f.value} value={f.value}>
                    {f.label}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Period generation">
          <Select
            value={value.cycle.periodGenerationMethod}
            onValueChange={(v) => patchCycle({ periodGenerationMethod: v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_GENERATION.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Period start rule">
          <Select
            value={value.cycle.periodStartRule}
            onValueChange={(v) => patchCycle({ periodStartRule: v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_START_RULES.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Period end rule">
          <Select
            value={value.cycle.periodEndRule}
            onValueChange={(v) => patchCycle({ periodEndRule: v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_END_RULES.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Semimonthly split day">
          <Input
            type="number"
            min={1}
            max={28}
            value={value.cycle.semimonthlySplitDay ?? ''}
            onChange={(e) =>
              patchCycle({
                semimonthlySplitDay: e.target.value
                  ? Number(e.target.value)
                  : null,
              })
            }
          />
        </Field>
        <Field label="Period numbering">
          <Select
            value={value.cycle.periodNumbering}
            onValueChange={(v) => patchCycle({ periodNumbering: v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_NUMBERING.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-foreground">Cutoffs</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {CUTOFF_FIELDS.map(({ key, label }) => (
            <div key={key} className="space-y-1.5 rounded-md border bg-background/80 p-2">
              <Label className="text-xs">{label}</Label>
              <Select
                value={value.cutoffs[key].type}
                onValueChange={(v) => patchCutoff(key, { type: v })}
              >
                <SelectTrigger className="h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CUTOFF_TYPES.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {value.cutoffs[key].type === 'DayOfMonth' ? (
                <Input
                  type="number"
                  min={1}
                  max={28}
                  className="h-8"
                  placeholder="Day of month"
                  value={value.cutoffs[key].dayOfMonth ?? ''}
                  onChange={(e) =>
                    patchCutoff(key, {
                      dayOfMonth: e.target.value
                        ? Number(e.target.value)
                        : null,
                    })
                  }
                />
              ) : null}
              {value.cutoffs[key].type === 'RelativeToPeriodEnd' ? (
                <Input
                  type="number"
                  className="h-8"
                  placeholder="Offset days"
                  value={value.cutoffs[key].offsetDays ?? ''}
                  onChange={(e) =>
                    patchCutoff(key, {
                      offsetDays: e.target.value
                        ? Number(e.target.value)
                        : null,
                    })
                  }
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-foreground">Pay date</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Pay date type">
            <Select
              value={value.payDate.type}
              onValueChange={(v) => patchPayDate({ type: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAY_DATE_TYPES.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Day of month">
            <Input
              type="number"
              min={1}
              max={31}
              value={value.payDate.dayOfMonth ?? ''}
              onChange={(e) =>
                patchPayDate({
                  dayOfMonth: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </Field>
          <Field label="Offset days">
            <Input
              type="number"
              value={value.payDate.offsetDays ?? ''}
              onChange={(e) =>
                patchPayDate({
                  offsetDays: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </Field>
          <Field label="Weekend adjustment">
            <Select
              value={value.payDate.weekendAdjustment}
              onValueChange={(v) => patchPayDate({ weekendAdjustment: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WEEKEND_ADJ.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Holiday adjustment">
            <Select
              value={value.payDate.holidayAdjustment}
              onValueChange={(v) => patchPayDate({ holidayAdjustment: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WEEKEND_ADJ.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Adjustment direction">
            <Select
              value={value.payDate.adjustmentDirection}
              onValueChange={(v) => patchPayDate({ adjustmentDirection: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ADJ_DIRECTION.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
