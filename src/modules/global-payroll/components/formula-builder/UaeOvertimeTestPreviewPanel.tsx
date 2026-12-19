import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { GlobalPayrollUaeOvertimeSimulationBreakdown } from '@/services/hrms/globalPayroll';

import type {
  RestDayCompensationMethod,
  UaeOvertimeGuidedState,
} from '../../utils/uaeOvertimeConfig';

export type UaeOvertimeTestState = {
  employeeLabel: string;
  basicSalary: string;
  dailyDivisor: string;
  normalHoursPerDay: string;
  normalOtHours: string;
  nightOtHours: string;
  isShiftWorker: boolean;
  restDaysWorked: string;
  substituteRestDays: string;
  restDayCompensationMethod: RestDayCompensationMethod;
  approved: boolean;
  duplicateFlag: boolean;
};

export function createDefaultUaeOvertimeTestState(
  config?: UaeOvertimeGuidedState,
): UaeOvertimeTestState {
  return {
    employeeLabel: 'Sample UAE Employee',
    basicSalary: '6000',
    dailyDivisor: String(config?.dailyDivisor ?? 30),
    normalHoursPerDay: String(config?.normalHoursPerDay ?? 8),
    normalOtHours: '4',
    nightOtHours: '3',
    isShiftWorker: false,
    restDaysWorked: '1',
    substituteRestDays: '0',
    restDayCompensationMethod: config?.restDayCompensationMethod ?? 'Paid',
    approved: true,
    duplicateFlag: false,
  };
}

