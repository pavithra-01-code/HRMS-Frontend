import {
  AlertTriangle,
  ArrowDownUp,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Coins,
  Copy,
  Percent,
  SlidersHorizontal,
  TrendingUp,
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
import { Switch } from '@/components/ui/switch';
import type { FormulaAstNode } from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import { previewAst } from '../../utils/formulaAst';
import { CONDITIONAL_OPERATORS } from '../../utils/uaeFixedEarningsConfig';
import {
  VARIABLE_SALARY_BASES,
  allowedCalcTypesForVariableEarning,
  buildVariableEarningExplanation,
  buildVariableEarningReadableFormula,
  isSalesIncentiveComponent,
  validateVariableEarningConfig,
  type UaeVariableEarningGuidedState,
  type VariableEarningCalcType,
} from '../../utils/uaeVariableEarningsConfig';

export interface UaeVariableEarningGuidedPanelProps {
  componentCode: string;
  componentName: string;
  currencyCode: string;
  state: UaeVariableEarningGuidedState;
  ast: FormulaAstNode;
  onChangeState: (patch: Partial<UaeVariableEarningGuidedState>) => void;
  onSwitchToAdvanced: () => void;
}

const VAR_CALC_META: Record<VariableEarningCalcType, { label: string; icon: typeof Coins }> = {
  Commission: { label: 'Commission %', icon: TrendingUp },
  DirectInput: { label: 'Direct Input', icon: UserCheck },
  Fixed: { label: 'Fixed Amount', icon: Coins },
  Percentage: { label: 'Percentage', icon: Percent },
  CapFloor: { label: 'Cap / Floor', icon: ArrowDownUp },
  Conditional: { label: 'Conditional', icon: SlidersHorizontal },
  FormulaBased: { label: 'Formula Based', icon: Calculator },
};

export function UaeVariableEarningGuidedPanel({
  componentCode,
  componentName,
  currencyCode,
  state,
  ast,
  onChangeState,
  onSwitchToAdvanced,
}: UaeVariableEarningGuidedPanelProps) {
  const [copied, setCopied] = useState(false);
  const [showTechnical, setShowTechnical] = useState(false);

  const isSales = isSalesIncentiveComponent(componentCode);
  const allowedTypes = allowedCalcTypesForVariableEarning(componentCode);
  const validationErrors = validateVariableEarningConfig(state);
  const readableFormula = buildVariableEarningReadableFormula(
    componentCode,
    componentName,
    state,
    ast,
    currencyCode,
  );
  const technicalPreview = previewAst(ast);
  const explanation = buildVariableEarningExplanation(
    componentCode,
    componentName,
    state,
    currencyCode,
  );

  return (
    <div className="space-y-3.5" data-testid="uae-variable-earning-guided-panel">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Build Calculation Formula</h3>
        <p className="text-xs text-muted-foreground">
          Configure <strong className="text-foreground">{componentName}</strong> using simple,
          non-technical guided controls.
        </p>
      </div>

      {/* Calculation Type Selector Tiles */}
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
            const meta = VAR_CALC_META[type];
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

      {/* Dynamic Inputs */}
      {state.calcType === 'Commission' && (
        <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Sales Input Source</Label>
              <Input
                className="h-9 bg-muted/30 font-mono text-xs"
                value="Input.ApprovedSalesAmount"
                readOnly
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">
                Default Commission Rate (%) <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.25"
                className="h-9 font-mono text-xs"
                value={state.commissionRate}
                onChange={(e) =>
                  onChangeState({
                    commissionRate: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="space-y-1.5 rounded-lg border border-border/60 bg-background/50 p-2.5">
              <label className="flex cursor-pointer items-center justify-between text-xs">
                <span className="font-medium">Minimum Eligible Sales</span>
                <Switch
                  checked={state.applyThreshold}
                  onCheckedChange={(checked) => onChangeState({ applyThreshold: checked })}
                />
              </label>
              {state.applyThreshold && (
                <Input
                  type="number"
                  min={0}
                  className="h-8 font-mono text-xs"
                  value={state.minSalesThreshold}
                  onChange={(e) =>
                    onChangeState({ minSalesThreshold: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder={`Threshold (${currencyCode})`}
                />
              )}
            </div>

            <div className="space-y-1.5 rounded-lg border border-border/60 bg-background/50 p-2.5">
              <label className="flex cursor-pointer items-center justify-between text-xs">
                <span className="font-medium">Maximum Incentive Cap</span>
                <Switch
                  checked={state.applyMaxCap}
                  onCheckedChange={(checked) => onChangeState({ applyMaxCap: checked })}
                />
              </label>
              {state.applyMaxCap && (
                <Input
                  type="number"
                  min={0}
                  className="h-8 font-mono text-xs"
                  value={state.maxIncentiveCap}
                  onChange={(e) =>
                    onChangeState({ maxIncentiveCap: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder={`Max Cap (${currencyCode})`}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {state.calcType === 'DirectInput' && (
        <div className="space-y-2 rounded-xl border border-border/70 bg-muted/15 p-3">
          <div className="space-y-1">
            <Label className="text-xs">Approved Input Variable (Recommended)</Label>
            <Input
              className="h-9 bg-muted/30 font-mono text-xs text-emerald-400"
              value={isSales ? 'Input.ApprovedSalesAmount' : 'Input.ApprovedVariablePay'}
              readOnly
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Pulls formally approved employee variable pay transactions for the payroll period —
            unapproved amounts are automatically excluded.
          </p>
        </div>
      )}

      {state.calcType === 'Fixed' && (
        <div className="space-y-1 rounded-xl border border-border/70 bg-muted/15 p-3">
          <Label className="text-xs">
            Fixed Incentive / Payout Amount ({currencyCode}){' '}
            <span className="text-destructive">*</span>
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
      )}

      {state.calcType === 'Percentage' && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-muted/15 p-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-xs">Salary Base *</Label>
            <Select
              value={state.baseVariable}
              onValueChange={(v) => onChangeState({ baseVariable: v })}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VARIABLE_SALARY_BASES.map((b) => (
                  <SelectItem key={b.value} value={b.value} className="text-xs">
                    {b.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Percentage (%) *</Label>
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

      {state.calcType === 'CapFloor' && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-muted/15 p-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-xs">Minimum Floor ({currencyCode})</Label>
            <Input
              type="number"
              min={0}
              className="h-9 font-mono text-xs"
              value={state.floorAmount}
              onChange={(e) =>
                onChangeState({ floorAmount: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Maximum Cap ({currencyCode})</Label>
            <Input
              type="number"
              min={0}
              className="h-9 font-mono text-xs"
              value={state.capAmount}
              onChange={(e) =>
                onChangeState({ capAmount: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
        </div>
      )}

      {state.calcType === 'Conditional' && (
        <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/15 p-3">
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
                  <SelectItem value="Input.ApprovedSalesAmount">Approved Sales Amount</SelectItem>
                  <SelectItem value="Input.ApprovedVariablePay">Approved Variable Pay</SelectItem>
                  <SelectItem value="Salary.MonthlyGross">Monthly Gross</SelectItem>
                  <SelectItem value="Salary.Basic">Basic Salary</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Operator</Label>
              <Select
                value={state.condOperator}
                onValueChange={(v) =>
                  onChangeState({
                    condOperator: v as UaeVariableEarningGuidedState['condOperator'],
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

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-[11px] text-emerald-400">THEN Calculate</Label>
              <Select
                value={state.condThenType}
                onValueChange={(v) =>
                  onChangeState({
                    condThenType: v as UaeVariableEarningGuidedState['condThenType'],
                  })
                }
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {isSales && <SelectItem value="Commission">Commission (% of Sales)</SelectItem>}
                  <SelectItem value="Fixed">Fixed Amount ({currencyCode})</SelectItem>
                  <SelectItem value="Percentage">Percentage of Base</SelectItem>
                </SelectContent>
              </Select>
              {state.condThenType === 'Fixed' && (
                <Input
                  type="number"
                  min={0}
                  className="h-8 font-mono text-xs"
                  value={state.condThenAmount}
                  onChange={(e) =>
                    onChangeState({ condThenAmount: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              )}
              {state.condThenType === 'Percentage' && (
                <Input
                  type="number"
                  min={0}
                  max={100}
                  className="h-8 font-mono text-xs"
                  value={state.condThenPercent}
                  onChange={(e) =>
                    onChangeState({ condThenPercent: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-amber-400">ELSE Amount ({currencyCode})</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={state.condElseAmount}
                onChange={(e) =>
                  onChangeState({ condElseAmount: Math.max(0, Number(e.target.value) || 0) })
                }
              />
            </div>
          </div>
        </div>
      )}

      {validationErrors.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{validationErrors.join(' ')}</span>
        </div>
      )}

      {/* Formula Preview Card */}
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

        <div className="border-t border-emerald-500/15 pt-1.5">
          <button
            type="button"
            onClick={() => setShowTechnical((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
          >
            {showTechnical ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
            Advanced Details (Engine Expression)
          </button>
          {showTechnical && (
            <div className="mt-1.5 overflow-x-auto rounded border border-border/60 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-amber-300">
              {technicalPreview || '—'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
