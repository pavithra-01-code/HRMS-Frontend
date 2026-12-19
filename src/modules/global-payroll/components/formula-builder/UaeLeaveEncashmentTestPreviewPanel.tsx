import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { GlobalPayrollLeaveEncashmentSimulationBreakdown } from '@/services/hrms/globalPayroll';

import type { UaeLeaveEncashmentGuidedState } from '../../utils/uaeLeaveEncashmentConfig';

export type UaeLeaveEncashmentTestState = {
  employeeLabel: string;
  basicSalary: string;
  eligibleLeaveDays: string;
  divisorOverride: string;
  duplicateFlag: boolean;
};

export function createDefaultUaeLeaveEncashmentTestState(
  divisor = 30,
): UaeLeaveEncashmentTestState {
  return {
    employeeLabel: 'Sample UAE Employee (Termination)',
    basicSalary: '6000',
    eligibleLeaveDays: '18',
    divisorOverride: String(divisor || 30),
    duplicateFlag: false,
  };
}

function fmtAed(amount: number, currency = 'AED'): string {
  return `${currency} ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

type InputsProps = {
  value: UaeLeaveEncashmentTestState;
  onChange: (next: UaeLeaveEncashmentTestState) => void;
  config: UaeLeaveEncashmentGuidedState;
  currencyCode?: string;
};

export function UaeLeaveEncashmentTestInputsForm({
  value,
  onChange,
  config,
  currencyCode = 'AED',
}: InputsProps) {
  const patch = (p: Partial<UaeLeaveEncashmentTestState>) => onChange({ ...value, ...p });

  return (
    <div className="space-y-3 rounded-xl border border-border/80 bg-muted/15 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          UAE Termination Leave Encashment Test
        </span>
        <Badge variant="outline" className="text-[10px]">
          Scenario: Termination · Wage Basis: Basic Salary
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
            onChange={(e) => patch({ basicSalary: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Approved Eligible Unused Leave Days</Label>
          <Input
            type="number"
            min={0}
            step="0.5"
            className="h-8 font-mono text-xs"
            value={value.eligibleLeaveDays}
            onChange={(e) => patch({ eligibleLeaveDays: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Daily Wage Divisor</Label>
          <Input
            type="number"
            min={1}
            className="h-8 font-mono text-xs"
            value={value.divisorOverride}
            onChange={(e) => patch({ divisorOverride: e.target.value })}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-[11px] text-muted-foreground">
        <span>
          Max Encashable Days:{' '}
          <strong className="text-foreground">
            {config.maxDaysEnabled ? `${config.maxDays} days` : 'Disabled'}
          </strong>{' '}
          · Max Payout Cap:{' '}
          <strong className="text-foreground">
            {config.maxPayoutEnabled ? fmtAed(config.maxPayout, currencyCode) : 'Disabled'}
          </strong>
        </span>
        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-foreground">
          <Switch
            checked={value.duplicateFlag}
            onCheckedChange={(checked) => patch({ duplicateFlag: checked })}
          />
          <span>Simulate Duplicate</span>
        </label>
      </div>

      <p className="text-[10px] text-muted-foreground">
        Test overrides evaluate live via the backend formula engine and never modify employee salary or approved leave balances.
      </p>
    </div>
  );
}

type ResultsProps = {
  breakdown: GlobalPayrollLeaveEncashmentSimulationBreakdown;
  employeeLabel?: string;
  currencyCode?: string;
};

export function UaeLeaveEncashmentVisibilityPanel({
  breakdown,
  employeeLabel = 'Selected Employee',
  currencyCode = 'AED',
}: ResultsProps) {
  const rows: Array<{ label: string; value: string; highlight?: boolean }> = [
    { label: 'Employee', value: employeeLabel },
    { label: 'Encashment Scenario', value: breakdown.encashmentScenario },
    { label: 'Basic Salary', value: fmtAed(breakdown.basicSalary, currencyCode) },
    { label: 'Wage Basis', value: breakdown.wageBasis },
    { label: 'Divisor', value: String(breakdown.divisor) },
    { label: 'Daily Basic Wage', value: fmtAed(breakdown.dailyBasicWage, currencyCode) },
    {
      label: 'Approved Eligible Unused Leave Days',
      value: `${breakdown.approvedEligibleLeaveDays} days`,
    },
    {
      label: 'Maximum Encashable Days',
      value: breakdown.maxEncashableDaysEnabled
        ? `${breakdown.maxEncashableDays} days${breakdown.daysCapApplied ? ' (Applied)' : ''}`
        : 'Disabled',
    },
    { label: 'Final Eligible Days', value: `${breakdown.finalEligibleDays} days` },
    {
      label: 'Maximum Payout Amount',
      value:
        breakdown.maxPayoutEnabled && breakdown.maxPayoutAmount != null
          ? `${fmtAed(breakdown.maxPayoutAmount, currencyCode)}${breakdown.payoutCapApplied ? ' (Applied)' : ''}`
          : 'Disabled',
    },
    { label: 'Calculated Payout', value: fmtAed(breakdown.calculatedPayout, currencyCode) },
    {
      label: 'Final Payout',
      value: fmtAed(breakdown.finalPayout, currencyCode),
      highlight: true,
    },
  ];

  return (
    <div className="space-y-3 text-xs">
      {/* Prominent Final Result Banner */}
      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              UAE Leave Encashment Payout (Additional Earning)
            </p>
            <p className="font-mono text-lg font-bold text-emerald-400">
              {fmtAed(breakdown.finalPayout, currencyCode)}
            </p>
          </div>
          <Badge variant="default" className="text-[10px]">
            Server Verified
          </Badge>
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">{breakdown.explanation}</p>
      </div>

      {/* Step-by-Step Calculation */}
      <div className="rounded-xl border border-border/80 bg-card p-3 space-y-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Calculation Steps
        </div>
        <div className="space-y-1 text-[11px]">
          <div>
            <span className="font-semibold text-foreground">Step 1 — Daily Basic Wage:</span>{' '}
            <code className="font-mono text-primary">{breakdown.step1Formula}</code>
          </div>
          <div>
            <span className="font-semibold text-foreground">Step 2 — Final Eligible Leave Days:</span>{' '}
            <code className="font-mono text-primary">{breakdown.step2Formula}</code>
          </div>
          <div>
            <span className="font-semibold text-foreground">Step 3 — Leave Encashment Payout:</span>{' '}
            <code className="font-mono text-primary">{breakdown.step3Formula}</code>
          </div>
        </div>
      </div>

      {/* Breakdown Table */}
      <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
        <div className="border-b border-border/70 bg-muted/30 px-3 py-1.5 text-[11px] font-semibold text-foreground">
          Calculation Breakdown
        </div>
        <table className="w-full text-[11px]">
          <tbody className="divide-y divide-border/50">
            {rows.map((r) => (
              <tr key={r.label} className={r.highlight ? 'bg-primary/5 font-bold' : undefined}>
                <td className="px-2.5 py-1.5 text-muted-foreground">{r.label}</td>
                <td
                  className={
                    r.highlight
                      ? 'px-2.5 py-1.5 text-right font-mono text-primary'
                      : 'px-2.5 py-1.5 text-right font-mono text-foreground'
                  }
                >
                  {r.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
