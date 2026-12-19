import {
  AlertTriangle,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Coins,
  Copy,
  Percent,
  Scale,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { FormulaAstNode } from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import { previewAst } from '../../utils/formulaAst';
import {
  BALANCE_SUBTRACTABLE_COMPONENTS,
  CONDITIONAL_OPERATORS,
  allowedCalcTypesForFixedEarning,
  allowedSalaryBasesForComponent,
  buildFixedEarningExplanation,
  buildFixedEarningReadableFormula,
  validateFixedEarningConfig,
  type FixedEarningCalcType,
  type UaeFixedEarningGuidedState,
} from '../../utils/uaeFixedEarningsConfig';

export interface UaeFixedEarningGuidedPanelProps {
  componentCode: string;
  componentName: string;
  currencyCode: string;
  state: UaeFixedEarningGuidedState;
  ast: FormulaAstNode;
  precision: number;
  rounding: string;
  onChangeState: (patch: Partial<UaeFixedEarningGuidedState>) => void;
  onSwitchToAdvanced: () => void;
}

const CALC_TYPE_META: Record<
  FixedEarningCalcType,
  { label: string; icon: typeof Coins }
> = {
  Fixed: { label: 'Fixed Amount', icon: Coins },
  Percentage: { label: 'Percentage', icon: Percent },
  DirectInput: { label: 'Direct Input', icon: UserCheck },
  Balance: { label: 'Balance', icon: Scale },
  FormulaBased: { label: 'Formula Based', icon: Calculator },
  Conditional: { label: 'Conditional', icon: SlidersHorizontal },
};

export function UaeFixedEarningGuidedPanel({
  componentCode,
  componentName,
  currencyCode,
  state,
  ast,
  precision,
  rounding,
  onChangeState,
  onSwitchToAdvanced,
}: UaeFixedEarningGuidedPanelProps) {
  const [copied, setCopied] = useState(false);
  const [showTechnicalExpr, setShowTechnicalExpr] = useState(false);

  const allowedTypes = allowedCalcTypesForFixedEarning(componentCode);
  const salaryBases = allowedSalaryBasesForComponent(componentCode);
  const validationErrors = validateFixedEarningConfig(componentCode, state, ast);

  const readableFormula = buildFixedEarningReadableFormula(
    componentName,
    state,
    ast,
    currencyCode,
  );
  const technicalPreview = previewAst(ast);
  const explanation = buildFixedEarningExplanation(
    componentCode,
    componentName,
    state,
    currencyCode,
  );

  function toggleBalanceComponent(varName: string) {
    const exists = state.balanceSubtractVars.includes(varName);
    const next = exists
      ? state.balanceSubtractVars.filter((v) => v !== varName)
      : [...state.balanceSubtractVars, varName];
    onChangeState({ balanceSubtractVars: next });
  }

  return (
    <div className="space-y-3.5" data-testid="uae-fixed-earning-guided-panel">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Build Calculation Formula</h3>
        <p className="text-xs text-muted-foreground">
          Configure how <strong className="text-foreground">{componentName}</strong> is calculated
          using a simple, guided approach.
        </p>
      </div>

      {/* Compact Visual Calculation Type Cards */}
      <div className="space-y-1.5">
        <Label className="text-xs">
          Calculation Type <span className="text-destructive">*</span>
        </Label>
        <div
          className={cn(
            'grid gap-1.5',
            allowedTypes.length >= 6 ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-5',
          )}
        >
          {allowedTypes.map((type) => {
            const meta = CALC_TYPE_META[type];
            const Icon = meta.icon;
            const active = state.calcType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => {
                  if (type === 'FormulaBased') {
                    onChangeState({ calcType: 'FormulaBased' });
                    onSwitchToAdvanced();
                    return;
                  }
                  onChangeState({ calcType: type });
                }}
                className={cn(
                  'flex flex-col items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2.5 text-center transition-all',
                  active
                    ? 'border-amber-400 bg-amber-400/12 text-amber-700 dark:text-amber-300 shadow-xs'
                    : 'border-border/70 bg-muted/15 text-muted-foreground hover:border-border hover:text-foreground',
                )}
              >
                <Icon
                  className={cn('h-4 w-4', active ? 'text-amber-400' : 'text-muted-foreground')}
                />
                <span className="text-[11px] font-medium leading-tight">{meta.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Inputs per Calculation Type */}
      {state.calcType === 'Percentage' && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-muted/15 p-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-xs">
              Base Salary Reference <span className="text-destructive">*</span>
            </Label>
            <Select
              value={state.baseVariable}
              onValueChange={(v) => onChangeState({ baseVariable: v })}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {salaryBases.map((b) => (
                  <SelectItem key={b.value} value={b.value} className="text-xs">
                    {b.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">
              Percentage (%) <span className="text-destructive">*</span>
            </Label>
            <Input
              type="number"
              min={0}
              max={100}
              step="0.5"
              className="h-9 font-mono text-xs"
              value={state.percentage}
              onChange={(e) =>
                onChangeState({
                  percentage: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                })
              }
            />
          </div>
        </div>
      )}

      {state.calcType === 'Fixed' && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-muted/15 p-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-xs">
              Monthly {componentName} ({currencyCode}) <span className="text-destructive">*</span>
            </Label>
            <Input
              type="number"
              min={0}
              step="0.01"
              className="h-9 font-mono text-xs"
              value={state.fixedAmount}
              onChange={(e) =>
                onChangeState({ fixedAmount: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
          <div className="flex flex-col justify-end text-[11px] text-muted-foreground">
            <span>Precision: {precision} decimals</span>
            <span>Rounding: {rounding}</span>
          </div>
        </div>
      )}

      {state.calcType === 'DirectInput' && (
        <div className="space-y-2 rounded-xl border border-border/70 bg-muted/15 p-3">
          <div className="space-y-1">
            <Label className="text-xs">
              Employee Salary Input Variable <span className="text-destructive">*</span>
            </Label>
            <Select
              value={state.directInputVar}
              onValueChange={(v) => onChangeState({ directInputVar: v })}
            >
              <SelectTrigger className="h-9 font-mono text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Salary.TransportAllowance" className="text-xs">
                  Employee Transport Allowance (Salary.TransportAllowance)
                </SelectItem>
                <SelectItem value="Salary.Basic" className="text-xs">
                  Employee Basic Salary (Salary.Basic)
                </SelectItem>
                <SelectItem value="Salary.Base" className="text-xs">
                  Employee Contractual Base (Salary.Base)
                </SelectItem>
                <SelectItem value="Salary.MonthlyGross" className="text-xs">
                  Employee Monthly Gross (Salary.MonthlyGross)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Resolves per employee from Employee Payroll Setup — no hardcoded amount.
          </p>
        </div>
      )}

      {state.calcType === 'Balance' && (
        <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
          <div className="space-y-1">
            <Label className="text-xs">
              Target Salary Package Base <span className="text-destructive">*</span>
            </Label>
            <Select
              value={state.balanceBaseVar}
              onValueChange={(v) => onChangeState({ balanceBaseVar: v })}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {salaryBases
                  .filter((b) => b.value !== 'Salary.Basic')
                  .map((b) => (
                    <SelectItem key={b.value} value={b.value} className="text-xs">
                      {b.label}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">
              Subtract Components (Dependency-Aware) <span className="text-destructive">*</span>
            </Label>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {BALANCE_SUBTRACTABLE_COMPONENTS.filter(
                (c) => c.code.toUpperCase() !== componentCode.trim().toUpperCase(),
              ).map((comp) => {
                const checked = state.balanceSubtractVars.includes(comp.varName);
                return (
                  <button
                    key={comp.varName}
                    type="button"
                    onClick={() => toggleBalanceComponent(comp.varName)}
                    className={cn(
                      'flex items-center justify-between rounded-lg border px-2.5 py-2 text-left text-xs transition-colors',
                      checked
                        ? 'border-amber-400/70 bg-amber-400/10 text-foreground'
                        : 'border-border/70 bg-background/50 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span className="font-medium">{comp.label}</span>
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded border text-[10px]',
                        checked
                          ? 'border-amber-400 bg-amber-400 text-slate-950'
                          : 'border-border',
                      )}
                    >
                      {checked ? '✓' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visual Balance Equation Breakdown */}
          <div className="rounded-lg border border-border/70 bg-background/60 p-2.5 text-xs">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Visual Balance Formula
            </p>
            <div className="mt-1.5 space-y-1 font-mono text-[11px]">
              <div className="text-foreground">
                + {state.balanceBaseVar === 'Salary.MonthlyGross' ? 'Monthly Gross' : state.balanceBaseVar}
              </div>
              {state.balanceSubtractVars.map((v) => (
                <div key={v} className="pl-2 text-rose-400">
                  − {BALANCE_SUBTRACTABLE_COMPONENTS.find((c) => c.varName === v)?.label ?? v}
                </div>
              ))}
              <div className="border-t border-border/60 pt-1 font-semibold text-emerald-400">
                = {componentName}
              </div>
            </div>
          </div>
        </div>
      )}

      {state.calcType === 'Conditional' && (
        <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-[11px]">IF Variable</Label>
              <Select
                value={state.condVariable}
                onValueChange={(v) => onChangeState({ condVariable: v })}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {salaryBases.map((b) => (
                    <SelectItem key={b.value} value={b.value} className="text-xs">
                      {b.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Operator</Label>
              <Select
                value={state.condOperator}
                onValueChange={(v) =>
                  onChangeState({
                    condOperator: v as UaeFixedEarningGuidedState['condOperator'],
                  })
                }
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONDITIONAL_OPERATORS.map((o) => (
                    <SelectItem key={o.value} value={o.value} className="text-xs">
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Threshold ({currencyCode})</Label>
              <Input
                type="number"
                className="h-8 font-mono text-xs"
                value={state.condValue}
                onChange={(e) => onChangeState({ condValue: Number(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {/* THEN branch */}
            <div className="space-y-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5">
              <Label className="text-[11px] font-semibold text-emerald-400">THEN Result</Label>
              <Select
                value={state.condThenType}
                onValueChange={(v) =>
                  onChangeState({ condThenType: v as 'Fixed' | 'Percentage' })
                }
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Percentage">Percentage of Base</SelectItem>
                  <SelectItem value="Fixed">Fixed Amount ({currencyCode})</SelectItem>
                </SelectContent>
              </Select>
              {state.condThenType === 'Percentage' ? (
                <Input
                  type="number"
                  min={0}
                  max={100}
                  className="h-8 font-mono text-xs"
                  value={state.condThenPercent}
                  onChange={(e) =>
                    onChangeState({ condThenPercent: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder="Percentage %"
                />
              ) : (
                <Input
                  type="number"
                  min={0}
                  className="h-8 font-mono text-xs"
                  value={state.condThenAmount}
                  onChange={(e) =>
                    onChangeState({ condThenAmount: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder={`Amount (${currencyCode})`}
                />
              )}
            </div>

            {/* ELSE branch */}
            <div className="space-y-1.5 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5">
              <Label className="text-[11px] font-semibold text-amber-400">ELSE Result</Label>
              <Select
                value={state.condElseType}
                onValueChange={(v) =>
                  onChangeState({ condElseType: v as 'Fixed' | 'Percentage' })
                }
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Percentage">Percentage of Base</SelectItem>
                  <SelectItem value="Fixed">Fixed Amount ({currencyCode})</SelectItem>
                </SelectContent>
              </Select>
              {state.condElseType === 'Percentage' ? (
                <Input
                  type="number"
                  min={0}
                  max={100}
                  className="h-8 font-mono text-xs"
                  value={state.condElsePercent}
                  onChange={(e) =>
                    onChangeState({ condElsePercent: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder="Percentage %"
                />
              ) : (
                <Input
                  type="number"
                  min={0}
                  className="h-8 font-mono text-xs"
                  value={state.condElseAmount}
                  onChange={(e) =>
                    onChangeState({ condElseAmount: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder={`Amount (${currencyCode})`}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Inline Validation Warnings */}
      {validationErrors.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{validationErrors.join(' ')}</span>
        </div>
      )}

      {/* Formula Preview Card (Human-Readable Default + Collapsible Technical Details) */}
      <div className="space-y-2.5 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
              <Code2 className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-semibold text-foreground">Formula Preview</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-[11px]"
            onClick={() => {
              if (navigator.clipboard) {
                void navigator.clipboard.writeText(technicalPreview || readableFormula);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }
            }}
          >
            {copied ? (
              <>
                <Check className="mr-1 h-3 w-3 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="mr-1 h-3 w-3" />
                Copy
              </>
            )}
          </Button>
        </div>

        <div className="rounded-lg border border-emerald-500/20 bg-slate-950/90 px-3 py-2.5 font-mono text-xs text-emerald-400">
          {readableFormula}
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">{explanation}</p>

        {/* Collapsed Advanced Technical Expression */}
        <div className="border-t border-emerald-500/15 pt-1.5">
          <button
            type="button"
            onClick={() => setShowTechnicalExpr((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
          >
            {showTechnicalExpr ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
            Advanced Details (Engine Expression)
          </button>
          {showTechnicalExpr && (
            <div className="mt-1.5 overflow-x-auto rounded border border-border/60 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-amber-300">
              {technicalPreview || '—'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
