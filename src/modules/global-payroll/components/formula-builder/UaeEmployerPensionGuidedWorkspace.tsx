import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  FileCheck2,
  History,
  Info,
  Play,
  Save,
  Send,
  Settings2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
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
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  FormulaAstNode,
  FormulaTestRunResult,
  GlobalPayrollFormulaFunction,
  GlobalPayrollFormulaListItem,
  GlobalPayrollFormulaValidation,
  GlobalPayrollFormulaVariable,
  GlobalPayrollStatutoryRuleListItem,
} from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  useCreateFormulaVersion,
  useCreateStatutoryRuleVersion,
  useGlobalPayrollFormula,
  useGlobalPayrollStatutoryRule,
  usePublishFormula,
  usePublishStatutoryRule,
  useSaveGlobalPayrollFormula,
  useSaveGlobalPayrollStatutoryRule,
  useTestRunFormula,
  useValidateFormula,
} from '../../hooks/useGlobalPayroll';
import { collectVariables, parseAst, previewAst, serializeAst } from '../../utils/formulaAst';
import {
  EMPLOYER_PENSION_CALC_METHODS,
  EMPLOYER_PENSION_CATEGORIES,
  EMPLOYER_PENSION_SALARY_BASES,
  buildEmployerPensionPlainExplanation,
  buildUaeEmployerPensionFormulaAst,
  canRepresentEmployerPensionAstInGuided,
  defaultUaeEmployerPensionConfig,
  parseUaeEmployerPensionConfig,
  serializeUaeEmployerPensionConfig,
  validateUaeEmployerPensionConfig,
  type EmployerPensionCalcMethod,
  type EmployerPensionEmployeeCategory,
  type EmployerPensionSalaryBase,
  type UaeEmployerPensionConfig,
} from '../../utils/uaeEmployerPensionConfig';
import { AstNodeEditor } from './AstNodeEditor';

export interface UaeEmployerPensionGuidedWorkspaceProps {
  countryCode: string;
  currencyCode: string;
  activeRuleItem: GlobalPayrollStatutoryRuleListItem | null;
  formulas: GlobalPayrollFormulaListItem[];
  variables: GlobalPayrollFormulaVariable[];
  functions: GlobalPayrollFormulaFunction[];
  onDirtyChange: (dirty: boolean) => void;
  onWorkflowStepChange: (step: number) => void;
  onSwitchToLegacy: (opts?: { ruleCode?: string }) => void;
}

type CenterTab = 'configuration' | 'formula' | 'eligibility' | 'test' | 'history';

