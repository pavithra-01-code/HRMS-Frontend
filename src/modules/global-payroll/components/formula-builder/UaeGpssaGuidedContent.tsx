import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Eye,
  FileCheck2,
  History,
  Info,
  Pencil,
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
  GlobalPayrollFormulaListItem,
  GlobalPayrollFormulaValidation,
  GlobalPayrollStatutoryRuleListItem,
} from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  useCreateStatutoryRuleVersion,
  useGlobalPayrollFormula,
  useGlobalPayrollStatutoryRule,
  usePublishStatutoryRule,
  useSaveGlobalPayrollFormula,
  useSaveGlobalPayrollStatutoryRule,
  useTestRunFormula,
  useValidateFormula,
} from '../../hooks/useGlobalPayroll';
import { parseAst, previewAst, serializeAst } from '../../utils/formulaAst';
import {
  createDefaultUaeGpssaConfig,
  parseUaeGpssaRatesJson,
  serializeUaeGpssaRatesJson,
  type UaeGpssaConfig,
  type UaeGpssaSchemeConfig,
  type UaeGpssaSchemeKey,
} from '../../utils/uaeGpssaConfig';
import { AstNodeEditor } from './AstNodeEditor';

export interface UaeGpssaGuidedContentProps {
  countryCode: string;
  currencyCode: string;
  activeRuleItem: GlobalPayrollStatutoryRuleListItem | null;
  formulas: GlobalPayrollFormulaListItem[];
  onDirtyChange: (dirty: boolean) => void;
  onWorkflowStepChange: (step: number) => void;
  onSwitchToLegacy: (opts?: { ruleCode?: string }) => void;
}

type CenterTab = 'configuration' | 'formula' | 'eligibility' | 'test' | 'history';
type GpssaFormulaSlot = 'employee' | 'employer' | 'government';

