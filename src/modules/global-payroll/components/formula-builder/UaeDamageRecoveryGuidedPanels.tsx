import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { GlobalPayrollDamageRecoverySimulationBreakdown } from '@/services/hrms/globalPayroll';
import {
  DAMAGE_RECOVERY_ROUNDING_OPTIONS,
  DAMAGE_RECOVERY_WAGE_BASE_OPTIONS,
  DAMAGE_RECOVERY_WAGE_COMPONENTS,
  buildDamageRecoveryFormulaPreviewLines,
  buildDamageRecoveryPlainExplanation,
  type DamageRecoveryRounding,
  type DamageRecoveryWageBase,
  type UaeDamageRecoveryConfig,
} from '../../utils/uaeDamageRecoveryConfig';

function fmtMoney(v: number, currencyCode: string): string {
  return `${currencyCode} ${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function UaeDamageRecoveryConfigSection({
  cfg,
  onPatch,
  currencyCode,
}: {
  cfg: UaeDamageRecoveryConfig;
  onPatch: (patch: Partial<UaeDamageRecoveryConfig>) => void;
  currencyCode: string;
}) {
  const toggleComponent = (code: string) => {
    const exists = cfg.selectedWageComponents.includes(code);
    const next = exists
      ? cfg.selectedWageComponents.filter((c) => c !== code)
      : [...cfg.selectedWageComponents, code];
    onPatch({ selectedWageComponents: next });
  };

  return (
    <div className="space-y-3 rounded-lg border border-border/80 bg-muted/15 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-foreground">
            UAE Damage Recovery — Daily Wage &amp; Recovery Limit Configuration
          </p>
          <p className="text-[11px] text-muted-foreground">
            Configurable daily wage divisor and maximum recovery days (illustrative UAE default: 5 days; not hardcoded).
          </p>
        </div>
        <Badge variant="outline" className="border-rose-500/40 bg-rose-500/10 text-[10px] text-rose-700 dark:text-rose-300">
          Employee Deduction
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="space-y-1">
          <Label className="text-[11px]">Wage Base</Label>
          <Select
            value={cfg.wageBase}
            onValueChange={(v) => onPatch({ wageBase: v as DamageRecoveryWageBase })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DAMAGE_RECOVERY_WAGE_BASE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-[11px]">Payroll Divisor (Days)</Label>
          <Input
            type="number"
            min={1}
            step={1}
            className="h-8 font-mono text-xs"
            value={cfg.payrollDivisor}
            onChange={(e) => onPatch({ payrollDivisor: Math.max(1, Number(e.target.value) || 30) })}
          />
        </div>

        <div className="space-y-1">
          <Label className="text-[11px]">Maximum Recovery Days</Label>
          <Input
            type="number"
            min={0.5}
            step={0.5}
            className="h-8 font-mono text-xs"
            value={cfg.maximumRecoveryDays}
            onChange={(e) =>
              onPatch({ maximumRecoveryDays: Math.max(0.5, Number(e.target.value) || 5) })
            }
          />
        </div>
      </div>

      {cfg.wageBase === 'Salary.SelectedComponents' && (
        <div className="space-y-1.5 rounded-md border border-border/70 bg-background/50 p-2.5">
          <p className="text-[11px] font-medium text-foreground">
            Selected Salary Components ({cfg.selectedWageComponents.length} included)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DAMAGE_RECOVERY_WAGE_COMPONENTS.map((comp) => {
              const active = cfg.selectedWageComponents.includes(comp.code);
              return (
                <button
                  key={comp.code}
                  type="button"
                  onClick={() => toggleComponent(comp.code)}
                  className={
                    active
                      ? 'rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300'
                      : 'rounded-md border border-border/70 bg-muted/20 px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground'
                  }
                >
                  {active ? '✓ ' : '+ '}
                  {comp.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-border/70 bg-background/50 px-2.5 py-2 text-xs">
          <div>
            <span className="font-medium text-foreground">Apply Maximum Wage Limit</span>
            <p className="text-[10px] text-muted-foreground">
              Caps deduction at Daily Wage × {cfg.maximumRecoveryDays} days
            </p>
          </div>
          <Switch
            checked={cfg.applyMaxWageLimit}
            onCheckedChange={(v) => onPatch({ applyMaxWageLimit: v })}
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-border/70 bg-background/50 px-2.5 py-2 text-xs">
          <div>
            <span className="font-medium text-foreground">Optional Monthly Recovery Cap</span>
            <p className="text-[10px] text-muted-foreground">
              Enforce an additional fixed monthly ceiling
            </p>
          </div>
          <Switch
            checked={cfg.applyMonthlyCap}
            onCheckedChange={(v) => onPatch({ applyMonthlyCap: v })}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {cfg.applyMonthlyCap && (
          <div className="space-y-1">
            <Label className="text-[11px]">Monthly Recovery Cap ({currencyCode})</Label>
            <Input
              type="number"
              min={0}
              className="h-8 font-mono text-xs"
              value={cfg.monthlyRecoveryCap}
              onChange={(e) =>
                onPatch({
                  monthlyRecoveryCap: Math.max(0, Number(e.target.value) || 0),
                  maxDeductionPerPeriod: Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </div>
        )}

        <div className="space-y-1">
          <Label className="text-[11px]">Rounding Method</Label>
          <Select
            value={cfg.rounding}
            onValueChange={(v) => onPatch({ rounding: v as DamageRecoveryRounding })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DAMAGE_RECOVERY_ROUNDING_OPTIONS.map((r) => (
                <SelectItem key={r.value} value={r.value} className="text-xs">
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

export function UaeDamageRecoveryGuidedFormulaCards({
  cfg,
  onPatch,
  currencyCode,
}: {
  cfg: UaeDamageRecoveryConfig;
  onPatch: (patch: Partial<UaeDamageRecoveryConfig>) => void;
  currencyCode: string;
}) {
  const previewLines = buildDamageRecoveryFormulaPreviewLines(cfg);
  const plainSummary = buildDamageRecoveryPlainExplanation(cfg);

  return (
    <div className="space-y-3">
      {/* Step 1: Daily Wage */}
      <div className="rounded-lg border border-border/80 bg-card/70 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">
            Step 1 — Calculate Daily Wage
          </span>
          <Badge variant="outline" className="font-mono text-[10px]">
            {cfg.wageBase} / {cfg.payrollDivisor}
          </Badge>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-[11px]">Selected Wage Base</Label>
            <Select
              value={cfg.wageBase}
              onValueChange={(v) => onPatch({ wageBase: v as DamageRecoveryWageBase })}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DAMAGE_RECOVERY_WAGE_BASE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Payroll Divisor (Days)</Label>
            <Input
              type="number"
              min={1}
              className="h-8 font-mono text-xs"
              value={cfg.payrollDivisor}
              onChange={(e) => onPatch({ payrollDivisor: Math.max(1, Number(e.target.value) || 30) })}
            />
          </div>
        </div>
      </div>

      {/* Step 2: Maximum Recovery */}
      <div className="rounded-lg border border-border/80 bg-card/70 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">
            Step 2 — Calculate Maximum Recovery
          </span>
          <Badge variant="outline" className="font-mono text-[10px]">
            DailyWage × {cfg.maximumRecoveryDays} days
          </Badge>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-[11px]">Maximum Recovery Days</Label>
            <Input
              type="number"
              min={0.5}
              step={0.5}
              className="h-8 font-mono text-xs"
              value={cfg.maximumRecoveryDays}
              onChange={(e) =>
                onPatch({ maximumRecoveryDays: Math.max(0.5, Number(e.target.value) || 5) })
              }
            />
          </div>
          <div className="flex items-end pb-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs">
              <Switch
                checked={cfg.applyMaxWageLimit}
                onCheckedChange={(v) => onPatch({ applyMaxWageLimit: v })}
              />
              <span>Enforce Daily Wage Limit</span>
            </label>
          </div>
        </div>
      </div>

      {/* Step 3: Final Recovery */}
      <div className="rounded-lg border border-border/80 bg-card/70 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">
            Step 3 — Calculate Final Recovery
          </span>
          <Badge variant="outline" className="font-mono text-[10px]">
            Min(Approved, MaxRecovery)
          </Badge>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Switch
              checked={cfg.applyMonthlyCap}
              onCheckedChange={(v) => onPatch({ applyMonthlyCap: v })}
            />
            <span>Apply Optional Monthly Cap</span>
          </label>
          {cfg.applyMonthlyCap && (
            <div className="space-y-1">
              <Label className="text-[11px]">Monthly Cap ({currencyCode})</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={cfg.monthlyRecoveryCap}
                onChange={(e) =>
                  onPatch({
                    monthlyRecoveryCap: Math.max(0, Number(e.target.value) || 0),
                    maxDeductionPerPeriod: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Formula Preview */}
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
          Live Generated Formula Preview
        </p>
        <pre className="rounded-md bg-background/80 p-2 font-mono text-[11px] leading-relaxed text-foreground">
          {previewLines.join('\n')}
        </pre>
        <p className="text-[11px] leading-relaxed text-muted-foreground">{plainSummary}</p>
      </div>
    </div>
  );
}

export function UaeDamageRecoveryTestBreakdownPanel({
  employeeName,
  onEmployeeNameChange,
  wageBaseLabel,
  wageAmount,
  onWageAmountChange,
  approvedAmount,
  onApprovedAmountChange,
  approvedFlag,
  onApprovedFlagChange,
  duplicateFlag,
  onDuplicateFlagChange,
  breakdown,
  currencyCode,
}: {
  employeeName: string;
  onEmployeeNameChange: (v: string) => void;
  wageBaseLabel: string;
  wageAmount: string;
  onWageAmountChange: (v: string) => void;
  approvedAmount: string;
  onApprovedAmountChange: (v: string) => void;
  approvedFlag: boolean;
  onApprovedFlagChange: (v: boolean) => void;
  duplicateFlag: boolean;
  onDuplicateFlagChange: (v: boolean) => void;
  breakdown: GlobalPayrollDamageRecoverySimulationBreakdown | null;
  currencyCode: string;
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border/80 bg-muted/15 p-3 space-y-2.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="space-y-1">
            <Label className="text-[11px]">Test Employee</Label>
            <Input
              className="h-8 text-xs"
              value={employeeName}
              onChange={(e) => onEmployeeNameChange(e.target.value)}
              placeholder="Sample UAE Employee"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">
              {wageBaseLabel} ({currencyCode})
            </Label>
            <Input
              type="number"
              min={0}
              className="h-8 font-mono text-xs"
              value={wageAmount}
              onChange={(e) => onWageAmountChange(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Approved Damage Amount ({currencyCode})</Label>
            <Input
              type="number"
              min={0}
              className="h-8 font-mono text-xs"
              value={approvedAmount}
              onChange={(e) => onApprovedAmountChange(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Switch checked={approvedFlag} onCheckedChange={onApprovedFlagChange} />
            <span>Formally Approved Transaction</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <Switch checked={duplicateFlag} onCheckedChange={onDuplicateFlagChange} />
            <span>Simulate Duplicate Incident</span>
          </label>
        </div>
      </div>

      {breakdown && (
        <div className="rounded-lg border border-border/80 bg-card/70 p-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-foreground">
              Backend Damage Recovery Breakdown — {employeeName || 'Sample UAE Employee'}
            </span>
            <Badge
              variant="outline"
              className="border-rose-500/40 bg-rose-500/10 text-[10px] text-rose-700 dark:text-rose-300"
            >
              Employee Deduction (Reduces Net Pay)
            </Badge>
          </div>

          {(!breakdown.isApproved || breakdown.duplicateBlocked) && (
            <div className="flex items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-200">
              {breakdown.duplicateBlocked ? (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{breakdown.notes}</span>
            </div>
          )}

          <div className="overflow-hidden rounded-md border border-border/70">
            <table className="w-full text-[11px]">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-2.5 py-1.5 text-left font-medium">Particulars</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 font-mono">
                <tr>
                  <td className="px-2.5 py-1.5 font-sans text-muted-foreground">
                    Selected Wage Base ({breakdown.wageBase ?? 'Salary.Basic'})
                  </td>
                  <td className="px-2.5 py-1.5 text-right">
                    {fmtMoney(breakdown.wageBaseAmount ?? 0, currencyCode)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-sans text-muted-foreground">Payroll Divisor</td>
                  <td className="px-2.5 py-1.5 text-right">{breakdown.payrollDivisor ?? 30} days</td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-sans text-muted-foreground">Calculated Daily Wage</td>
                  <td className="px-2.5 py-1.5 text-right">
                    {fmtMoney(breakdown.dailyWage ?? 0, currencyCode)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-sans text-muted-foreground">Maximum Recovery Days</td>
                  <td className="px-2.5 py-1.5 text-right">{breakdown.maximumRecoveryDays ?? 5} days</td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-sans text-muted-foreground">
                    Calculated Maximum Recovery {breakdown.wageLimitApplied ? '(Applied)' : ''}
                  </td>
                  <td className="px-2.5 py-1.5 text-right">
                    {fmtMoney(breakdown.maximumRecoveryAmount ?? 0, currencyCode)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-sans text-muted-foreground">Approved Damage Amount</td>
                  <td className="px-2.5 py-1.5 text-right">
                    {fmtMoney(breakdown.approvedRecoveryAmount, currencyCode)}
                  </td>
                </tr>
                {breakdown.applyMonthlyCap && (
                  <tr>
                    <td className="px-2.5 py-1.5 font-sans text-muted-foreground">
                      Optional Monthly Cap {breakdown.monthlyCapApplied ? '(Applied)' : ''}
                    </td>
                    <td className="px-2.5 py-1.5 text-right">
                      {fmtMoney(breakdown.monthlyCapAmount ?? 0, currencyCode)}
                    </td>
                  </tr>
                )}
                <tr className="bg-emerald-500/10 font-semibold text-emerald-700 dark:text-emerald-300">
                  <td className="px-2.5 py-2 font-sans">Final Recovery Amount</td>
                  <td className="px-2.5 py-2 text-right">
                    {fmtMoney(breakdown.calculatedDeduction, currencyCode)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-sans text-muted-foreground">Net Pay Impact</td>
                  <td className="px-2.5 py-1.5 text-right text-rose-700 dark:text-rose-300">
                    -{fmtMoney(breakdown.calculatedDeduction, currencyCode)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-sans text-muted-foreground">Remaining Balance</td>
                  <td className="px-2.5 py-1.5 text-right">
                    {fmtMoney(breakdown.remainingBalance, currencyCode)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {breakdown.isApproved && !breakdown.duplicateBlocked && breakdown.notes && (
            <div className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/5 px-2.5 py-1.5 text-[11px] text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{breakdown.notes}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
