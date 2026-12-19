import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { UaeDeductionConfig } from '../utils/uaeDeductionConfig';

interface UaeDeductionConfigurationEditorProps {
  code: string;
  value: UaeDeductionConfig;
  formulaReference: string;
  effectiveFrom: string;
  effectiveTo: string;
  onChange: (next: UaeDeductionConfig) => void;
  onFormulaReferenceChange: (val: string) => void;
  onEffectiveFromChange: (val: string) => void;
  onEffectiveToChange: (val: string) => void;
}

function parseOptionalNumber(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function UaeDeductionConfigurationEditor({
  code,
  value,
  formulaReference,
  effectiveFrom,
  effectiveTo,
  onChange,
  onFormulaReferenceChange,
  onEffectiveFromChange,
  onEffectiveToChange,
}: UaeDeductionConfigurationEditorProps) {
  const upper = code.trim().toUpperCase();
  const patch = (p: Partial<UaeDeductionConfig>) => onChange({ ...value, ...p });

  return (
    <div className="space-y-4 rounded-lg border bg-muted/15 p-3.5">
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wide text-foreground">
          UAE Employee Deduction Configuration ({upper})
        </h4>
        <p className="text-xs text-muted-foreground">
          Editable business rules and limits. Formula Builder performs the calculation dynamically
          using these values and approved transaction inputs.
        </p>
      </div>

      {/* Common Configurable Fields */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Calculation Basis</span>
          <Select
            value={value.calculationBasis}
            onValueChange={(v) =>
              patch({ calculationBasis: v as UaeDeductionConfig['calculationBasis'] })
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Gross">Gross</SelectItem>
              <SelectItem value="Basic">Basic</SelectItem>
              <SelectItem value="DailyWage">Daily Wage</SelectItem>
              <SelectItem value="ApprovedTransaction">Approved Transaction</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Recovery Type</span>
          <Select
            value={value.recoveryType}
            onValueChange={(v) =>
              patch({ recoveryType: v as UaeDeductionConfig['recoveryType'] })
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Full">Full</SelectItem>
              <SelectItem value="Instalment">Instalment</SelectItem>
              <SelectItem value="Percentage">Percentage</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Formula Reference</span>
          <Input
            className="h-8 font-mono text-xs"
            value={formulaReference}
            onChange={(e) => onFormulaReferenceChange(e.target.value.toUpperCase())}
            placeholder="UAE_SALARY_ADVANCE"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Percentage or Fixed Amount</span>
          <Input
            type="number"
            className="h-8 font-mono text-xs"
            value={value.percentageOrFixedAmount ?? ''}
            onChange={(e) => patch({ percentageOrFixedAmount: parseOptionalNumber(e.target.value) })}
            placeholder="Optional"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Max Deduction Amount (AED)</span>
          <Input
            type="number"
            className="h-8 font-mono text-xs"
            value={value.maxDeductionAmount ?? ''}
            onChange={(e) => patch({ maxDeductionAmount: parseOptionalNumber(e.target.value) })}
            placeholder="Optional"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Max Monthly Recovery (AED)</span>
          <Input
            type="number"
            className="h-8 font-mono text-xs"
            value={value.maxMonthlyRecovery ?? ''}
            onChange={(e) => patch({ maxMonthlyRecovery: parseOptionalNumber(e.target.value) })}
            placeholder="Optional"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Effective From</span>
          <Input
            type="date"
            className="h-8 text-xs"
            value={effectiveFrom}
            onChange={(e) => onEffectiveFromChange(e.target.value)}
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-muted-foreground">Effective To</span>
          <Input
            type="date"
            className="h-8 text-xs"
            value={effectiveTo}
            onChange={(e) => onEffectiveToChange(e.target.value)}
          />
        </label>

        <label className="space-y-1 text-xs sm:col-span-2">
          <span className="font-medium text-muted-foreground">Employee Eligibility</span>
          <Input
            className="h-8 text-xs"
            value={value.employeeEligibility}
            onChange={(e) => patch({ employeeEligibility: e.target.value })}
          />
        </label>

        <label className="flex items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs">
          <span className="text-muted-foreground">Mandatory Deduction</span>
          <Switch checked={value.mandatory} onCheckedChange={(c) => patch({ mandatory: c })} />
        </label>

        <label className="flex items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs">
          <span className="text-muted-foreground">Approval Required</span>
          <Switch
            checked={value.approvalRequired}
            onCheckedChange={(c) => patch({ approvalRequired: c })}
          />
        </label>
      </div>

      {/* Component-Specific Rules */}
      <div className="space-y-2 border-t pt-3">
        <p className="text-xs font-medium text-muted-foreground">Component-Specific Policy Rules</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {upper === 'SALARY_ADVANCE' ? (
            <>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Maximum Advance (AED)</span>
                <Input
                  type="number"
                  className="h-8 font-mono text-xs"
                  value={value.maxAdvanceAmount ?? ''}
                  onChange={(e) => patch({ maxAdvanceAmount: parseOptionalNumber(e.target.value) })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Default Instalment Count</span>
                <Input
                  type="number"
                  className="h-8 font-mono text-xs"
                  value={value.instalmentCount ?? ''}
                  onChange={(e) => patch({ instalmentCount: parseOptionalNumber(e.target.value) })}
                />
              </label>
              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="text-muted-foreground">Monthly Recovery Policy</span>
                <Input
                  className="h-8 text-xs"
                  value={value.monthlyRecoveryPolicy ?? ''}
                  onChange={(e) => patch({ monthlyRecoveryPolicy: e.target.value })}
                />
              </label>
            </>
          ) : null}

          {upper === 'LOAN_EMI' ? (
            <>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Interest Policy</span>
                <Input
                  className="h-8 text-xs"
                  value={value.interestPolicy ?? ''}
                  onChange={(e) => patch({ interestPolicy: e.target.value })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">EMI Method</span>
                <Input
                  className="h-8 text-xs"
                  value={value.emiMethod ?? ''}
                  onChange={(e) => patch({ emiMethod: e.target.value })}
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs sm:col-span-2">
                <span className="text-muted-foreground">Outstanding Balance Control (Cap by balance)</span>
                <Switch
                  checked={value.outstandingBalanceControl ?? true}
                  onCheckedChange={(c) => patch({ outstandingBalanceControl: c })}
                />
              </label>
            </>
          ) : null}

          {upper === 'FINE' ? (
            <>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Max Monthly Wage Limit (%)</span>
                <Input
                  type="number"
                  step="0.5"
                  className="h-8 font-mono text-xs"
                  value={value.maxMonthlyWagePercent ?? ''}
                  onChange={(e) =>
                    patch({ maxMonthlyWagePercent: parseOptionalNumber(e.target.value) })
                  }
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs">
                <span className="text-muted-foreground">Disciplinary Reference Required</span>
                <Switch
                  checked={value.disciplinaryReferenceRequired ?? true}
                  onCheckedChange={(c) => patch({ disciplinaryReferenceRequired: c })}
                />
              </label>
            </>
          ) : null}

          {upper === 'DAMAGE_RECOVERY' ? (
            <>
              <label className="flex items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs">
                <span className="text-muted-foreground">5-Days-Wage Monthly Limit</span>
                <Switch
                  checked={value.fiveDaysWageMonthlyLimit ?? true}
                  onCheckedChange={(c) => patch({ fiveDaysWageMonthlyLimit: c })}
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs">
                <span className="text-muted-foreground">Court-Approved Exception Allowed</span>
                <Switch
                  checked={value.courtApprovedException ?? false}
                  onCheckedChange={(c) => patch({ courtApprovedException: c })}
                />
              </label>
              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="text-muted-foreground">Recovery Schedule</span>
                <Input
                  className="h-8 text-xs"
                  value={value.recoverySchedule ?? ''}
                  onChange={(e) => patch({ recoverySchedule: e.target.value })}
                />
              </label>
            </>
          ) : null}

          {upper === 'LOP' ? (
            <>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Payroll Day Divisor</span>
                <Input
                  type="number"
                  className="h-8 font-mono text-xs"
                  value={value.payrollDivisor ?? ''}
                  onChange={(e) => patch({ payrollDivisor: parseOptionalNumber(e.target.value) })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Unpaid-Day Proration</span>
                <Input
                  className="h-8 text-xs"
                  value={value.unpaidDayProration ?? ''}
                  onChange={(e) => patch({ unpaidDayProration: e.target.value })}
                />
              </label>
            </>
          ) : null}

          {upper === 'NOTICE_PERIOD_RECOVERY' ? (
            <>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Contractual Notice Days</span>
                <Input
                  type="number"
                  className="h-8 font-mono text-xs"
                  value={value.noticeDays ?? ''}
                  onChange={(e) => patch({ noticeDays: parseOptionalNumber(e.target.value) })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Payroll Day Divisor</span>
                <Input
                  type="number"
                  className="h-8 font-mono text-xs"
                  value={value.payrollDivisor ?? ''}
                  onChange={(e) => patch({ payrollDivisor: parseOptionalNumber(e.target.value) })}
                />
              </label>
              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="text-muted-foreground">Last Wage Basis</span>
                <Input
                  className="h-8 text-xs"
                  value={value.lastWageBasis ?? ''}
                  onChange={(e) => patch({ lastWageBasis: e.target.value })}
                />
              </label>
            </>
          ) : null}

          {upper === 'HEALTH_COPAY' ? (
            <>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Insurance Plan</span>
                <Input
                  className="h-8 text-xs"
                  value={value.insurancePlan ?? ''}
                  onChange={(e) => patch({ insurancePlan: e.target.value })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Co-Pay Percentage (%)</span>
                <Input
                  type="number"
                  className="h-8 font-mono text-xs"
                  value={value.copayPercentage ?? ''}
                  onChange={(e) => patch({ copayPercentage: parseOptionalNumber(e.target.value) })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Monthly Employee Claim Limit (AED)</span>
                <Input
                  type="number"
                  className="h-8 font-mono text-xs"
                  value={value.claimLimit ?? ''}
                  onChange={(e) => patch({ claimLimit: parseOptionalNumber(e.target.value) })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Employee Share (%)</span>
                <Input
                  type="number"
                  className="h-8 font-mono text-xs"
                  value={value.employeeSharePercent ?? ''}
                  onChange={(e) =>
                    patch({ employeeSharePercent: parseOptionalNumber(e.target.value) })
                  }
                />
              </label>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