function formatAed(amount: number | null | undefined, currency = 'AED'): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return `${currency} 0.00`;
  return `${currency} ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function buildDefaultGpssaEmployeeAst(): FormulaAstNode {
  const contribSalary: FormulaAstNode = {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '>',
      left: { kind: 'variable', name: 'Config.GPSSA.WageCeiling' },
      right: { kind: 'literal', number: 0 },
    },
    then: {
      kind: 'function',
      name: 'Min',
      arguments: [
        {
          kind: 'function',
          name: 'Max',
          arguments: [
            { kind: 'variable', name: 'Salary.ContributionAccountSalary' },
            { kind: 'variable', name: 'Config.GPSSA.WageFloor' },
          ],
        },
        { kind: 'variable', name: 'Config.GPSSA.WageCeiling' },
      ],
    },
    else: {
      kind: 'function',
      name: 'Max',
      arguments: [
        { kind: 'variable', name: 'Salary.ContributionAccountSalary' },
        { kind: 'variable', name: 'Config.GPSSA.WageFloor' },
      ],
    },
  };
  return {
    kind: 'binary',
    operator: '/',
    left: {
      kind: 'binary',
      operator: '*',
      left: contribSalary,
      right: { kind: 'variable', name: 'Config.GPSSA.EmployeeRate' },
    },
    right: { kind: 'literal', number: 100 },
  };
}

function formatGpssaValidationMessage(raw: string): { title: string; detail: string } {
  const lower = raw.toLowerCase();
  if (lower.includes('scheme')) {
    return { title: 'Select a valid GPSSA scheme for this configuration.', detail: raw };
  }
  if (lower.includes('unknown variable') || lower.includes('not allowed')) {
    return { title: 'The formula uses a variable that is not supported.', detail: raw };
  }
  if (lower.includes('missing') || lower.includes('required')) {
    return { title: 'Required GPSSA configuration is missing.', detail: raw };
  }
  return {
    title: 'The selected formula is not supported by the current UAE formula catalog.',
    detail: raw,
  };
}

export function UaeGpssaGuidedContent({
  countryCode,
  currencyCode,
  activeRuleItem,
  formulas,
  onDirtyChange,
  onWorkflowStepChange,
  onSwitchToLegacy,
}: UaeGpssaGuidedContentProps) {
  const [centerTab, setCenterTab] = useState<CenterTab>('configuration');
  const [formulaEditMode, setFormulaEditMode] = useState<'guided' | 'advanced'>('guided');
  const [selectedSlot, setSelectedSlot] = useState<GpssaFormulaSlot>('employee');
  const [breakdownOpen, setBreakdownOpen] = useState(true);

  const [gpssaConfig, setGpssaConfig] = useState<UaeGpssaConfig>(() =>
    createDefaultUaeGpssaConfig(),
  );
  const [dirty, setDirty] = useState(false);

  // GPSSA-specific Test & Preview inputs (ZERO EOSB fields!)
  const [sampleSalary, setSampleSalary] = useState('40000');
  const [testSchemeKey, setTestSchemeKey] = useState<UaeGpssaSchemeKey>('NEW_LAW_57_2023');
  const [testGovEligible, setTestGovEligible] = useState(true);
  const [testResult, setTestResult] = useState<FormulaTestRunResult | null>(null);

  const [validation, setValidation] = useState<GlobalPayrollFormulaValidation | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [viewingVersionId, setViewingVersionId] = useState<string | null>(null);
  const [compareVersionIds, setCompareVersionIds] = useState<[string, string] | null>(null);

  const ruleDetail = useGlobalPayrollStatutoryRule(activeRuleItem?.id ?? null);
  const saveRule = useSaveGlobalPayrollStatutoryRule();
  const publishRule = usePublishStatutoryRule();
  const createRuleVersion = useCreateStatutoryRuleVersion();
  const saveFormula = useSaveGlobalPayrollFormula();
  const validateFormula = useValidateFormula();
  const testRun = useTestRunFormula();

  // Hydrate GPSSA configuration from backend statutory rule detail
  useEffect(() => {
    const ver = ruleDetail.data?.currentVersion;
    if (!ver) return;
    const parsed = parseUaeGpssaRatesJson(ver.ratesJson);
    setGpssaConfig(parsed);
    setTestSchemeKey(parsed.activeScheme);
    setDirty(false);
    onDirtyChange(false);
  }, [ruleDetail.data?.id, ruleDetail.data?.currentVersion?.id, onDirtyChange]);

  const activeScheme: UaeGpssaSchemeConfig = gpssaConfig.schemes[gpssaConfig.activeScheme];

  // Resolve the 3 GPSSA formula mappings for the active scheme from live catalog
  const gpssaMappings = useMemo(() => {
    const isOld = gpssaConfig.activeScheme === 'OLD_LAW_7_1999';
    const empCode = isOld ? 'UAE_GPSSA_OLD_EMPLOYEE' : 'UAE_GPSSA_NEW_EMPLOYEE';
    const emprCode = isOld ? 'UAE_GPSSA_OLD_EMPLOYER' : 'UAE_GPSSA_NEW_EMPLOYER';
    const govCode = 'UAE_GPSSA_GOVERNMENT_SUPPORT';

    const findByCode = (code: string) =>
      formulas.find((f) => f.code.toUpperCase() === code.toUpperCase()) ?? null;

    return [
      {
        slot: 'employee' as GpssaFormulaSlot,
        code: empCode,
        purpose: 'Employee Contribution',
        live: findByCode(empCode),
        fallbackPreview: `Min(Max(Salary.ContributionAccountSalary, ${activeScheme.minContributionSalary ?? 0}), ${activeScheme.maxContributionSalary ?? 0}) × ${(activeScheme.employeeRate ?? 0) / 100}`,
      },
      {
        slot: 'employer' as GpssaFormulaSlot,
        code: emprCode,
        purpose: 'Employer Contribution',
        live: findByCode(emprCode),
        fallbackPreview: `Min(Max(Salary.ContributionAccountSalary, ${activeScheme.minContributionSalary ?? 0}), ${activeScheme.maxContributionSalary ?? 0}) × ${(activeScheme.employerRate ?? 0) / 100}`,
      },
      {
        slot: 'government' as GpssaFormulaSlot,
        code: govCode,
        purpose: 'Government Support',
        live: findByCode(govCode),
        fallbackPreview: `IF (Eligible && Salary < ${activeScheme.governmentSupportMaxSalary ?? 'Uncapped'}) THEN ContributionSalary × ${(activeScheme.governmentSupportRate ?? 0) / 100} ELSE 0`,
      },
    ];
  }, [activeScheme, formulas, gpssaConfig.activeScheme]);

  const selectedMapping =
    gpssaMappings.find((m) => m.slot === selectedSlot) ?? gpssaMappings[0];
  const selectedFormulaDetail = useGlobalPayrollFormula(selectedMapping?.live?.id ?? null);
  const [editableAst, setEditableAst] = useState<FormulaAstNode>(() =>
    buildDefaultGpssaEmployeeAst(),
  );

  useEffect(() => {
    const json = selectedFormulaDetail.data?.currentVersion?.astJson;
    if (json) {
      const parsed = parseAst(json);
      if (parsed) {
        setEditableAst(parsed);
        return;
      }
    }
    setEditableAst(buildDefaultGpssaEmployeeAst());
  }, [selectedFormulaDetail.data?.id, selectedFormulaDetail.data?.currentVersion?.id]);

  const ruleStatus = ruleDetail.data?.status ?? activeRuleItem?.status ?? 'Draft';
  const ruleVersionLabel =
    ruleDetail.data?.currentVersionLabel ?? activeRuleItem?.currentVersionLabel ?? 'v1.0';
  const isPublished = ruleStatus === 'Published';

  useEffect(() => {
    if (isPublished) onWorkflowStepChange(4);
    else if (testResult?.success || centerTab === 'test') onWorkflowStepChange(3);
    else onWorkflowStepChange(2);
  }, [centerTab, isPublished, onWorkflowStepChange, testResult?.success]);

  function updateSchemeField(patch: Partial<UaeGpssaSchemeConfig>) {
    const key = gpssaConfig.activeScheme;
    setGpssaConfig((prev) => ({
      ...prev,
      schemes: {
        ...prev.schemes,
        [key]: { ...prev.schemes[key], ...patch },
      },
    }));
    setDirty(true);
    onDirtyChange(true);
    setStatusMessage(null);
  }

  function selectActiveScheme(key: UaeGpssaSchemeKey) {
    setGpssaConfig((prev) => ({ ...prev, activeScheme: key }));
    setTestSchemeKey(key);
    setDirty(true);
    onDirtyChange(true);
  }

  function parseOptNum(raw: string): number | null {
    const t = raw.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }

  async function handleRunTestPreview() {
    setErrorMessage(null);
    setStatusMessage(null);
    const salaryNum = Number(sampleSalary);
    if (!Number.isFinite(salaryNum) || salaryNum < 0) {
      setErrorMessage('Contribution Salary must be a valid non-negative amount.');
      return;
    }

    const schemeObj = gpssaConfig.schemes[testSchemeKey];
    const inputs: Record<string, number> = {
      'Salary.ContributionAccountSalary': salaryNum,
      'Salary.Basic': salaryNum,
      'Config.GPSSA.SchemeCode': testSchemeKey === 'OLD_LAW_7_1999' ? 1 : 2,
      'Config.GPSSA.EmployeeRate': schemeObj.employeeRate ?? 0,
      'Config.GPSSA.EmployerRate': schemeObj.employerRate ?? 0,
      'Config.GPSSA.WageFloor': schemeObj.minContributionSalary ?? 0,
      'Config.GPSSA.WageCeiling': schemeObj.maxContributionSalary ?? 0,
      'Config.GPSSA.GovernmentSupportRate': schemeObj.governmentSupportRate ?? 0,
      'Config.GPSSA.GovernmentSupportMaxSalary': schemeObj.governmentSupportMaxSalary ?? 0,
      'Config.GPSSA.GovernmentSupportEligible':
        testGovEligible && schemeObj.governmentSupportEnabled ? 1 : 0,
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
    try {
      const res = await validateFormula.mutateAsync({
        astJson: serializeAst(editableAst),
        formulaType: 'Conditional',
        countryCode: countryCode || 'AE',
        formulaCode: selectedMapping?.code ?? 'UAE_GPSSA_NEW_EMPLOYEE',
        mappedComponentCode: activeRuleItem?.code ?? 'UAE-GPSSA',
      });
      setValidation(res);
      if (res.isValid) {
        setStatusMessage('GPSSA formula validation passed.');
      } else {
        setErrorMessage(
          res.errors[0]
            ? formatGpssaValidationMessage(res.errors[0]).title
            : 'Required GPSSA configuration is missing.',
        );
      }
    } catch (e) {
      setErrorMessage(getErrorMessage(e));
    }
  }

  async function handleSaveDraft() {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!activeScheme.effectiveFrom) {
      setErrorMessage('Required GPSSA configuration is missing: Effective From date.');
      return;
    }

    try {
      let ruleId = activeRuleItem?.id ?? null;
      if (ruleId && isPublished) {
        await createRuleVersion.mutateAsync({
          id: ruleId,
          payload: {
            effectiveFrom: activeScheme.effectiveFrom || null,
            effectiveTo: activeScheme.effectiveTo || null,
          },
        });
      }

      const ratesJson = serializeUaeGpssaRatesJson(gpssaConfig);
      const saved = await saveRule.mutateAsync({
        id: ruleId,
        code: activeRuleItem?.code ?? 'UAE-GPSSA',
        name:
          activeRuleItem?.name ?? 'UAE GPSSA Pension (Old Law 7/1999 & New Law 57/2023)',
        description:
          ruleDetail.data?.description ??
          'UAE General Pension & Social Security Authority (GPSSA) contribution configuration.',
        countryCode: countryCode || 'AE',
        ruleType: 'GPSSA',
        ratesJson,
        employeeRate: activeScheme.employeeRate,
        employerRate: activeScheme.employerRate,
        wageCeiling: activeScheme.maxContributionSalary,
        effectiveFrom: activeScheme.effectiveFrom || null,
        effectiveTo: activeScheme.effectiveTo || null,
        notes: `${activeScheme.schemeName} — Employee ${activeScheme.employeeRate ?? 0}%, Employer ${activeScheme.employerRate ?? 0}%, Govt Support ${activeScheme.governmentSupportRate ?? 0}%.`,
      });

      if (formulaEditMode === 'advanced' && selectedMapping?.live?.id) {
        await saveFormula.mutateAsync({
          id: selectedMapping.live.id,
          code: selectedMapping.code,
          name: selectedMapping.live.name,
          formulaType: 'Conditional',
          mappedComponentCode: saved.code || 'UAE-GPSSA',
          countryCode: countryCode || 'AE',
          currencyCode: currencyCode || 'AED',
          returnType: 'Decimal',
          precision: 2,
          rounding: 'HalfUp',
          astJson: serializeAst(editableAst),
          effectiveFrom: activeScheme.effectiveFrom || null,
          effectiveTo: activeScheme.effectiveTo || null,
        });
      }

      setDirty(false);
      onDirtyChange(false);
      setStatusMessage(`Saved GPSSA draft: ${saved.code} (${saved.currentVersionLabel}).`);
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
      setPublishDialogOpen(false);
      setStatusMessage('UAE GPSSA statutory rule published successfully.');
    } catch (e) {
      setPublishDialogOpen(false);
      setErrorMessage(getErrorMessage(e));
    }
  }

  const gpssaBreakdown = testResult?.breakdown?.gpssaBreakdown ?? null;
  const isBusy =
    saveRule.isPending ||
    publishRule.isPending ||
    validateFormula.isPending ||
    testRun.isPending ||
    saveFormula.isPending;

  return (
    <>
      {/* CENTRAL PANEL: GPSSA – Pension (UAE) */}
      <section
        className="space-y-3 rounded-xl border bg-card p-4 lg:col-span-6"
        data-testid="uae-gpssa-guided-panel"
      >
        {/* Status / Error Banners */}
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

        {/* Central Header */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-base font-semibold">GPSSA – Pension (UAE)</h2>
                <Badge variant="secondary" className="text-[10px]">
                  Statutory Rule
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                UAE General Pension &amp; Social Security Authority (GPSSA) contribution
                configuration.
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

        {/* Sub-Navigation Tabs */}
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

        {/* TAB 1: SCHEME CONFIGURATION + FORMULA MAPPINGS */}
        {centerTab === 'configuration' ? (
          <div className="space-y-3.5">
            <div>
              <h3 className="text-sm font-semibold">Scheme Configuration</h3>
              <p className="text-xs text-muted-foreground">
                Configure contribution rates, salary limits and government support.
              </p>
            </div>

            {/* Scheme Selector Cards */}
            <div className="space-y-1.5">
              <Label className="text-xs">Scheme *</Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(
                  [
                    {
                      key: 'OLD_LAW_7_1999' as UaeGpssaSchemeKey,
                      title: 'Old Scheme',
                      sub: 'Law No. 7 of 1999',
                    },
                    {
                      key: 'NEW_LAW_57_2023' as UaeGpssaSchemeKey,
                      title: 'New Scheme',
                      sub: 'Decree-Law No. 57 of 2023',
                    },
                  ] as const
                ).map((opt) => {
                  const selected = gpssaConfig.activeScheme === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => selectActiveScheme(opt.key)}
                      className={cn(
                        'flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-all',
                        selected
                          ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                          : 'border-border bg-muted/15 hover:border-primary/40',
                      )}
                    >
                      <div>
                        <p className="text-xs font-semibold">{opt.title}</p>
                        <p className="text-[11px] text-muted-foreground">({opt.sub})</p>
                      </div>
                      {selected ? <CheckCircle2 className="h-4 w-4 text-primary" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Contribution Rates */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Contribution Rates</Label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-[11px]">Employee Contribution Rate *</Label>
                  <div className="flex items-center rounded-md border bg-background">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      value={activeScheme.employeeRate ?? ''}
                      onChange={(e) =>
                        updateSchemeField({ employeeRate: parseOptNum(e.target.value) })
                      }
                      className="h-8 border-0 text-xs focus-visible:ring-0"
                    />
                    <span className="border-l bg-muted/40 px-2 py-1.5 text-[11px] text-muted-foreground">
                      %
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Employer Contribution Rate *</Label>
                  <div className="flex items-center rounded-md border bg-background">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      value={activeScheme.employerRate ?? ''}
                      onChange={(e) =>
                        updateSchemeField({ employerRate: parseOptNum(e.target.value) })
                      }
                      className="h-8 border-0 text-xs focus-visible:ring-0"
                    />
                    <span className="border-l bg-muted/40 px-2 py-1.5 text-[11px] text-muted-foreground">
                      %
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Government Support Rate *</Label>
                  <div className="flex items-center rounded-md border bg-background">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      value={activeScheme.governmentSupportRate ?? ''}
                      onChange={(e) =>
                        updateSchemeField({
                          governmentSupportRate: parseOptNum(e.target.value),
                        })
                      }
                      className="h-8 border-0 text-xs focus-visible:ring-0"
                    />
                    <span className="border-l bg-muted/40 px-2 py-1.5 text-[11px] text-muted-foreground">
                      %
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Contribution Salary Limits */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Contribution Salary Limits</Label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
                      value={activeScheme.minContributionSalary ?? ''}
                      onChange={(e) =>
                        updateSchemeField({
                          minContributionSalary: parseOptNum(e.target.value),
                        })
                      }
                      className="h-8 border-0 text-xs focus-visible:ring-0"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Maximum Contribution Salary *</Label>
                  <div className="flex items-center rounded-md border bg-background">
                    <span className="border-r bg-muted/40 px-2 py-1.5 text-[11px] text-muted-foreground">
                      {currencyCode || 'AED'}
                    </span>
                    <Input
                      type="number"
                      min={0}
                      placeholder="Optional"
                      value={activeScheme.maxContributionSalary ?? ''}
                      onChange={(e) =>
                        updateSchemeField({
                          maxContributionSalary: parseOptNum(e.target.value),
                        })
                      }
                      className="h-8 border-0 text-xs focus-visible:ring-0"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Effective Dates + Status */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="space-y-1">
                <Label className="text-[11px]">Effective From *</Label>
                <Input
                  type="date"
                  value={activeScheme.effectiveFrom}
                  onChange={(e) => updateSchemeField({ effectiveFrom: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Effective To</Label>
                <Input
                  type="date"
                  value={activeScheme.effectiveTo}
                  onChange={(e) => updateSchemeField({ effectiveTo: e.target.value })}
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

            {/* Dynamic Scheme Summary */}
            <div className="rounded-lg border border-blue-200/80 bg-blue-50/60 p-3 dark:border-blue-900/60 dark:bg-blue-950/30">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <div className="text-xs">
                  <p className="font-semibold text-blue-900 dark:text-blue-200">
                    Scheme Summary –{' '}
                    {gpssaConfig.activeScheme === 'OLD_LAW_7_1999' ? 'Old Scheme' : 'New Scheme'}
                  </p>
                  <p className="mt-0.5 text-blue-800/90 dark:text-blue-300/90">
                    Employee: {activeScheme.employeeRate ?? 0}% | Employer:{' '}
                    {activeScheme.employerRate ?? 0}% | Govt. Support:{' '}
                    {activeScheme.governmentSupportEnabled
                      ? `${activeScheme.governmentSupportRate ?? 0}%`
                      : 'Disabled'}{' '}
                    | Salary Limits:{' '}
                    {activeScheme.minContributionSalary
                      ? `${currencyCode || 'AED'} ${activeScheme.minContributionSalary.toLocaleString('en-US')}`
                      : 'No floor'}{' '}
                    –{' '}
                    {activeScheme.maxContributionSalary
                      ? `${currencyCode || 'AED'} ${activeScheme.maxContributionSalary.toLocaleString('en-US')}`
                      : 'Uncapped'}
                  </p>
                </div>
              </div>
            </div>

            {/* Formula Mappings Table */}
            <div className="space-y-2 rounded-lg border p-3">
              <div>
                <h4 className="text-xs font-semibold">Formula Mappings</h4>
                <p className="text-[11px] text-muted-foreground">
                  Linked GPSSA formulas for employee, employer and government contributions.
                </p>
              </div>
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-left text-[11px]">
                  <thead className="border-b bg-muted/40 text-muted-foreground">
                    <tr>
                      <th className="px-2.5 py-1.5">Formula Code</th>
                      <th className="px-2.5 py-1.5">Purpose</th>
                      <th className="px-2.5 py-1.5">Status</th>
                      <th className="px-2.5 py-1.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {gpssaMappings.map((m) => (
                      <tr key={m.code} className="hover:bg-muted/20">
                        <td className="px-2.5 py-1.5 font-mono font-medium">{m.code}</td>
                        <td className="px-2.5 py-1.5">{m.purpose}</td>
                        <td className="px-2.5 py-1.5">
                          <Badge variant="outline" className="text-[10px]">
                            {m.live?.status ?? 'Catalog Default'}
                          </Badge>
                        </td>
                        <td className="px-2.5 py-1.5 text-right">
                          <div className="inline-flex gap-1">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6"
                              title="Edit Formula"
                              onClick={() => {
                                setSelectedSlot(m.slot);
                                setCenterTab('formula');
                              }}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6"
                              title="Preview Formula"
                              onClick={() => {
                                setSelectedSlot(m.slot);
                                setCenterTab('formula');
                              }}
                            >
                              <Eye className="h-3 w-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}

        {/* TAB 2: GPSSA FORMULA BUILDER */}
        {centerTab === 'formula' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {gpssaMappings.map((m) => (
                  <Button
                    key={m.slot}
                    type="button"
                    size="sm"
                    variant={selectedSlot === m.slot ? 'default' : 'outline'}
                    className="h-7 text-xs"
                    onClick={() => setSelectedSlot(m.slot)}
                  >
                    {m.purpose}
                  </Button>
                ))}
              </div>

              <div className="inline-flex rounded-lg border bg-background p-0.5">
                <button
                  type="button"
                  onClick={() => setFormulaEditMode('guided')}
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
                  onClick={() => setFormulaEditMode('advanced')}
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

            {formulaEditMode === 'guided' ? (
              <div className="space-y-2.5 rounded-lg border p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold">{selectedMapping?.code}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {selectedSlot === 'employee'
                      ? 'Employee Statutory Deduction'
                      : 'Employer / Govt Liability · Never Reduces Net Pay'}
                  </Badge>
                </div>
                <p className="text-muted-foreground">
                  {selectedSlot === 'employee'
                    ? `Computes employee GPSSA deduction using Salary.ContributionAccountSalary clamped between configured floor and ceiling multiplied by Config.GPSSA.EmployeeRate (${activeScheme.employeeRate ?? 0}%).`
                    : selectedSlot === 'employer'
                      ? `Computes employer GPSSA liability using clamped contribution salary multiplied by Config.GPSSA.EmployerRate (${activeScheme.employerRate ?? 0}%). Tracked as employer cost only.`
                      : `Computes qualifying private-sector government support (${activeScheme.governmentSupportRate ?? 0}%) when contribution salary is below the configured threshold (${activeScheme.governmentSupportMaxSalary ? formatAed(activeScheme.governmentSupportMaxSalary, currencyCode) : 'Uncapped'}).`}
                </p>
                <div className="rounded-md border bg-muted/30 p-2">
                  <p className="text-[10px] font-medium uppercase text-muted-foreground">
                    Formula Expression Preview
                  </p>
                  <code className="mt-1 block break-all text-[11px]">
                    {selectedFormulaDetail.data?.currentVersion?.expressionPreview ??
                      previewAst(editableAst)}
                  </code>
                </div>
              </div>
            ) : (
              <div className="space-y-2 rounded-lg border p-3">
                <AstNodeEditor
                  label={`${selectedMapping?.code ?? 'UAE_GPSSA'} Root AST Node`}
                  node={editableAst}
                  onChange={(nextNode) => {
                    setEditableAst(nextNode);
                    setDirty(true);
                    onDirtyChange(true);
                  }}
                  disabled={isPublished}
                />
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
                    : 'Validation Failed'}
                </p>
                {!validation.isValid && validation.errors.length > 0 ? (
                  <ul className="mt-1 list-disc pl-4">
                    {validation.errors.map((err, i) => (
                      <li key={i}>{formatGpssaValidationMessage(err).title}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* TAB 3: GPSSA ELIGIBILITY */}
        {centerTab === 'eligibility' ? (
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold">GPSSA Eligibility &amp; Applicability</h3>
              <p className="text-xs text-muted-foreground">
                Backend-supported membership, sector and government support eligibility rules.
              </p>
            </div>

            <div className="space-y-2.5 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold">Private Sector Applicable</p>
                  <p className="text-[11px] text-muted-foreground">
                    Applies private-sector GPSSA limits and government support rules.
                  </p>
                </div>
                <Switch
                  checked={activeScheme.privateSectorApplicable}
                  onCheckedChange={(checked) =>
                    updateSchemeField({ privateSectorApplicable: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3 border-t pt-2.5">
                <div>
                  <p className="text-xs font-semibold">Government Support Enabled</p>
                  <p className="text-[11px] text-muted-foreground">
                    Enables qualifying private-sector government support subsidy.
                  </p>
                </div>
                <Switch
                  checked={activeScheme.governmentSupportEnabled}
                  onCheckedChange={(checked) =>
                    updateSchemeField({ governmentSupportEnabled: checked })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 border-t pt-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-[11px]">
                    Government Support Max Salary ({currencyCode || 'AED'})
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="Uncapped if blank"
                    value={activeScheme.governmentSupportMaxSalary ?? ''}
                    onChange={(e) =>
                      updateSchemeField({
                        governmentSupportMaxSalary: parseOptNum(e.target.value),
                      })
                    }
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Contribution Salary Basis</Label>
                  <Input
                    value={activeScheme.contributionSalaryBasis}
                    onChange={(e) =>
                      updateSchemeField({ contributionSalaryBasis: e.target.value })
                    }
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Scheme Applicability Guardrail</p>
              <p className="mt-1">
                GPSSA applies only to registered eligible UAE nationals. Old Scheme (Law 7/1999)
                vs New Scheme (Decree-Law 57/2023) applicability is determined from the
                employee&apos;s insured-member classification and GPSSA registration history —
                never assumed solely from the current employer joining date.
              </p>
            </div>
          </div>
        ) : null}

        {/* TAB 4: DEDICATED GPSSA TEST & PREVIEW */}
        {centerTab === 'test' ? (
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold">GPSSA Test &amp; Preview (Backend Engine)</h3>
              <p className="text-xs text-muted-foreground">
                Evaluates employee contribution, employer liability and government support via the
                backend Test Run API.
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
                <Label className="text-xs">Scheme</Label>
                <Select
                  value={testSchemeKey}
                  onValueChange={(v) => setTestSchemeKey(v as UaeGpssaSchemeKey)}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NEW_LAW_57_2023">New Scheme (57/2023)</SelectItem>
                    <SelectItem value="OLD_LAW_7_1999">Old Scheme (7/1999)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Govt. Support Eligible</Label>
                <div className="flex h-8 items-center gap-2 rounded-md border px-2.5">
                  <Switch checked={testGovEligible} onCheckedChange={setTestGovEligible} />
                  <span className="text-xs">{testGovEligible ? 'Eligible' : 'Not Eligible'}</span>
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
              {testRun.isPending ? 'Calculating…' : 'Run GPSSA Backend Test'}
            </Button>

            {gpssaBreakdown ? (
              <div className="rounded-lg border bg-muted/15 p-3 text-xs">
                <p className="font-semibold">{gpssaBreakdown.schemeName}</p>
                <p className="mt-1 text-muted-foreground">{gpssaBreakdown.notes}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* TAB 5: VERSION HISTORY */}
        {centerTab === 'history' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">GPSSA Version History</h3>
                <p className="text-xs text-muted-foreground">
                  Published GPSSA versions are immutable.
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
                        payload: { effectiveFrom: activeScheme.effectiveFrom || null },
                      });
                      setStatusMessage('Created new GPSSA draft version.');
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
                  const parsed = parseUaeGpssaRatesJson(v?.ratesJson);
                  const s = parsed.schemes[parsed.activeScheme];
                  return (
                    <div key={vid} className="rounded-md border bg-background p-2">
                      <p className="font-semibold">
                        {v?.versionLabel} ({v?.status})
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {parsed.activeScheme}: EE {s.employeeRate ?? 0}% · ER{' '}
                        {s.employerRate ?? 0}% · Govt {s.governmentSupportRate ?? 0}%
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* RIGHT PANEL: GPSSA-SPECIFIC TEST & PREVIEW */}
      <aside
        className="space-y-3 rounded-xl border bg-card p-3.5 lg:col-span-3"
        data-testid="uae-gpssa-test-panel"
      >
        <div className="flex items-start gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-primary/10 text-primary">
            <Calculator className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Test &amp; Preview</h3>
            <p className="text-[11px] text-muted-foreground">
              Try the GPSSA formula with sample values.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="space-y-1">
            <Label className="text-[11px]">Contribution Salary ({currencyCode || 'AED'}) *</Label>
            <Input
              type="number"
              min={0}
              aria-label="GPSSA Contribution Salary"
              value={sampleSalary}
              onChange={(e) => setSampleSalary(e.target.value)}
              className="h-8 text-xs font-medium"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-[11px]">Scheme *</Label>
            <Select
              value={testSchemeKey}
              onValueChange={(v) => setTestSchemeKey(v as UaeGpssaSchemeKey)}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NEW_LAW_57_2023">New Scheme</SelectItem>
                <SelectItem value="OLD_LAW_7_1999">Old Scheme</SelectItem>
              </SelectContent>
            </Select>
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

        {/* GPSSA Calculation Result Card */}
        <div className="space-y-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>Calculation Result</span>
          </div>

          {gpssaBreakdown ? (
            <div className="space-y-1 pt-1 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Employee Contribution ({gpssaBreakdown.employeeRate}%)
                </span>
                <span className="font-semibold">
                  {formatAed(gpssaBreakdown.employeeContribution, currencyCode || 'AED')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Employer Contribution ({gpssaBreakdown.employerRate}%)
                </span>
                <span className="font-semibold">
                  {formatAed(gpssaBreakdown.employerContribution, currencyCode || 'AED')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Government Support ({gpssaBreakdown.governmentSupportRate}%)
                </span>
                <span className="font-semibold">
                  {formatAed(gpssaBreakdown.governmentSupportAmount, currencyCode || 'AED')}
                </span>
              </div>
              <div className="flex justify-between border-t pt-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                <span>Σ Total (Employer + Govt.)</span>
                <span>
                  {formatAed(
                    gpssaBreakdown.totalEmployerAndGovtContribution,
                    currencyCode || 'AED',
                  )}
                </span>
              </div>
            </div>
          ) : (
            <p className="pt-1 text-[11px] text-muted-foreground">
              Click Calculate to compute GPSSA contributions via the backend AST engine.
            </p>
          )}
        </div>

        {/* GPSSA 4-Step Calculation Breakdown */}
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
              {gpssaBreakdown ? (
                <>
                  <div className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      1
                    </span>
                    <div>
                      <p className="font-medium">Contribution Salary</p>
                      <p className="text-[10px] text-muted-foreground">
                        Input: {formatAed(gpssaBreakdown.inputSalary, currencyCode || 'AED')} ·
                        Used:{' '}
                        {formatAed(gpssaBreakdown.actualContributionSalary, currencyCode || 'AED')}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Limits:{' '}
                        {gpssaBreakdown.minContributionSalary
                          ? formatAed(gpssaBreakdown.minContributionSalary, currencyCode || 'AED')
                          : 'No min'}{' '}
                        –{' '}
                        {gpssaBreakdown.maxContributionSalary
                          ? formatAed(gpssaBreakdown.maxContributionSalary, currencyCode || 'AED')
                          : 'No max'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      2
                    </span>
                    <div>
                      <p className="font-medium">Employee Contribution</p>
                      <p className="text-[10px] text-muted-foreground">
                        {formatAed(gpssaBreakdown.actualContributionSalary, currencyCode || 'AED')}{' '}
                        × {gpssaBreakdown.employeeRate}% ={' '}
                        <strong className="text-foreground">
                          {formatAed(gpssaBreakdown.employeeContribution, currencyCode || 'AED')}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      3
                    </span>
                    <div>
                      <p className="font-medium">Employer Contribution</p>
                      <p className="text-[10px] text-muted-foreground">
                        {formatAed(gpssaBreakdown.actualContributionSalary, currencyCode || 'AED')}{' '}
                        × {gpssaBreakdown.employerRate}% ={' '}
                        <strong className="text-foreground">
                          {formatAed(gpssaBreakdown.employerContribution, currencyCode || 'AED')}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      4
                    </span>
                    <div>
                      <p className="font-medium">Government Support</p>
                      <p className="text-[10px] text-muted-foreground">
                        {gpssaBreakdown.governmentSupportEligible
                          ? `${formatAed(gpssaBreakdown.actualContributionSalary, currencyCode || 'AED')} × ${gpssaBreakdown.governmentSupportRate}% = ${formatAed(gpssaBreakdown.governmentSupportAmount, currencyCode || 'AED')}`
                          : `Not applied (threshold ${gpssaBreakdown.governmentSupportMaxSalary ? formatAed(gpssaBreakdown.governmentSupportMaxSalary, currencyCode || 'AED') : 'N/A'})`}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Run Calculate to inspect Contribution Salary clamping, Employee, Employer, and
                  Government Support steps from the backend evaluator.
                </p>
              )}
            </div>
          ) : null}
        </div>
      </aside>

      {/* Bottom Action Bar (full width below the 3-column grid) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3.5 py-2.5 lg:col-span-12">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={() => onSwitchToLegacy({ ruleCode: activeRuleItem?.code ?? 'UAE-GPSSA' })}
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
            disabled={isBusy}
          >
            <Send className="h-3.5 w-3.5" />
            Publish
          </Button>
        </div>
      </div>

      {/* GPSSA Publish Confirmation Dialog */}
      <AlertDialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-primary" />
              Confirm Publish — UAE GPSSA Pension
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-xs">
                <p>
                  Review the GPSSA configuration before publishing. Published versions are
                  immutable.
                </p>
                <div className="space-y-1 rounded-md border bg-muted/30 p-2.5 text-foreground">
                  <div>
                    <strong>Active Scheme:</strong> {activeScheme.schemeName}
                  </div>
                  <div>
                    <strong>Rates:</strong> Employee {activeScheme.employeeRate ?? 0}% · Employer{' '}
                    {activeScheme.employerRate ?? 0}% · Govt Support{' '}
                    {activeScheme.governmentSupportRate ?? 0}%
                  </div>
                  <div>
                    <strong>Effective Date:</strong> {activeScheme.effectiveFrom || '—'}
                  </div>
                  <div>
                    <strong>Version:</strong> {ruleVersionLabel} ({ruleStatus})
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