function formatAed(amount: number | null | undefined, currency = 'AED'): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return `${currency} 0.00`;
  return `${currency} ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function UaeEmployerPensionGuidedWorkspace({
  countryCode,
  currencyCode,
  activeRuleItem,
  formulas,
  variables,
  functions,
  onDirtyChange,
  onWorkflowStepChange,
  onSwitchToLegacy,
}: UaeEmployerPensionGuidedWorkspaceProps) {
  const [centerTab, setCenterTab] = useState<CenterTab>('configuration');
  const [formulaEditMode, setFormulaEditMode] = useState<'guided' | 'advanced'>('guided');
  const [guidedWarning, setGuidedWarning] = useState<string | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(true);

  const [config, setConfig] = useState<UaeEmployerPensionConfig>(() =>
    defaultUaeEmployerPensionConfig(),
  );
  const [effectiveFrom, setEffectiveFrom] = useState('2025-01-01');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [dirty, setDirty] = useState(false);

  // Sample Test & Preview inputs (clearly illustrative, user-editable)
  const [sampleSalary, setSampleSalary] = useState('40000');
  const [sampleRate, setSampleRate] = useState('5');
  const [sampleIsGpssaCovered, setSampleIsGpssaCovered] = useState(false);
  const [testResult, setTestResult] = useState<FormulaTestRunResult | null>(null);

  const [validation, setValidation] = useState<GlobalPayrollFormulaValidation | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [viewingVersionId, setViewingVersionId] = useState<string | null>(null);
  const [compareVersionIds, setCompareVersionIds] = useState<[string, string] | null>(null);

  const ruleDetail = useGlobalPayrollStatutoryRule(activeRuleItem?.id ?? null);

  const formulaListItem = useMemo(() => {
    const code = (activeRuleItem?.code || 'UAE-EMPLOYER-PENSION').toUpperCase();
    return (
      formulas.find(
        (f) =>
          (f.mappedComponentCode ?? '').toUpperCase() === code ||
          f.code.toUpperCase() === 'UAE_EMPLOYER_PENSION',
      ) ?? null
    );
  }, [activeRuleItem?.code, formulas]);

  const formulaDetail = useGlobalPayrollFormula(formulaListItem?.id ?? null);
  const [editableAst, setEditableAst] = useState<FormulaAstNode>(() =>
    buildUaeEmployerPensionFormulaAst(defaultUaeEmployerPensionConfig()),
  );

  // Backend mutations
  const saveRule = useSaveGlobalPayrollStatutoryRule();
  const publishRule = usePublishStatutoryRule();
  const createRuleVersion = useCreateStatutoryRuleVersion();
  const saveFormula = useSaveGlobalPayrollFormula();
  const createFormulaVersion = useCreateFormulaVersion();
  const validateFormula = useValidateFormula();
  const publishFormula = usePublishFormula();
  const testRun = useTestRunFormula();

  // Hydrate configuration from backend statutory rule version
  useEffect(() => {
    const ver = ruleDetail.data?.currentVersion;
    if (!ver) return;
    const parsed = parseUaeEmployerPensionConfig(ver.ratesJson);
    setConfig(parsed);
    setSampleRate(String(parsed.employerRate));
    setEffectiveFrom(ver.effectiveFrom ? ver.effectiveFrom.slice(0, 10) : '2025-01-01');
    setEffectiveTo(ver.effectiveTo ? ver.effectiveTo.slice(0, 10) : '');
    setDirty(false);
    onDirtyChange(false);
  }, [ruleDetail.data?.id, ruleDetail.data?.currentVersion?.id, onDirtyChange]);

  // Hydrate AST from backend formula detail
  useEffect(() => {
    const json = formulaDetail.data?.currentVersion?.astJson;
    if (json) {
      const parsed = parseAst(json);
      if (parsed) {
        setEditableAst(parsed);
        return;
      }
    }
    setEditableAst(buildUaeEmployerPensionFormulaAst(config));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate on formula detail change
  }, [formulaDetail.data?.id, formulaDetail.data?.currentVersion?.id]);

  const ruleStatus = ruleDetail.data?.status ?? activeRuleItem?.status ?? 'Draft';
  const ruleVersionLabel =
    ruleDetail.data?.currentVersionLabel ?? activeRuleItem?.currentVersionLabel ?? 'v1.0';
  const isPublished = ruleStatus === 'Published';

  useEffect(() => {
    if (isPublished) onWorkflowStepChange(4);
    else if (testResult?.success || centerTab === 'test') onWorkflowStepChange(3);
    else onWorkflowStepChange(2);
  }, [centerTab, isPublished, onWorkflowStepChange, testResult?.success]);

  function updateConfig(patch: Partial<UaeEmployerPensionConfig>) {
    const next: UaeEmployerPensionConfig = {
      ...config,
      ...patch,
      preventDuplicateWithGpssaEmployer:
        patch.excludeGpssaCovered ?? config.excludeGpssaCovered,
      employerOnly: true,
      reducesNetPay: false,
    };
    setConfig(next);
    if (patch.employerRate !== undefined) {
      setSampleRate(String(patch.employerRate));
    }
    setDirty(true);
    onDirtyChange(true);
    setStatusMessage(null);
    if (formulaEditMode === 'guided' && canRepresentEmployerPensionAstInGuided(editableAst)) {
      setEditableAst(buildUaeEmployerPensionFormulaAst(next));
    }
  }

  function parseOptNum(raw: string): number | null {
    const t = raw.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function handleFormulaModeSwitch(nextMode: 'guided' | 'advanced') {
    if (nextMode === formulaEditMode) return;
    setGuidedWarning(null);
    if (nextMode === 'guided' && !canRepresentEmployerPensionAstInGuided(editableAst)) {
      setGuidedWarning(
        'This formula contains custom Advanced AST logic that cannot be represented in Guided Mode without altering the expression. Stay in Advanced AST Mode to preserve your custom AST, or click "Reset to Guided Formula" to regenerate it.',
      );
      return;
    }
    setFormulaEditMode(nextMode);
  }

  async function handleRunTestPreview() {
    setErrorMessage(null);
    setStatusMessage(null);

    const salaryNum = Number(sampleSalary);
    const rateNum = Number(sampleRate);
    if (!Number.isFinite(salaryNum) || salaryNum < 0) {
      setErrorMessage('Contribution Salary must be a valid non-negative amount.');
      return;
    }
    if (config.calculationMethod === 'Percentage' && (!Number.isFinite(rateNum) || rateNum < 0 || rateNum > 100)) {
      setErrorMessage('Employer Rate must be between 0% and 100%.');
      return;
    }

    const salaryVar = config.contributionSalaryBasis || 'Salary.Basic';
    const inputs: Record<string, number> = {
      'Salary.Basic': salaryNum,
      'Salary.ContributionAccountSalary': salaryNum,
      [salaryVar]: salaryNum,
      'Config.Pension.EmployerRate': Number.isFinite(rateNum) ? rateNum : config.employerRate,
      'Config.Pension.WageFloor': config.minContributionSalary ?? 0,
      'Config.Pension.WageCeiling': config.maxContributionSalary ?? 0,
      'Config.Pension.FixedContribution': config.fixedContribution,
      'Config.Pension.ExcludeGpssaCovered': config.excludeGpssaCovered ? 1 : 0,
      'Employee.IsGpssaCovered': sampleIsGpssaCovered ? 1 : 0,
    };

    try {
      const res = await testRun.mutateAsync({
        astJson: serializeAst(editableAst),
        inputs,
        precision: 2,
        rounding: 'HalfUp',
      });
      setTestResult(res);
      if (!res.success && res.error) setErrorMessage(res.error);
    } catch (e) {
      setErrorMessage(getErrorMessage(e));
    }
  }

  async function handleValidate() {
    setErrorMessage(null);
    setStatusMessage(null);

    const configErrors = validateUaeEmployerPensionConfig(config, effectiveFrom, effectiveTo);
    if (configErrors.length > 0) {
      setErrorMessage(configErrors.join(' '));
      return;
    }

    try {
      const res = await validateFormula.mutateAsync({
        astJson: serializeAst(editableAst),
        formulaType: config.calculationMethod === 'Fixed' ? 'Fixed' : 'Conditional',
        countryCode: countryCode || 'AE',
        formulaCode: formulaDetail.data?.code ?? 'UAE_EMPLOYER_PENSION',
        mappedComponentCode: activeRuleItem?.code ?? 'UAE-EMPLOYER-PENSION',
      });
      setValidation(res);
      if (res.isValid) {
        setStatusMessage('Employer Pension configuration and formula validated successfully.');
      } else {
        setErrorMessage(res.errors[0] ?? 'Formula validation failed.');
      }
    } catch (e) {
      setErrorMessage(getErrorMessage(e));
    }
  }

  async function handleSaveDraft() {
    setErrorMessage(null);
    setStatusMessage(null);

    const configErrors = validateUaeEmployerPensionConfig(config, effectiveFrom, effectiveTo);
    if (configErrors.length > 0) {
      setErrorMessage(configErrors.join(' '));
      return;
    }

    try {
      let ruleId = activeRuleItem?.id ?? null;
      if (ruleId && isPublished) {
        await createRuleVersion.mutateAsync({
          id: ruleId,
          payload: {
            effectiveFrom: effectiveFrom || null,
            effectiveTo: effectiveTo || null,
          },
        });
      }

      const savedRule = await saveRule.mutateAsync({
        id: ruleId,
        code: activeRuleItem?.code ?? 'UAE-EMPLOYER-PENSION',
        name: activeRuleItem?.name ?? 'UAE Employer Pension Liability',
        description:
          ruleDetail.data?.description ??
          'Configure employer pension contributions and additional employer pension liabilities for eligible employees.',
        countryCode: countryCode || 'AE',
        ruleType: 'EMPLOYER_PENSION',
        ratesJson: serializeUaeEmployerPensionConfig(config),
        employeeRate: 0,
        employerRate: config.calculationMethod === 'Percentage' ? config.employerRate : null,
        wageCeiling: config.maxContributionSalary,
        effectiveFrom: effectiveFrom || null,
        effectiveTo: effectiveTo || null,
        notes: buildEmployerPensionPlainExplanation(config),
      });

      let formulaId = formulaDetail.data?.id ?? formulaListItem?.id ?? null;
      if (formulaId && (formulaDetail.data?.status ?? formulaListItem?.status) === 'Published') {
        await createFormulaVersion.mutateAsync({
          id: formulaId,
          payload: {
            effectiveFrom: effectiveFrom || null,
            effectiveTo: effectiveTo || null,
          },
        });
      }

      const savedFormula = await saveFormula.mutateAsync({
        id: formulaId,
        code: formulaDetail.data?.code ?? 'UAE_EMPLOYER_PENSION',
        name: formulaDetail.data?.name ?? 'UAE Employer Pension Contribution',
        formulaType: config.calculationMethod === 'Fixed' ? 'Fixed' : 'Conditional',
        mappedComponentCode: savedRule.code || 'UAE-EMPLOYER-PENSION',
        countryCode: countryCode || 'AE',
        currencyCode: currencyCode || 'AED',
        returnType: 'Decimal',
        precision: 2,
        rounding: 'HalfUp',
        astJson: serializeAst(editableAst),
        effectiveFrom: effectiveFrom || null,
        effectiveTo: effectiveTo || null,
        notes:
          'Employer Pension Liability (Employer cost only — Employee Net Pay impact AED 0.00; coordinates with GPSSA).',
      });

      setDirty(false);
      onDirtyChange(false);
      setStatusMessage(
        `Saved draft: ${savedRule.code} (${savedRule.currentVersionLabel}) & formula ${savedFormula.code}.`,
      );
    } catch (e) {
      setErrorMessage(getErrorMessage(e));
    }
  }

  async function handleConfirmPublish() {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      if (dirty || !activeRuleItem?.id) {
        await handleSaveDraft();
      }
      if (activeRuleItem?.id && !isPublished) {
        await publishRule.mutateAsync(activeRuleItem.id);
      }
      const fId = formulaDetail.data?.id ?? formulaListItem?.id;
      if (fId && (formulaDetail.data?.status ?? formulaListItem?.status) !== 'Published') {
        await publishFormula.mutateAsync(fId);
      }
      setPublishDialogOpen(false);
      setStatusMessage('UAE Employer Pension Liability rule and formula published successfully.');
    } catch (e) {
      setPublishDialogOpen(false);
      setErrorMessage(getErrorMessage(e));
    }
  }

  const epBreakdown = testResult?.breakdown?.employerPensionBreakdown ?? null;
  const plainExplanation = useMemo(() => buildEmployerPensionPlainExplanation(config), [config]);
  const usedVariables = useMemo(() => collectVariables(editableAst), [editableAst]);
  const isBusy =
    saveRule.isPending ||
    publishRule.isPending ||
    saveFormula.isPending ||
    publishFormula.isPending ||
    validateFormula.isPending ||
    testRun.isPending;

  return (
    <>
      {/* CENTRAL PANEL: Employer Pension (UAE) */}
      <section
        className="space-y-3 rounded-xl border bg-card p-4 lg:col-span-6"
        data-testid="uae-employer-pension-guided-panel"
      >
        {statusMessage ? (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        ) : null}
        {errorMessage ? (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-300/60 bg-indigo-500/10 text-indigo-500 dark:text-indigo-300">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-base font-semibold">Employer Pension (UAE)</h2>
                <Badge variant="secondary" className="text-[10px]">
                  Statutory Rule
                </Badge>
                <Badge
                  variant="outline"
                  className="border-amber-400/50 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-300"
                >
                  Employer Liability
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Configure employer pension contributions and additional employer pension
                liabilities for eligible employees. Prevent duplicate pension calculations where
                another statutory scheme already applies.
              </p>
            </div>
          </div>

          <Badge
            className={cn(
              'gap-1 px-2.5 py-1 text-xs',
              isPublished
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300',
            )}
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                isPublished ? 'bg-emerald-600' : 'bg-amber-600',
              )}
            />
            {ruleStatus} {ruleVersionLabel}
          </Badge>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap gap-1 border-b pb-2">
          {[
            { id: 'configuration' as CenterTab, label: 'Configuration', icon: Settings2 },
            { id: 'formula' as CenterTab, label: 'Formula Builder', icon: Code2 },
            { id: 'eligibility' as CenterTab, label: 'Eligibility', icon: Users },
            { id: 'test' as CenterTab, label: 'Test & Preview', icon: Play },
            { id: 'history' as CenterTab, label: 'Version History', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = centerTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCenterTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: CONFIGURATION */}
        {centerTab === 'configuration' ? (
          <div className="space-y-3.5">
            <div>
              <h3 className="text-sm font-semibold">Contribution Configuration</h3>
              <p className="text-xs text-muted-foreground">
                Define employer pension contribution parameters and calculation basis.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Calculation Method *</Label>
                <Select
                  value={config.calculationMethod}
                  onValueChange={(v) => {
                    const method = v as EmployerPensionCalcMethod;
                    updateConfig({ calculationMethod: method });
                    if (method === 'Formula') setCenterTab('formula');
                  }}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EMPLOYER_PENSION_CALC_METHODS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Contribution Salary Basis *</Label>
                <Select
                  value={config.contributionSalaryBasis}
                  onValueChange={(v) =>
                    updateConfig({ contributionSalaryBasis: v as EmployerPensionSalaryBase })
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EMPLOYER_PENSION_SALARY_BASES.map((b) => (
                      <SelectItem key={b.value} value={b.value}>
                        {b.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Rate & Fixed Contribution */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Employer Contribution Rate *</Label>
                <div className="flex items-center rounded-md border bg-background">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.25"
                    aria-label="Employer Contribution Rate"
                    disabled={config.calculationMethod === 'Fixed'}
                    value={config.employerRate}
                    onChange={(e) =>
                      updateConfig({ employerRate: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="h-8 border-0 text-xs focus-visible:ring-0"
                  />
                  <span className="border-l bg-muted/40 px-2.5 py-1.5 text-xs text-muted-foreground">
                    %
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">
                  Fixed Contribution ({currencyCode || 'AED'})
                </Label>
                <Input
                  type="number"
                  min={0}
                  step="50"
                  aria-label="Fixed Employer Contribution"
                  disabled={config.calculationMethod !== 'Fixed'}
                  value={config.fixedContribution}
                  onChange={(e) =>
                    updateConfig({
                      fixedContribution: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="h-8 text-xs"
                />
              </div>
            </div>

            {/* Contribution Salary Limits */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Contribution Salary Limits</Label>
              <p className="text-[11px] text-muted-foreground">
                Set minimum and maximum contribution salary (optional). Limits apply only when
                configured.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-[11px]">Minimum Contribution Salary</Label>
                  <div className="flex items-center rounded-md border bg-background">
                    <span className="border-r bg-muted/40 px-2 py-1.5 text-[11px] text-muted-foreground">
                      {currencyCode || 'AED'}
                    </span>
                    <Input
                      type="number"
                      min={0}
                      placeholder="Optional"
                      value={config.minContributionSalary ?? ''}
                      onChange={(e) =>
                        updateConfig({ minContributionSalary: parseOptNum(e.target.value) })
                      }
                      className="h-8 border-0 text-xs focus-visible:ring-0"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Maximum Contribution Salary</Label>
                  <div className="flex items-center rounded-md border bg-background">
                    <span className="border-r bg-muted/40 px-2 py-1.5 text-[11px] text-muted-foreground">
                      {currencyCode || 'AED'}
                    </span>
                    <Input
                      type="number"
                      min={0}
                      placeholder="Optional"
                      value={config.maxContributionSalary ?? ''}
                      onChange={(e) =>
                        updateConfig({ maxContributionSalary: parseOptNum(e.target.value) })
                      }
                      className="h-8 border-0 text-xs focus-visible:ring-0"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Eligibility & Applicability (compact block per reference image) */}
            <div className="space-y-2.5 border-t pt-3">
              <div>
                <h4 className="text-xs font-semibold">Eligibility &amp; Applicability</h4>
                <p className="text-[11px] text-muted-foreground">
                  Define eligibility, GPSSA coordination and effective dates.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-[11px]">Employee Category *</Label>
                  <Select
                    value={config.employeeCategory}
                    onValueChange={(v) =>
                      updateConfig({ employeeCategory: v as EmployerPensionEmployeeCategory })
                    }
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EMPLOYER_PENSION_CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Applicable Legal Entity *</Label>
                  <Select
                    value={config.applicableLegalEntity}
                    onValueChange={(v) => updateConfig({ applicableLegalEntity: v })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AllLegalEntities">All Legal Entities</SelectItem>
                      <SelectItem value="CurrentLegalEntity">Current Legal Entity Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-md border bg-muted/15 px-2.5 py-1.5">
                  <span className="text-xs font-medium">Exclude Employees Covered under GPSSA</span>
                  <Switch
                    checked={config.excludeGpssaCovered}
                    onCheckedChange={(checked) => updateConfig({ excludeGpssaCovered: checked })}
                    aria-label="Exclude Employees Covered under GPSSA"
                  />
                </div>
                <div className="flex items-center justify-between rounded-md border bg-muted/15 px-2.5 py-1.5">
                  <span className="text-xs font-medium">Include Part-time Employees</span>
                  <Switch
                    checked={config.includePartTimeEmployees}
                    onCheckedChange={(checked) =>
                      updateConfig({ includePartTimeEmployees: checked })
                    }
                    aria-label="Include Part-time Employees"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-[11px]">Effective From *</Label>
                  <Input
                    type="date"
                    value={effectiveFrom}
                    onChange={(e) => {
                      setEffectiveFrom(e.target.value);
                      setDirty(true);
                      onDirtyChange(true);
                    }}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Effective To</Label>
                  <Input
                    type="date"
                    value={effectiveTo}
                    onChange={(e) => {
                      setEffectiveTo(e.target.value);
                      setDirty(true);
                      onDirtyChange(true);
                    }}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Status</Label>
                  <div className="flex h-8 items-center gap-1.5 rounded-md border bg-muted/20 px-2.5 text-xs">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full',
                        isPublished ? 'bg-emerald-500' : 'bg-amber-500',
                      )}
                    />
                    <span>{ruleStatus}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* TAB 2: FORMULA BUILDER (Guided Mode + Advanced AST Mode) */}
        {centerTab === 'formula' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 p-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xs font-semibold">
                    {formulaDetail.data?.code ?? 'UAE_EMPLOYER_PENSION'}
                  </span>
                  <span className="text-xs text-muted-foreground">→</span>
                  <Badge variant="outline" className="text-[11px]">
                    {activeRuleItem?.code ?? 'UAE-EMPLOYER-PENSION'}
                  </Badge>
                  <Badge className="border-indigo-200 bg-indigo-50 text-[10px] text-indigo-700 hover:bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300">
                    Employer Liability · Net Pay Impact AED 0
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Component: <strong>{config.linkedComponent}</strong> · Precision: 2 · Rounding:
                  HalfUp
                </p>
              </div>

              <div className="inline-flex rounded-lg border bg-background p-0.5">
                <button
                  type="button"
                  onClick={() => handleFormulaModeSwitch('guided')}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium',
                    formulaEditMode === 'guided'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground',
                  )}
                >
                  Guided Mode
                </button>
                <button
                  type="button"
                  onClick={() => handleFormulaModeSwitch('advanced')}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium',
                    formulaEditMode === 'advanced'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground',
                  )}
                >
                  Advanced AST Mode
                </button>
              </div>
            </div>

            {guidedWarning ? (
              <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50/80 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{guidedWarning}</span>
                </div>
                <div className="flex gap-2 pl-6">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => setGuidedWarning(null)}
                  >
                    Stay in Advanced AST Mode
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    className="h-7 text-xs"
                    onClick={() => {
                      setEditableAst(buildUaeEmployerPensionFormulaAst(config));
                      setGuidedWarning(null);
                      setFormulaEditMode('guided');
                      setDirty(true);
                      onDirtyChange(true);
                    }}
                  >
                    Reset to Guided Formula
                  </Button>
                </div>
              </div>
            ) : null}

            {formulaEditMode === 'guided' ? (
              <div className="space-y-2.5 rounded-lg border p-3 text-xs">
                <div className="flex items-start gap-2 rounded-md border border-blue-200/80 bg-blue-50/60 p-2.5 dark:border-blue-900/60 dark:bg-blue-950/30">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <p className="text-blue-900 dark:text-blue-200">{plainExplanation}</p>
                </div>
                <div className="rounded-md border bg-muted/30 p-2">
                  <p className="text-[10px] font-medium uppercase text-muted-foreground">
                    Sandboxed AST Expression Preview
                  </p>
                  <code className="mt-1 block break-all text-[11px]">
                    {previewAst(editableAst)}
                  </code>
                </div>
                <div className="flex flex-wrap gap-1">
                  {usedVariables.map((v) => (
                    <Badge key={v} variant="outline" className="font-mono text-[10px]">
                      {v}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2 rounded-lg border p-3">
                <AstNodeEditor
                  label="UAE_EMPLOYER_PENSION Root AST Node"
                  node={editableAst}
                  onChange={(nextNode) => {
                    setEditableAst(nextNode);
                    setDirty(true);
                    onDirtyChange(true);
                  }}
                  disabled={isPublished}
                />
                <p className="text-[10px] text-muted-foreground">
                  Catalog: {variables.length} variables · {functions.length} functions available
                </p>
              </div>
            )}

            {validation ? (
              <div
                className={cn(
                  'rounded-lg border p-3 text-xs',
                  validation.isValid
                    ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
                    : 'border-destructive/30 bg-destructive/10 text-destructive',
                )}
              >
                <p className="font-semibold">
                  {validation.isValid
                    ? `Formula Valid (Depth ${validation.depth}, ${validation.variables.length} variables)`
                    : 'Validation Issues Found'}
                </p>
                {!validation.isValid && validation.errors.length > 0 ? (
                  <ul className="mt-1 list-disc pl-4">
                    {validation.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* TAB 3: ELIGIBILITY */}
        {centerTab === 'eligibility' ? (
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold">
                Eligibility &amp; GPSSA Duplicate-Contribution Prevention
              </h3>
              <p className="text-xs text-muted-foreground">
                Control employee group applicability and statutory scheme coordination.
              </p>
            </div>

            <div className="space-y-2.5 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold">Exclude Employees Covered Under GPSSA</p>
                  <p className="text-[11px] text-muted-foreground">
                    Prevents duplicating employer pension contributions for employees already
                    covered by GPSSA statutory employer contributions.
                  </p>
                </div>
                <Switch
                  checked={config.excludeGpssaCovered}
                  onCheckedChange={(checked) => updateConfig({ excludeGpssaCovered: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3 border-t pt-2.5">
                <div>
                  <p className="text-xs font-semibold">Include Part-Time Employees</p>
                  <p className="text-[11px] text-muted-foreground">
                    Include eligible part-time employees in employer pension liability.
                  </p>
                </div>
                <Switch
                  checked={config.includePartTimeEmployees}
                  onCheckedChange={(checked) =>
                    updateConfig({ includePartTimeEmployees: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3 border-t pt-2.5">
                <div>
                  <p className="text-xs font-semibold">Include Contract Employees</p>
                  <p className="text-[11px] text-muted-foreground">
                    Include fixed-term / contract employees when explicitly eligible.
                  </p>
                </div>
                <Switch
                  checked={config.includeContractEmployees}
                  onCheckedChange={(checked) =>
                    updateConfig({ includeContractEmployees: checked })
                  }
                />
              </div>
            </div>

            <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Statutory Coordination Guardrail</p>
              <p className="mt-1">
                GPSSA exclusion is evaluated by the backend payroll coordinator using each
                employee&apos;s verified statutory assignment (`Employee.IsGpssaCovered`) rather
                than assuming applicability from a UI flag alone. Employer Pension is always
                classified as an Employer Liability and never reduces employee Net Pay.
              </p>
            </div>
          </div>
        ) : null}

        {/* TAB 4: TEST & PREVIEW */}
        {centerTab === 'test' ? (
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold">
                Employer Pension Test &amp; Preview (Backend Engine)
              </h3>
              <p className="text-xs text-muted-foreground">
                Sample values for testing only — executed through the backend AST Test Run API.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="space-y-1">
                <Label className="text-xs">Contribution Salary ({currencyCode || 'AED'})</Label>
                <Input
                  type="number"
                  min={0}
                  value={sampleSalary}
                  onChange={(e) => setSampleSalary(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Employer Rate (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.25"
                  value={sampleRate}
                  onChange={(e) => setSampleRate(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Covered under GPSSA?</Label>
                <div className="flex h-8 items-center gap-2 rounded-md border px-2.5">
                  <Switch
                    checked={sampleIsGpssaCovered}
                    onCheckedChange={setSampleIsGpssaCovered}
                  />
                  <span className="text-xs">{sampleIsGpssaCovered ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={handleRunTestPreview}
              disabled={testRun.isPending}
              className="gap-1.5"
            >
              <Calculator className="h-3.5 w-3.5" />
              {testRun.isPending ? 'Calculating…' : 'Run Backend Test'}
            </Button>

            {epBreakdown ? (
              <div className="rounded-lg border bg-muted/15 p-3 text-xs">
                <p className="font-semibold">
                  Employer Pension Contribution:{' '}
                  {formatAed(epBreakdown.employerContribution, currencyCode || 'AED')} · Employee
                  Net Pay Impact: {formatAed(epBreakdown.employeeNetPayImpact, currencyCode || 'AED')}
                </p>
                <p className="mt-1 text-muted-foreground">{epBreakdown.notes}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* TAB 5: VERSION HISTORY */}
        {centerTab === 'history' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Version History</h3>
                <p className="text-xs text-muted-foreground">
                  Published configurations are immutable. Create a new draft version for updates.
                </p>
              </div>
              {isPublished && activeRuleItem?.id ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={async () => {
                    try {
                      await createRuleVersion.mutateAsync({
                        id: activeRuleItem.id,
                        payload: { effectiveFrom: effectiveFrom || null },
                      });
                      setStatusMessage('Created new Employer Pension draft version.');
                    } catch (e) {
                      setErrorMessage(getErrorMessage(e));
                    }
                  }}
                >
                  Create New Version
                </Button>
              ) : null}
            </div>

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-muted/40 text-[11px] text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Version</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Effective From</th>
                    <th className="px-3 py-2">Effective To</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(ruleDetail.data?.versions ?? []).map((v, idx, arr) => (
                    <tr key={v.id} className="hover:bg-muted/20">
                      <td className="px-3 py-2 font-medium">{v.versionLabel}</td>
                      <td className="px-3 py-2">
                        <Badge variant="outline" className="text-[10px]">
                          {v.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-2">{v.effectiveFrom?.slice(0, 10) ?? '—'}</td>
                      <td className="px-3 py-2">{v.effectiveTo?.slice(0, 10) ?? '—'}</td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-[11px]"
                            onClick={() =>
                              setViewingVersionId(viewingVersionId === v.id ? null : v.id)
                            }
                          >
                            View
                          </Button>
                          {idx < arr.length - 1 ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-6 px-2 text-[11px]"
                              onClick={() => {
                                const nextVer = arr[idx + 1];
                                if (nextVer) setCompareVersionIds([v.id, nextVer.id]);
                              }}
                            >
                              Compare
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {viewingVersionId ? (
              <pre className="max-h-40 overflow-auto rounded-lg border bg-muted/20 p-2.5 text-[11px] text-muted-foreground">
                {ruleDetail.data?.versions.find((v) => v.id === viewingVersionId)?.ratesJson ??
                  'No payload.'}
              </pre>
            ) : null}

            {compareVersionIds ? (
              <div className="grid grid-cols-1 gap-2 rounded-lg border bg-muted/20 p-2.5 text-xs sm:grid-cols-2">
                {compareVersionIds.map((vid) => {
                  const v = ruleDetail.data?.versions.find((row) => row.id === vid);
                  const parsed = parseUaeEmployerPensionConfig(v?.ratesJson);
                  return (
                    <div key={vid} className="rounded-md border bg-background p-2">
                      <p className="font-semibold">
                        {v?.versionLabel} ({v?.status})
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {parsed.calculationMethod} · Rate {parsed.employerRate}% · Exclude GPSSA:{' '}
                        {parsed.excludeGpssaCovered ? 'Yes' : 'No'}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* RIGHT PANEL: EMPLOYER PENSION TEST & PREVIEW */}
      <aside
        className="space-y-3 rounded-xl border bg-card p-3.5 lg:col-span-3"
        data-testid="uae-employer-pension-test-panel"
      >
        <div className="flex items-start gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-primary/10 text-primary">
            <Calculator className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Test &amp; Preview</h3>
            <p className="text-[11px] text-muted-foreground">
              Try the Employer Pension formula with sample values.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[11px]">Contribution Salary *</Label>
              <Input
                type="number"
                min={0}
                aria-label="Employer Pension Sample Salary"
                value={sampleSalary}
                onChange={(e) => setSampleSalary(e.target.value)}
                className="h-8 text-xs font-medium"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Employer Rate (%) *</Label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.25"
                aria-label="Employer Pension Sample Rate"
                value={sampleRate}
                onChange={(e) => setSampleRate(e.target.value)}
                className="h-8 text-xs font-medium"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border bg-muted/15 px-2.5 py-1.5 text-[11px]">
            <span className="text-muted-foreground">Sample: Covered under GPSSA</span>
            <Switch
              checked={sampleIsGpssaCovered}
              onCheckedChange={setSampleIsGpssaCovered}
              aria-label="Sample Covered Under GPSSA"
            />
          </div>

          <Button
            type="button"
            size="sm"
            className="h-8 w-full gap-1.5"
            onClick={handleRunTestPreview}
            disabled={testRun.isPending}
          >
            <Calculator className="h-3.5 w-3.5" />
            {testRun.isPending ? 'Calculating…' : 'Calculate'}
          </Button>
        </div>

        {/* Calculation Result Card */}
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>Calculation Result</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">
              Employer Pension Contribution
            </span>
            <span className="text-base font-bold text-emerald-700 dark:text-emerald-300">
              {testResult?.success
                ? formatAed(
                    epBreakdown?.employerContribution ?? testResult.result,
                    currencyCode || 'AED',
                  )
                : `${currencyCode || 'AED'} —`}
            </span>
          </div>
          {epBreakdown ? (
            <p className="mt-1 text-[10px] text-muted-foreground">
              {epBreakdown.excludedByGpssa
                ? 'Skipped (Employee covered under GPSSA)'
                : `Sample test: ${formatAed(epBreakdown.usedContributionSalary, currencyCode)} × ${epBreakdown.employerRate}%`}
            </p>
          ) : (
            <p className="mt-1 text-[10px] text-muted-foreground">
              Sample test values only — click Calculate to evaluate via backend AST engine.
            </p>
          )}
        </div>

        {/* 3-Step Calculation Breakdown */}
        <div className="rounded-lg border bg-background">
          <button
            type="button"
            onClick={() => setBreakdownOpen((o) => !o)}
            className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold"
          >
            <span>Calculation Breakdown</span>
            {breakdownOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            )}
          </button>

          {breakdownOpen ? (
            <div className="space-y-2.5 border-t px-3 py-2.5 text-xs">
              {epBreakdown ? (
                <>
                  <div className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      1
                    </span>
                    <div>
                      <p className="font-medium">Contribution Salary</p>
                      <p className="text-[10px] text-muted-foreground">
                        Input: {formatAed(epBreakdown.inputSalary, currencyCode)} · Used:{' '}
                        {formatAed(epBreakdown.usedContributionSalary, currencyCode)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Limits:{' '}
                        {epBreakdown.minContributionSalary
                          ? formatAed(epBreakdown.minContributionSalary, currencyCode)
                          : 'No min'}{' '}
                        –{' '}
                        {epBreakdown.maxContributionSalary
                          ? formatAed(epBreakdown.maxContributionSalary, currencyCode)
                          : 'No max'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      2
                    </span>
                    <div>
                      <p className="font-medium">Employer Contribution</p>
                      <p className="text-[10px] text-muted-foreground">
                        {epBreakdown.excludedByGpssa
                          ? 'Excluded due to active GPSSA coverage (AED 0.00)'
                          : `${formatAed(epBreakdown.usedContributionSalary, currencyCode)} × ${epBreakdown.employerRate}% = `}
                        {!epBreakdown.excludedByGpssa ? (
                          <strong className="text-foreground">
                            {formatAed(epBreakdown.employerContribution, currencyCode)}
                          </strong>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      3
                    </span>
                    <div>
                      <p className="font-medium">Result</p>
                      <p className="text-[10px] text-muted-foreground">
                        Employer Liability:{' '}
                        <strong className="text-foreground">
                          {formatAed(epBreakdown.employerContribution, currencyCode)}
                        </strong>
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Employee Net Pay Impact:{' '}
                        {formatAed(epBreakdown.employeeNetPayImpact, currencyCode)} (not deducted)
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Run Calculate to view Contribution Salary clamping, Employer Contribution, and
                  Employer Liability impact from the backend evaluator.
                </p>
              )}
            </div>
          ) : null}
        </div>
      </aside>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3.5 py-2.5 lg:col-span-12">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={() =>
            onSwitchToLegacy({ ruleCode: activeRuleItem?.code ?? 'UAE-EMPLOYER-PENSION' })
          }
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Formula List
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handleSaveDraft}
            disabled={isBusy}
          >
            <Save className="h-3.5 w-3.5" />
            Save as Draft
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handleValidate}
            disabled={isBusy}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Validate
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handleRunTestPreview}
            disabled={isBusy}
          >
            <Play className="h-3.5 w-3.5" />
            Test Run
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={() => setPublishDialogOpen(true)}
            disabled={isBusy || (validation !== null && !validation.isValid)}
          >
            <Send className="h-3.5 w-3.5" />
            Publish
          </Button>
        </div>
      </div>

      {/* Publish Confirmation Dialog */}
      <AlertDialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-primary" />
              Confirm Publish — UAE Employer Pension Liability
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-xs">
                <p>
                  Review the Employer Pension configuration before publishing. Published versions
                  are immutable.
                </p>
                <div className="space-y-1 rounded-md border bg-muted/30 p-2.5 text-foreground">
                  <div>
                    <strong>Rule:</strong> {activeRuleItem?.code ?? 'UAE-EMPLOYER-PENSION'} (
                    {ruleVersionLabel})
                  </div>
                  <div>
                    <strong>Formula:</strong> {formulaDetail.data?.code ?? 'UAE_EMPLOYER_PENSION'}
                  </div>
                  <div>
                    <strong>Rate / Basis:</strong> {config.calculationMethod} (
                    {config.calculationMethod === 'Fixed'
                      ? formatAed(config.fixedContribution, currencyCode)
                      : `${config.employerRate}% of ${config.contributionSalaryBasis}`}
                    )
                  </div>
                  <div>
                    <strong>Classification:</strong> Employer Liability (Employee Net Pay Impact:
                    AED 0.00)
                  </div>
                  <div>
                    <strong>Duplicate GPSSA Protection:</strong>{' '}
                    {config.excludeGpssaCovered
                      ? 'Enabled (excludes GPSSA-covered employees)'
                      : 'Disabled'}
                  </div>
                  <div>
                    <strong>Effective Dates:</strong> {effectiveFrom || '—'}
                    {effectiveTo ? ` to ${effectiveTo}` : ' (open-ended)'}
                  </div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmPublish}>
              Confirm &amp; Publish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