function fmtMoney(amount: number, currency = 'AED'): string {
  return `${currency} ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

type InputsProps = {
  value: UaeOvertimeTestState;
  onChange: (next: UaeOvertimeTestState) => void;
  config: UaeOvertimeGuidedState;
  currencyCode: string;
};

export function UaeOvertimeTestInputsForm({
  value,
  onChange,
  config,
  currencyCode,
}: InputsProps) {
  return (
    <div className="space-y-3 rounded-xl border border-border/80 bg-muted/15 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          UAE Overtime Simulation Inputs (Test Overrides Only)
        </span>
        <Badge variant="outline" className="text-[10px]">
          Wage Base: Basic Salary · Multipliers: {config.normalMultiplier}× / {config.nightMultiplier}× / {config.restDayMultiplier}×
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="space-y-1">
          <Label className="text-[11px]">Basic Salary ({currencyCode})</Label>
          <Input
            type="number"
            min={0}
            className="h-8 font-mono text-xs"
            value={value.basicSalary}
            onChange={(e) => onChange({ ...value, basicSalary: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Daily Divisor</Label>
          <Input
            type="number"
            min={1}
            max={366}
            className="h-8 font-mono text-xs"
            value={value.dailyDivisor}
            onChange={(e) => onChange({ ...value, dailyDivisor: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Normal Hours / Day</Label>
          <Input
            type="number"
            min={1}
            max={24}
            className="h-8 font-mono text-xs"
            value={value.normalHoursPerDay}
            onChange={(e) => onChange({ ...value, normalHoursPerDay: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="space-y-1">
          <Label className="text-[11px]">Normal OT Hours</Label>
          <Input
            type="number"
            min={0}
            step="0.5"
            className="h-8 font-mono text-xs"
            value={value.normalOtHours}
            onChange={(e) => onChange({ ...value, normalOtHours: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Night OT Hours ({config.nightWindowStart}–{config.nightWindowEnd})</Label>
          <Input
            type="number"
            min={0}
            step="0.5"
            className="h-8 font-mono text-xs"
            value={value.nightOtHours}
            onChange={(e) => onChange({ ...value, nightOtHours: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Rest Days Worked</Label>
          <Input
            type="number"
            min={0}
            step="0.5"
            className="h-8 font-mono text-xs"
            value={value.restDaysWorked}
            onChange={(e) => onChange({ ...value, restDaysWorked: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-[11px]">Rest Day Compensation Method</Label>
          <Select
            value={value.restDayCompensationMethod}
            onValueChange={(v) =>
              onChange({ ...value, restDayCompensationMethod: v as RestDayCompensationMethod })
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Paid" className="text-xs">
                Paid Compensation (+{config.restDayPremiumPct}% / {config.restDayMultiplier}×)
              </SelectItem>
              <SelectItem value="SubstituteRestDay" className="text-xs">
                Substitute Rest Day (No Cash Payout)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Approved Substitute Rest Days</Label>
          <Input
            type="number"
            min={0}
            step="1"
            className="h-8 font-mono text-xs"
            value={value.substituteRestDays}
            onChange={(e) => onChange({ ...value, substituteRestDays: e.target.value })}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border/60 bg-background/40 px-2.5 py-2 text-[11px]">
        <label className="flex cursor-pointer items-center gap-2">
          <Switch
            checked={value.isShiftWorker}
            onCheckedChange={(checked) => onChange({ ...value, isShiftWorker: checked })}
          />
          <span>Shift Worker</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <Switch
            checked={value.approved}
            onCheckedChange={(checked) => onChange({ ...value, approved: checked })}
          />
          <span>Approved OT</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <Switch
            checked={value.duplicateFlag}
            onCheckedChange={(checked) => onChange({ ...value, duplicateFlag: checked })}
          />
          <span>Simulate Duplicate</span>
        </label>
      </div>

      <p className="text-[11px] text-muted-foreground">
        Test overrides evaluate live via the backend formula engine and never alter actual employee, attendance, or overtime approval records.
      </p>
    </div>
  );
}

type ResultsProps = {
  breakdown: GlobalPayrollUaeOvertimeSimulationBreakdown;
  employeeLabel?: string;
  currencyCode?: string;
};

export function UaeOvertimeVisibilityPanel({
  breakdown,
  employeeLabel = 'Selected Employee',
  currencyCode = 'AED',
}: ResultsProps) {
  const rows: Array<{ label: string; value: string; highlight?: boolean }> = [
    { label: 'Employee', value: employeeLabel },
    { label: 'Basic Salary', value: fmtMoney(breakdown.basicSalary, currencyCode) },
    { label: 'Daily Divisor', value: String(breakdown.dailyDivisor) },
    { label: 'Normal Working Hours', value: `${breakdown.normalHoursPerDay} hrs/day` },
    { label: 'Hourly Basic Wage', value: fmtMoney(breakdown.hourlyBasicWage, currencyCode) },
    { label: 'Normal OT Hours', value: `${breakdown.normalOtAppliedHours} hrs` },
    { label: 'Normal OT Premium', value: `${breakdown.normalOtPremiumPct}%` },
    { label: 'Normal OT Multiplier', value: `${breakdown.normalOtMultiplier}×` },
    { label: 'Normal OT Amount', value: fmtMoney(breakdown.normalOtAmount, currencyCode) },
    { label: 'Eligible Night OT Hours', value: `${breakdown.nightOtAppliedHours} hrs` },
    { label: 'Night OT Premium', value: `${breakdown.nightOtPremiumPct}%` },
    { label: 'Night OT Multiplier', value: `${breakdown.nightOtMultiplier}×` },
    { label: 'Night OT Amount', value: fmtMoney(breakdown.nightOtAmount, currencyCode) },
    { label: 'Rest Days Worked', value: `${breakdown.restDaysWorked} day(s)` },
    {
      label: 'Rest Day Compensation',
      value: breakdown.restDayCompensationMethod === 'Paid' ? 'Paid' : 'Substitute Rest Day',
    },
    { label: 'Rest Day Multiplier', value: `${breakdown.restDayMultiplier}×` },
    { label: 'Rest Day Amount', value: fmtMoney(breakdown.restDayAmount, currencyCode) },
    {
      label: 'Total OT Earnings',
      value: fmtMoney(breakdown.totalOvertimeEarnings, currencyCode),
      highlight: true,
    },
  ];

  return (
    <div className="space-y-3">
      {/* Prominent Final Total Banner */}
      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">
              Backend Calculation Result
            </p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              Total UAE Overtime Earnings: {fmtMoney(breakdown.totalOvertimeEarnings, currencyCode)}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/15 text-[10px] text-emerald-700 dark:text-emerald-300">
              Additional Earning
            </Badge>
            {breakdown.isShiftWorker && breakdown.excludeShiftWorkers && (
              <Badge variant="outline" className="border-amber-500/40 bg-amber-500/15 text-[10px] text-amber-700 dark:text-amber-300">
                Shift Worker Night OT Excluded
              </Badge>
            )}
            {breakdown.duplicateBlocked && (
              <Badge variant="destructive" className="text-[10px]">
                Duplicate Blocked
              </Badge>
            )}
          </div>
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">{breakdown.explanation}</p>
      </div>

      {/* Particulars / Value Breakdown Table */}
      <div className="overflow-hidden rounded-xl border border-border/70">
        <div className="border-b border-border/60 bg-muted/30 px-3 py-2">
          <h4 className="text-xs font-semibold text-foreground">Calculation Breakdown</h4>
        </div>
        <table className="w-full text-xs">
          <thead className="border-b border-border/50 bg-muted/15 text-[11px] text-muted-foreground">
            <tr>
              <th className="px-3 py-1.5 text-left font-medium">Particulars</th>
              <th className="px-3 py-1.5 text-right font-medium">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {rows.map((r) => (
              <tr
                key={r.label}
                className={r.highlight ? 'bg-emerald-500/10 font-semibold text-emerald-700 dark:text-emerald-300' : ''}
              >
                <td className="px-3 py-1.5 text-muted-foreground">{r.label}</td>
                <td className="px-3 py-1.5 text-right font-mono text-foreground">{r.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Category-by-Category Calculation Steps & Eligibility */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-lg border border-border/70 bg-muted/15 p-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">Normal OT</span>
            {breakdown.normalOtEligible ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
            )}
          </div>
          <p className="mt-1 font-mono text-[11px] text-foreground">{breakdown.normalOtFormulaStep}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{breakdown.normalOtReason}</p>
        </div>

        <div className="rounded-lg border border-border/70 bg-muted/15 p-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">Night OT</span>
            {breakdown.nightOtEligible ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
            )}
          </div>
          <p className="mt-1 font-mono text-[11px] text-foreground">{breakdown.nightOtFormulaStep}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{breakdown.nightOtReason}</p>
        </div>

        <div className="rounded-lg border border-border/70 bg-muted/15 p-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">Weekly Rest Day</span>
            {breakdown.restDayEligible ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
            )}
          </div>
          <p className="mt-1 font-mono text-[11px] text-foreground">{breakdown.restDayFormulaStep}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{breakdown.restDayReason}</p>
        </div>
      </div>

      {breakdown.verificationWarning && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{breakdown.verificationWarning}</span>
        </div>
      )}
    </div>
  );
}
