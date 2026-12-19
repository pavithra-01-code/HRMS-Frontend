import {
  AlertTriangle,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Gift,
  Landmark,
  Lock,
  Play,
  Plus,
  Save,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  FormulaAstNode,
  FormulaTestRunResult,
  GlobalPayrollFormulaFunction,
  GlobalPayrollFormulaListItem,
  GlobalPayrollFormulaVariable,
  GlobalPayrollStatutoryRuleListItem,
} from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  useCreateFormulaVersion,
  useGlobalPayrollFormula,
  useGlobalPayrollStatutoryRule,
  usePublishFormula,
  usePublishStatutoryRule,
  useSaveGlobalPayrollFormula,
  useSaveGlobalPayrollStatutoryRule,
  useTestRunFormula,
  useValidateFormula,
  useValidateStatutoryRule,
} from '../../hooks/useGlobalPayroll';
import {
  collectVariables,
  createEmptyConditional,
  parseAst,
  previewAst,
  serializeAst,
} from '../../utils/formulaAst';
import {
  defaultFormulaCodeForStatutoryKind,
  type StatutoryCatalogueRow,
} from '../../utils/statutoryCatalogueHelpers';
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
import {
  EOSB_CALCULATION_METHOD_OPTIONS,
  EOSB_SALARY_BASE_OPTIONS,
  EOSB_SERVICE_BASIS_OPTIONS,
  buildEosbRuleSummary,
  buildUaeEosbFormulaAst,
  canRepresentEosbAstInGuided,
  defaultUaeEosbConfig,
  parseUaeEosbConfig,
  serializeUaeEosbConfig,
  type EosbCalculationMethod,
  type EosbSalaryBaseVariable,
  type EosbServiceBasis,
  type UaeEosbConfig,
} from '../../utils/uaeEosbConfig';
import {
  computeGpssaPreview,
  createDefaultUaeGpssaConfig,
  parseUaeGpssaRatesJson,
  serializeUaeGpssaRatesJson,
  type UaeGpssaConfig,
  type UaeGpssaSchemeKey,
} from '../../utils/uaeGpssaConfig';
import {
  UaeEosbGuidedFormulaCards,
  UaeEosbTestBreakdownPanel,
  UaeGpssaGuidedFormulaCards,
  UaeGpssaTestBreakdownPanel,
} from './UaeStatutoryGuidedPanels';
import { AstNodeEditor } from './AstNodeEditor';

export type StatutoryDrawerMode = 'existing' | 'create';
export type StatutoryDrawerTab = 'configuration' | 'formula' | 'eligibility' | 'test';

export interface StatutoryFormulaDrawerProps {
  open: boolean;
  mode: StatutoryDrawerMode;
  initialTab?: StatutoryDrawerTab;
  countryCode: string;
  currencyCode: string;
  selectedRow: StatutoryCatalogueRow | null;
  statutoryRules: GlobalPayrollStatutoryRuleListItem[];
  formulas: GlobalPayrollFormulaListItem[];
  variables: GlobalPayrollFormulaVariable[];
  functions: GlobalPayrollFormulaFunction[];
  onClose: () => void;
  onModeChange: (mode: StatutoryDrawerMode) => void;
  onDirtyChange?: (dirty: boolean) => void;
  onSaved?: () => void;
}

const ROUNDING_OPTIONS = [
  { value: 'HalfUp', label: 'Half Up (Standard)' },
  { value: 'Down', label: 'Round Down' },
  { value: 'Up', label: 'Round Up' },
  { value: 'Bankers', label: 'Bankers Rounding' },
] as const;

function formatMoney(val: number, currency = 'AED'): string {
  return `${currency} ${Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function buildGpssaEmployeeAst(cfg: UaeGpssaConfig): FormulaAstNode {
  const s = cfg.schemes[cfg.activeScheme];
  const rate = (s.employeeRate ?? 11) / 100;
  const minSal = s.minContributionSalary ?? 3000;
  const maxSal = s.maxContributionSalary ?? 70000;
  const baseNode: FormulaAstNode = { kind: 'variable', name: 'Salary.Basic' };
  const clamped: FormulaAstNode = {
    kind: 'function',
    name: 'Min',
    arguments: [
      {
        kind: 'function',
        name: 'Max',
        arguments: [baseNode, { kind: 'literal', number: minSal }],
      },
      { kind: 'literal', number: maxSal },
    ],
  };
  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '==',
      left: { kind: 'variable', name: 'Employee.IsUaeNational' },
      right: { kind: 'literal', number: 1 },
    },
    then: {
      kind: 'binary',
      operator: '*',
      left: clamped,
      right: { kind: 'literal', number: rate },
    },
    else: { kind: 'literal', number: 0 },
  };
}

function ruleIcon(kind: StatutoryCatalogueRow['kind']) {
  if (kind === 'eosb') return Gift;
  if (kind === 'gpssa') return Landmark;
  if (kind === 'employer_pension') return Building2;
  return ShieldCheck;
}

export function StatutoryFormulaDrawer({
  open,
  mode,
  initialTab = 'configuration',
  countryCode,
  currencyCode,
  selectedRow,
  statutoryRules,
  formulas,
  variables,
  functions,
  onClose,
  onModeChange,
  onDirtyChange,
  onSaved,
}: StatutoryFormulaDrawerProps) {
  const [activeTab, setActiveTab] = useState<StatutoryDrawerTab>(initialTab);
  const [formulaEditMode, setFormulaEditMode] = useState<'guided' | 'advanced'>('guided');
  const [helperPanel, setHelperPanel] = useState<'variables' | 'functions' | 'operators' | null>(null);
  const [showTechnicalAst, setShowTechnicalAst] = useState(false);
  const [copiedPreview, setCopiedPreview] = useState(false);
  const [guidedWarning, setGuidedWarning] = useState<string | null>(null);

  // Create-new fields
  const [newRuleCode, setNewRuleCode] = useState('');
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleType, setNewRuleType] = useState('Contribution');
  const [newFormulaCode, setNewFormulaCode] = useState('');

  // Shared metadata
  const [effectiveFrom, setEffectiveFrom] = useState('2026-01-01');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [precision, setPrecision] = useState(2);
  const [rounding, setRounding] = useState('HalfUp');

  // Rule-specific guided states
  const [eosbCfg, setEosbCfg] = useState<UaeEosbConfig>(() => defaultUaeEosbConfig());
  const [gpssaCfg, setGpssaCfg] = useState<UaeGpssaConfig>(() => createDefaultUaeGpssaConfig());
  const [empPenCfg, setEmpPenCfg] = useState<UaeEmployerPensionConfig>(() =>
    defaultUaeEmployerPensionConfig(),
  );
  const [ast, setAst] = useState<FormulaAstNode>(() => buildUaeEosbFormulaAst(defaultUaeEosbConfig()));

  // Test & Preview inputs
  const [testBasicSalary, setTestBasicSalary] = useState('40000');
  const [testServiceYears, setTestServiceYears] = useState('6');
  const [testServiceMonths, setTestServiceMonths] = useState('4');
  const [testJoiningDate, setTestJoiningDate] = useState('');
  const [testTerminationDate, setTestTerminationDate] = useState('');
  const [testEosbEligible, setTestEosbEligible] = useState(true);
  const [testEosbDuplicate, setTestEosbDuplicate] = useState(false);
  const [testIsUaeNational, setTestIsUaeNational] = useState(true);
  const [testGpssaRegistered, setTestGpssaRegistered] = useState(true);
  const [testGpssaDuplicate, setTestGpssaDuplicate] = useState(false);
  const [testCustomInputs, setTestCustomInputs] = useState<Record<string, string>>({});
  const [testResult, setTestResult] = useState<FormulaTestRunResult | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(true);

  const [isDirty, setIsDirty] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);

  const kind = mode === 'create' ? 'custom' : selectedRow?.kind ?? 'eosb';
  const ruleDetail = useGlobalPayrollStatutoryRule(
    open && mode === 'existing' ? selectedRow?.rule?.id ?? null : null,
  );
  const formulaDetail = useGlobalPayrollFormula(
    open && mode === 'existing' ? selectedRow?.formula?.id ?? null : null,
  );

  const saveRule = useSaveGlobalPayrollStatutoryRule();
  const validateRule = useValidateStatutoryRule();
  const publishRule = usePublishStatutoryRule();
  const saveFormula = useSaveGlobalPayrollFormula();
  const createFormulaVersion = useCreateFormulaVersion();
  const validateFormula = useValidateFormula();
  const testRunFormula = useTestRunFormula();
  const publishFormula = usePublishFormula();

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setStatusMessage(null);
      setErrorMessage(null);
      setTestResult(null);
      setGuidedWarning(null);
    }
  }, [open, initialTab, selectedRow?.key, mode]);

  // Hydrate rule & formula state when drawer opens or detail loads
  useEffect(() => {
    if (!open) return;

    if (mode === 'create') {
      setNewRuleCode('');
      setNewRuleName('');
      setNewRuleType('Contribution');
      setNewFormulaCode('');
      setEffectiveFrom(new Date().toISOString().slice(0, 10));
      setEffectiveTo('');
      setPrecision(2);
      setRounding('HalfUp');
      setAst({ kind: 'variable', name: 'Salary.Basic' });
      setFormulaEditMode('advanced');
      setIsDirty(false);
      return;
    }

    if (!selectedRow) return;

    const rVer = ruleDetail.data?.currentVersion;
    const fVer = formulaDetail.data?.currentVersion;

    setEffectiveFrom(
      (rVer?.effectiveFrom ?? fVer?.effectiveFrom ?? selectedRow.effectiveFrom ?? '2026-01-01').slice(
        0,
        10,
      ),
    );
    setEffectiveTo((rVer?.effectiveTo ?? fVer?.effectiveTo ?? selectedRow.effectiveTo ?? '').slice(0, 10));
    setPrecision(fVer?.precision ?? 2);
    setRounding(fVer?.rounding ?? 'HalfUp');

    const parsedAst = fVer?.astJson ? parseAst(fVer.astJson) : null;

    if (selectedRow.kind === 'eosb') {
      const cfg = parseUaeEosbConfig(rVer?.ratesJson);
      setEosbCfg(cfg);
      const resolvedAst = parsedAst ?? buildUaeEosbFormulaAst(cfg);
      setAst(resolvedAst);
      setFormulaEditMode(canRepresentEosbAstInGuided(resolvedAst) ? 'guided' : 'advanced');
      setTestBasicSalary('40000');
      setTestServiceYears('6');
      setTestServiceMonths('4');
    } else if (selectedRow.kind === 'gpssa') {
      const cfg = parseUaeGpssaRatesJson(rVer?.ratesJson);
      setGpssaCfg(cfg);
      const resolvedAst = parsedAst ?? buildGpssaEmployeeAst(cfg);
      setAst(resolvedAst);
      setFormulaEditMode('guided');
      setTestBasicSalary('25000');
      setTestIsUaeNational(true);
    } else if (selectedRow.kind === 'employer_pension') {
      const cfg = parseUaeEmployerPensionConfig(rVer?.ratesJson);
      setEmpPenCfg(cfg);
      const resolvedAst = parsedAst ?? buildUaeEmployerPensionFormulaAst(cfg);
      setAst(resolvedAst);
      setFormulaEditMode(canRepresentEmployerPensionAstInGuided(resolvedAst) ? 'guided' : 'advanced');
      setTestBasicSalary('20000');
      setTestIsUaeNational(false);
    } else {
      const resolvedAst = parsedAst ?? { kind: 'variable', name: 'Salary.Basic' };
      setAst(resolvedAst);
      setFormulaEditMode('advanced');
      const seeded: Record<string, string> = {};
      for (const v of collectVariables(resolvedAst)) seeded[v] = '20000';
      setTestCustomInputs(seeded);
    }

    setIsDirty(false);
  }, [open, mode, selectedRow, ruleDetail.data, formulaDetail.data]);

  const activeRuleCode =
    mode === 'create' ? newRuleCode.trim().toUpperCase() : selectedRow?.ruleCode ?? '';
  const activeRuleName =
    mode === 'create'
      ? newRuleName.trim() || 'New Statutory Rule'
      : selectedRow?.ruleName ?? 'Statutory Rule';
  const activeFormulaCode =
    mode === 'create'
      ? newFormulaCode.trim().toUpperCase() ||
        defaultFormulaCodeForStatutoryKind('custom', newRuleCode)
      : selectedRow?.formulaCode ?? '';

  const isPublishedFormula =
    mode === 'existing' &&
    Boolean(formulaDetail.data?.currentVersion?.isImmutable || selectedRow?.status === 'Published');

  const expressionPreview = useMemo(() => previewAst(ast), [ast]);
  const usedVars = useMemo(() => collectVariables(ast), [ast]);

  const readableSummary = useMemo(() => {
    if (kind === 'eosb') return buildEosbRuleSummary(eosbCfg);
    if (kind === 'employer_pension') return buildEmployerPensionPlainExplanation(empPenCfg);
    if (kind === 'gpssa') {
      const s = gpssaCfg.schemes[gpssaCfg.activeScheme];
      return `${s.schemeName}: Employee ${s.employeeRate ?? 0}% + Employer ${s.employerRate ?? 0}% (Gov Support ${s.governmentSupportEnabled ? `${s.governmentSupportRate ?? 0}%` : 'Off'}) on pensionable salary clamped to ${currencyCode} ${(s.minContributionSalary ?? 0).toLocaleString('en-US')} – ${(s.maxContributionSalary ?? 0).toLocaleString('en-US')}.`;
    }
    return `Evaluates ${activeRuleName} using the sandboxed Global Payroll AST engine.`;
  }, [kind, eosbCfg, empPenCfg, gpssaCfg, currencyCode, activeRuleName]);

  const gpssaPreview = useMemo(() => {
    if (kind !== 'gpssa') return null;
    return computeGpssaPreview(gpssaCfg, Number(testBasicSalary) || 0, testIsUaeNational ? 'AE' : 'IN');
  }, [kind, gpssaCfg, testBasicSalary, testIsUaeNational]);

  function patchEosb(patch: Partial<UaeEosbConfig>) {
    setEosbCfg((prev) => {
      const next = { ...prev, ...patch };
      setAst(buildUaeEosbFormulaAst(next));
      return next;
    });
    setIsDirty(true);
  }

  function patchGpssa(patch: Partial<UaeGpssaConfig>) {
    setGpssaCfg((prev) => {
      const next = { ...prev, ...patch };
      setAst(buildGpssaEmployeeAst(next));
      return next;
    });
    setIsDirty(true);
  }

  function patchGpssaScheme(patch: Partial<UaeGpssaConfig['schemes'][UaeGpssaSchemeKey]>) {
    setGpssaCfg((prev) => {
      const next: UaeGpssaConfig = {
        ...prev,
        schemes: {
          ...prev.schemes,
          [prev.activeScheme]: { ...prev.schemes[prev.activeScheme], ...patch },
        },
      };
      setAst(buildGpssaEmployeeAst(next));
      return next;
    });
    setIsDirty(true);
  }

  function patchEmpPen(patch: Partial<UaeEmployerPensionConfig>) {
    setEmpPenCfg((prev) => {
      const next = { ...prev, ...patch };
      if (next.calculationMethod !== 'Formula') {
        setAst(buildUaeEmployerPensionFormulaAst(next));
      }
      return next;
    });
    setIsDirty(true);
  }

  function handleFormulaModeSwitch(nextMode: 'guided' | 'advanced') {
    if (nextMode === 'guided') {
      if (kind === 'eosb' && !canRepresentEosbAstInGuided(ast)) {
        setGuidedWarning(
          'This EOSB formula has custom AST nodes that cannot be losslessly represented in Guided Mode.',
        );
        return;
      }
      if (kind === 'employer_pension' && !canRepresentEmployerPensionAstInGuided(ast)) {
        setGuidedWarning(
          'This Employer Pension formula has custom AST nodes that cannot be losslessly represented in Guided Mode.',
        );
        return;
      }
    }
    setGuidedWarning(null);
    setFormulaEditMode(nextMode);
  }

  async function handleValidate() {
    setErrorMessage(null);
    setStatusMessage(null);
    if (kind === 'employer_pension') {
      const errs = validateUaeEmployerPensionConfig(empPenCfg, effectiveFrom, effectiveTo);
      if (errs.length > 0) {
        setErrorMessage(errs.join(' '));
        return;
      }
    }
    try {
      const res = await validateFormula.mutateAsync({
        astJson: serializeAst(ast),
        countryCode,
        formulaCode: activeFormulaCode || undefined,
      });
      if (res.isValid) {
        if (selectedRow?.rule?.id) {
          await validateRule.mutateAsync(selectedRow.rule.id);
        }
        setStatusMessage(`Validation passed (${res.referencedVariables.length} variables verified).`);
      } else {
        setErrorMessage(res.errors.join(' · ') || 'Formula validation failed.');
      }
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    }
  }

  async function handleTestRun() {
    setErrorMessage(null);
    setStatusMessage(null);
    const numericInputs: Record<string, number> = {};
    const salary = Math.max(0, Number(testBasicSalary) || 0);
    const totalYears =
      Math.max(0, Number(testServiceYears) || 0) + Math.max(0, Number(testServiceMonths) || 0) / 12;

    if (kind === 'eosb') {
      numericInputs['Salary.Basic'] = salary;
      numericInputs['Salary.Base'] = salary;
      numericInputs['Salary.Gross'] = salary;
      numericInputs['Employee.ServiceYears'] = Math.max(0, Number(testServiceYears) || 0);
      numericInputs['Employee.ServiceMonths'] = Math.max(0, Number(testServiceMonths) || 0);
      numericInputs['Employee.CompletedYears'] = Math.floor(totalYears);
      numericInputs['Employee.EligibleServiceYears'] = Number(totalYears.toFixed(4));
      numericInputs['Config.EOSB.MinEligibleServiceYears'] = eosbCfg.minEligibleServiceYears;
      numericInputs['Config.EOSB.ServiceThresholdYears'] = eosbCfg.serviceThresholdYears;
      numericInputs['Config.EOSB.FirstPeriodDaysPerYear'] = eosbCfg.firstFiveYearsDaysPerYear;
      numericInputs['Config.EOSB.SubsequentPeriodDaysPerYear'] = eosbCfg.additionalYearsDaysPerYear;
      numericInputs['Config.EOSB.DayDivisor'] = eosbCfg.dayDivisor;
      numericInputs['Config.EOSB.MaxCapMonths'] = eosbCfg.maxCapMonths;
      numericInputs['Config.EOSB.MaxCapAmount'] = eosbCfg.maxCapAmount ?? 0;
      numericInputs['Config.EOSB.ProratePartialYear'] = eosbCfg.proratePartialYear ? 1 : 0;
      numericInputs['Input.EosbEligibleFlag'] = testEosbEligible ? 1 : 0;
      numericInputs['Input.EosbDuplicateFlag'] = testEosbDuplicate ? 1 : 0;
    } else if (kind === 'gpssa') {
      const activeGpssa = gpssaCfg.schemes[gpssaCfg.activeScheme];
      numericInputs['Salary.Basic'] = salary;
      numericInputs['Salary.ContributionAccountSalary'] = salary;
      numericInputs['Employee.IsUaeNational'] = testIsUaeNational ? 1 : 0;
      numericInputs['Input.GpssaEligibleNationality'] = testIsUaeNational ? 1 : 0;
      numericInputs['Input.GpssaRegistered'] = testGpssaRegistered ? 1 : 0;
      numericInputs['Input.GpssaDuplicateFlag'] = testGpssaDuplicate ? 1 : 0;
      numericInputs['Config.GPSSA.SchemeCode'] = gpssaCfg.activeScheme === 'OLD_LAW_7_1999' ? 1 : 2;
      numericInputs['Config.GPSSA.EmployeeRate'] = activeGpssa.employeeRate ?? 0;
      numericInputs['Config.GPSSA.EmployerRate'] = activeGpssa.employerRate ?? 0;
      numericInputs['Config.GPSSA.GovernmentSupportRate'] = activeGpssa.governmentSupportRate ?? 0;
      numericInputs['Config.GPSSA.GovernmentSupportEligible'] = activeGpssa.governmentSupportEnabled ? 1 : 0;
      numericInputs['Config.GPSSA.GovernmentSupportMaxSalary'] = activeGpssa.governmentSupportMaxSalary ?? 0;
      numericInputs['Config.GPSSA.WageFloor'] = activeGpssa.minContributionSalary ?? 0;
      numericInputs['Config.GPSSA.WageCeiling'] = activeGpssa.maxContributionSalary ?? 0;
      numericInputs['Config.GPSSA.ApplyFloor'] = activeGpssa.applyFloor ? 1 : 0;
      numericInputs['Config.GPSSA.ApplyCeiling'] = activeGpssa.applyCeiling ? 1 : 0;
    } else if (kind === 'employer_pension') {
      numericInputs['Salary.Basic'] = salary;
      numericInputs['Salary.ContributionAccountSalary'] = salary;
      numericInputs['Salary.Base'] = salary;
      numericInputs['Employee.IsUaeNational'] = testIsUaeNational ? 1 : 0;
      numericInputs['Employee.IsGpssaCovered'] = testIsUaeNational ? 1 : 0;
    } else {
      for (const v of usedVars) {
        numericInputs[v] = Number(testCustomInputs[v]) || 0;
      }
    }

    try {
      const res = await testRunFormula.mutateAsync({
        astJson: serializeAst(ast),
        inputs: numericInputs,
        precision,
        rounding,
        countryCode,
        formulaCode: activeFormulaCode || undefined,
      });
      setTestResult(res);
      if (!res.success) {
        setErrorMessage(res.error ?? 'Backend Test Run failed.');
      }
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    }
  }

  async function handleSaveDraft(
    targetStatus: 'Active' | 'Draft' = 'Draft',
  ): Promise<{ formulaId: string; ruleId: string | null } | null> {
    setErrorMessage(null);
    setStatusMessage(null);

    if (mode === 'create') {
      if (!activeRuleCode || !activeRuleName) {
        setErrorMessage('Rule Code and Rule Name are required.');
        return null;
      }
      if (statutoryRules.some((r) => r.code.trim().toUpperCase() === activeRuleCode)) {
        setErrorMessage(`Statutory rule code '${activeRuleCode}' already exists.`);
        return null;
      }
      if (formulas.some((f) => f.code.trim().toUpperCase() === activeFormulaCode)) {
        setErrorMessage(`Formula code '${activeFormulaCode}' already exists.`);
        return null;
      }
    }

    if (kind === 'employer_pension') {
      const errs = validateUaeEmployerPensionConfig(empPenCfg, effectiveFrom, effectiveTo);
      if (errs.length > 0) {
        setErrorMessage(errs.join(' '));
        return null;
      }
    }

    try {
      const targetFormulaId = mode === 'existing' ? selectedRow?.formula?.id ?? null : null;

      const savedFormula = await saveFormula.mutateAsync({
        id: targetFormulaId ?? undefined,
        code: activeFormulaCode,
        name: activeRuleName,
        formulaType: 'Arithmetic',
        mappedComponentCode: activeRuleCode,
        countryCode,
        currencyCode,
        astJson: serializeAst(ast),
        expressionPreview,
        returnType: 'Decimal',
        precision,
        rounding,
        effectiveFrom: effectiveFrom || null,
        effectiveTo: effectiveTo || null,
        notes: readableSummary,
        status: targetStatus,
      });

      // Persist linked Statutory Rule configuration
      let savedRuleId = selectedRow?.rule?.id ?? null;
      const ratesJson =
        kind === 'eosb'
          ? serializeUaeEosbConfig(eosbCfg).ratesJson
          : kind === 'gpssa'
            ? serializeUaeGpssaRatesJson(gpssaCfg)
            : kind === 'employer_pension'
              ? serializeUaeEmployerPensionConfig(empPenCfg)
              : null;

      const savedRule = await saveRule.mutateAsync({
        id: mode === 'existing' ? selectedRow?.rule?.id ?? undefined : undefined,
        code: activeRuleCode,
        name: activeRuleName,
        description: selectedRow?.subtitle ?? readableSummary,
        countryCode,
        ruleType:
          kind === 'eosb'
            ? 'EOSB_GRATUITY'
            : kind === 'gpssa'
              ? 'GPSSA'
              : kind === 'employer_pension'
                ? 'EMPLOYER_PENSION'
                : newRuleType,
        status: targetStatus,
        ratesJson,
        effectiveFrom: effectiveFrom || null,
        effectiveTo: effectiveTo || null,
        notes: `linkedComponentCode:${activeRuleCode.replace(/-/g, '_')}`,
      });
      savedRuleId = savedRule.id;

      setIsDirty(false);
      setStatusMessage(
        `Saved ${savedFormula.code} and statutory rule ${savedRule.code} as ${targetStatus}.`,
      );
      onSaved?.();
      return { formulaId: savedFormula.id, ruleId: savedRuleId };
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
      return null;
    }
  }

  async function handleConfirmPublish() {
    setPublishConfirmOpen(false);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      let formulaId = mode === 'existing' ? selectedRow?.formula?.id ?? null : null;
      let ruleId = mode === 'existing' ? selectedRow?.rule?.id ?? null : null;
      if (!formulaId || isDirty) {
        const saved = await handleSaveDraft();
        if (!saved) return;
        formulaId = saved.formulaId;
        ruleId = saved.ruleId;
      }
      const pub = await publishFormula.mutateAsync(formulaId);
      if (ruleId) {
        await publishRule.mutateAsync(ruleId);
      }
      setIsDirty(false);
      setStatusMessage(
        `Published ${pub.code} (${pub.currentVersion?.versionLabel ?? 'v1.0'}) — now immutable.`,
      );
      onSaved?.();
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    }
  }

  const busy =
    saveRule.isPending ||
    validateRule.isPending ||
    publishRule.isPending ||
    saveFormula.isPending ||
    createFormulaVersion.isPending ||
    validateFormula.isPending ||
    testRunFormula.isPending ||
    publishFormula.isPending;

  const HeaderIcon = ruleIcon(kind);
  const displayVersion =
    mode === 'create'
      ? 'v0.1'
      : formulaDetail.data?.currentVersion?.versionLabel || selectedRow?.versionLabel || 'v0.1';
  const rawStatus =
    mode === 'create'
      ? 'Draft'
      : formulaDetail.data?.status || selectedRow?.status || 'Draft';
  const displayStatus = rawStatus === 'Published' ? 'Active' : rawStatus;

  const activeGpssaScheme = gpssaCfg.schemes[gpssaCfg.activeScheme];

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) onClose();
        }}
      >
        <SheetContent
          side="right"
          showCloseButton={false}
          className="flex h-full w-full flex-col gap-0 overflow-hidden border-l border-border/80 bg-card p-0 shadow-2xl sm:max-w-[600px] lg:max-w-[660px]"
          data-testid="statutory-formula-drawer"
        >
          {/* Fixed Drawer Header */}
          <div className="flex items-start justify-between gap-3 border-b border-border/80 bg-muted/20 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <HeaderIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <SheetTitle className="truncate text-base font-semibold text-foreground">
                    {activeRuleName}
                  </SheetTitle>
                  <Badge
                    variant="outline"
                    className={cn(
                      'h-5 px-2 text-[11px] font-medium',
                      displayStatus === 'Active' || displayStatus === 'Published'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-400',
                    )}
                  >
                    {displayStatus}
                  </Badge>
                  {(kind === 'eosb' || kind === 'employer_pension') && (
                    <Badge
                      variant="outline"
                      className="h-5 border-indigo-500/40 bg-indigo-500/15 px-2 text-[10px] text-indigo-700 dark:text-indigo-300"
                    >
                      Employer Liability
                    </Badge>
                  )}
                </div>
                <SheetDescription className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                  {activeRuleCode || 'NEW_RULE'} | {activeFormulaCode || 'NEW_FORMULA'} |{' '}
                  {countryCode} ({currencyCode})
                </SheetDescription>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={onClose}
              aria-label="Close drawer"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Existing vs Add New Configuration Toggle + 4 Tabs */}
          <div className="space-y-2.5 border-b border-border/80 bg-card px-4 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-border/80 bg-muted/30 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => onModeChange('existing')}
                  disabled={!selectedRow}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-medium transition-colors',
                    mode === 'existing'
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-muted-foreground hover:text-foreground disabled:opacity-40',
                  )}
                >
                  Existing Configuration
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('create')}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-medium transition-colors',
                    mode === 'create'
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Plus className="mr-1 inline h-3 w-3" />
                  Add New Configuration
                </button>
              </div>

            </div>

            <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted/30 p-1">
              {(
                [
                  { id: 'configuration', label: 'Configuration', icon: Settings2 },
                  { id: 'formula', label: 'Formula Builder', icon: Code2 },
                  { id: 'eligibility', label: 'Eligibility', icon: Users },
                  { id: 'test', label: 'Test & Preview', icon: Play },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
                      active
                        ? 'bg-amber-400 text-slate-950 shadow-xs'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {statusMessage && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}
            {errorMessage && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* TAB 1: CONFIGURATION */}
            {activeTab === 'configuration' && (
              <div className="space-y-4">
                {mode === 'create' ? (
                  <section className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                    <h3 className="text-xs font-semibold text-foreground">
                      New Statutory Rule Identity
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Rule Code *</Label>
                        <Input
                          className="h-9 font-mono text-xs"
                          placeholder="e.g. UAE-TRAINING-LEVY"
                          value={newRuleCode}
                          onChange={(e) => {
                            setNewRuleCode(e.target.value);
                            setIsDirty(true);
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Rule Name *</Label>
                        <Input
                          className="h-9 text-xs"
                          placeholder="e.g. UAE Training Levy"
                          value={newRuleName}
                          onChange={(e) => {
                            setNewRuleName(e.target.value);
                            setIsDirty(true);
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Formula Code *</Label>
                        <Input
                          className="h-9 font-mono text-xs"
                          placeholder="e.g. UAE_TRAINING_LEVY"
                          value={newFormulaCode}
                          onChange={(e) => {
                            setNewFormulaCode(e.target.value);
                            setIsDirty(true);
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Rule Type</Label>
                        <Select value={newRuleType} onValueChange={setNewRuleType}>
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Contribution">Contribution</SelectItem>
                            <SelectItem value="Insurance">Insurance</SelectItem>
                            <SelectItem value="Levy">Levy</SelectItem>
                            <SelectItem value="Tax">Tax</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </section>
                ) : null}

                {/* EOSB Configuration */}
                {kind === 'eosb' && (
                  <section className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                    <div>
                      <h3 className="text-xs font-semibold text-foreground">
                        Gratuity Configuration (UAE Labour Law)
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        Configure gratuity calculation rules, service accrual tiers, and statutory cap.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Calculation Method</Label>
                        <Select
                          value={eosbCfg.calculationMethod}
                          onValueChange={(v) =>
                            patchEosb({ calculationMethod: v as EosbCalculationMethod })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {EOSB_CALCULATION_METHOD_OPTIONS.map((m) => (
                              <SelectItem key={m.value} value={m.value} className="text-xs">
                                {m.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Service Basis</Label>
                        <Select
                          value={eosbCfg.serviceBasis}
                          onValueChange={(v) =>
                            patchEosb({ serviceBasis: v as EosbServiceBasis })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {EOSB_SERVICE_BASIS_OPTIONS.map((b) => (
                              <SelectItem key={b.value} value={b.value} className="text-xs">
                                {b.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">First 5 Years (Days / Year)</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          value={eosbCfg.firstFiveYearsDaysPerYear}
                          onChange={(e) =>
                            patchEosb({
                              firstFiveYearsDaysPerYear: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">After 5 Years (Days / Year)</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          value={eosbCfg.additionalYearsDaysPerYear}
                          onChange={(e) =>
                            patchEosb({
                              additionalYearsDaysPerYear: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Eligible Salary Base</Label>
                        <Select
                          value={eosbCfg.eligibleSalaryBase}
                          onValueChange={(v) =>
                            patchEosb({ eligibleSalaryBase: v as EosbSalaryBaseVariable })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {EOSB_SALARY_BASE_OPTIONS.map((s) => (
                              <SelectItem key={s.value} value={s.value} className="text-xs">
                                {s.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Max Cap (Months of Base)</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          value={eosbCfg.maxCapMonths}
                          onChange={(e) =>
                            patchEosb({ maxCapMonths: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-muted/15 px-3 py-2 text-xs">
                      <span>Pro-rata on Partial Year</span>
                      <Switch
                        checked={eosbCfg.proratePartialYear}
                        onCheckedChange={(checked) => patchEosb({ proratePartialYear: checked })}
                      />
                    </label>
                  </section>
                )}

                {/* GPSSA Configuration */}
                {kind === 'gpssa' && (
                  <section className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                    <div>
                      <h3 className="text-xs font-semibold text-foreground">
                        GPSSA Pension Scheme Configuration
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        UAE General Pension &amp; Social Security Authority rates &amp; contribution caps.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1 sm:col-span-2">
                        <Label className="text-xs">Active Statutory Scheme</Label>
                        <Select
                          value={gpssaCfg.activeScheme}
                          onValueChange={(v) =>
                            patchGpssa({ activeScheme: v as UaeGpssaSchemeKey })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="NEW_LAW_57_2023" className="text-xs">
                              New Scheme – Federal Decree-Law No. 57 of 2023
                            </SelectItem>
                            <SelectItem value="OLD_LAW_7_1999" className="text-xs">
                              Old Scheme – Federal Law No. 7 of 1999
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Employee Rate (%)</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          className="h-9 font-mono text-xs"
                          value={activeGpssaScheme.employeeRate ?? 0}
                          onChange={(e) =>
                            patchGpssaScheme({ employeeRate: Number(e.target.value) || 0 })
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Employer Rate (%)</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          className="h-9 font-mono text-xs"
                          value={activeGpssaScheme.employerRate ?? 0}
                          onChange={(e) =>
                            patchGpssaScheme({ employerRate: Number(e.target.value) || 0 })
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Min Contribution Salary ({currencyCode})</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          value={activeGpssaScheme.minContributionSalary ?? ''}
                          onChange={(e) =>
                            patchGpssaScheme({
                              minContributionSalary: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Max Contribution Salary ({currencyCode})</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          value={activeGpssaScheme.maxContributionSalary ?? ''}
                          onChange={(e) =>
                            patchGpssaScheme({
                              maxContributionSalary: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                        />
                      </div>
                    </div>
                  </section>
                )}

                {/* Employer Pension Configuration */}
                {kind === 'employer_pension' && (
                  <section className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                    <div>
                      <h3 className="text-xs font-semibold text-foreground">
                        Employer Pension Liability Configuration
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        Employer-only pension contribution — excluded from employee net pay deductions.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Calculation Method</Label>
                        <Select
                          value={empPenCfg.calculationMethod}
                          onValueChange={(v) =>
                            patchEmpPen({ calculationMethod: v as EmployerPensionCalcMethod })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {EMPLOYER_PENSION_CALC_METHODS.map((m) => (
                              <SelectItem key={m.value} value={m.value} className="text-xs">
                                {m.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Contribution Salary Basis</Label>
                        <Select
                          value={empPenCfg.contributionSalaryBasis}
                          onValueChange={(v) =>
                            patchEmpPen({ contributionSalaryBasis: v as EmployerPensionSalaryBase })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {EMPLOYER_PENSION_SALARY_BASES.map((b) => (
                              <SelectItem key={b.value} value={b.value} className="text-xs">
                                {b.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {empPenCfg.calculationMethod === 'Fixed' ? (
                        <div className="space-y-1">
                          <Label className="text-xs">Fixed Contribution ({currencyCode})</Label>
                          <Input
                            type="number"
                            min={0}
                            className="h-9 font-mono text-xs"
                            value={empPenCfg.fixedContribution}
                            onChange={(e) =>
                              patchEmpPen({ fixedContribution: Math.max(0, Number(e.target.value) || 0) })
                            }
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <Label className="text-xs">Employer Rate (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step="0.5"
                            className="h-9 font-mono text-xs"
                            value={empPenCfg.employerRate}
                            onChange={(e) =>
                              patchEmpPen({ employerRate: Math.max(0, Number(e.target.value) || 0) })
                            }
                          />
                        </div>
                      )}

                      <div className="space-y-1">
                        <Label className="text-xs">Max Contribution Cap ({currencyCode})</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          value={empPenCfg.maxContributionSalary ?? ''}
                          onChange={(e) =>
                            patchEmpPen({
                              maxContributionSalary: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                        />
                      </div>
                    </div>
                  </section>
                )}

                {/* Effective Dates, Precision & Rounding */}
                <section className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <h3 className="text-xs font-semibold text-foreground">
                    Effective Window &amp; Rounding
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Effective From *</Label>
                      <Input
                        type="date"
                        className="h-9 text-xs"
                        value={effectiveFrom}
                        onChange={(e) => {
                          setEffectiveFrom(e.target.value);
                          setIsDirty(true);
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Effective To</Label>
                      <Input
                        type="date"
                        className="h-9 text-xs"
                        value={effectiveTo}
                        onChange={(e) => {
                          setEffectiveTo(e.target.value);
                          setIsDirty(true);
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Decimal Precision</Label>
                      <Input
                        type="number"
                        min={0}
                        max={4}
                        className="h-9 font-mono text-xs"
                        value={precision}
                        onChange={(e) => {
                          setPrecision(Math.max(0, Math.min(4, Number(e.target.value) || 0)));
                          setIsDirty(true);
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Rounding Strategy</Label>
                      <Select
                        value={rounding}
                        onValueChange={(v) => {
                          setRounding(v);
                          setIsDirty(true);
                        }}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ROUNDING_OPTIONS.map((r) => (
                            <SelectItem key={r.value} value={r.value} className="text-xs">
                              {r.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-xs text-muted-foreground">
                    <strong className="text-emerald-400">Active Rule:</strong> {readableSummary}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 2: FORMULA BUILDER */}
            {activeTab === 'formula' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Build Statutory Calculation Formula
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Guided Mode generates validated Global Payroll AST automatically; Advanced AST Mode is optional.
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-border/80 bg-muted/30 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => handleFormulaModeSwitch('guided')}
                      disabled={kind === 'custom'}
                      className={cn(
                        'rounded-md px-2.5 py-1 font-medium transition-colors',
                        formulaEditMode === 'guided'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-muted-foreground hover:text-foreground disabled:opacity-40',
                      )}
                    >
                      <Sparkles className="mr-1 inline h-3 w-3" />
                      Guided Mode
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormulaModeSwitch('advanced')}
                      className={cn(
                        'rounded-md px-2.5 py-1 font-medium transition-colors',
                        formulaEditMode === 'advanced'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <Code2 className="mr-1 inline h-3 w-3" />
                      Advanced AST
                    </button>
                  </div>
                </div>

                {guidedWarning && (
                  <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                    <p>{guidedWarning}</p>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => setGuidedWarning(null)}
                      >
                        Stay in Advanced AST
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        className="h-7 text-xs"
                        onClick={() => {
                          setAst(
                            kind === 'eosb'
                              ? buildUaeEosbFormulaAst(eosbCfg)
                              : kind === 'gpssa'
                                ? buildGpssaEmployeeAst(gpssaCfg)
                                : buildUaeEmployerPensionFormulaAst(empPenCfg),
                          );
                          setGuidedWarning(null);
                          setFormulaEditMode('guided');
                          setIsDirty(true);
                        }}
                      >
                        Replace with Guided Formula
                      </Button>
                    </div>
                  </div>
                )}

                {formulaEditMode === 'guided' ? (
                  kind === 'eosb' ? (
                    <UaeEosbGuidedFormulaCards
                      cfg={eosbCfg}
                      onPatch={patchEosb}
                      currencyCode={currencyCode}
                      readableSummary={readableSummary}
                    />
                  ) : kind === 'gpssa' ? (
                    <UaeGpssaGuidedFormulaCards
                      cfg={gpssaCfg}
                      onPatchConfig={patchGpssa}
                      onPatchScheme={patchGpssaScheme}
                      currencyCode={currencyCode}
                    />
                  ) : (
                    <div className="rounded-xl border border-border/70 bg-muted/15 p-3 text-xs text-muted-foreground">
                      <p className="font-semibold text-foreground">
                        Guided Statutory Formula Active ({activeFormulaCode})
                      </p>
                      <p className="mt-1 leading-relaxed">{readableSummary}</p>
                      <p className="mt-2 text-[11px]">
                        Adjust statutory parameters in the <strong>Configuration</strong> tab, or switch to{' '}
                        <strong>Advanced AST</strong> to customize individual AST nodes.
                      </p>
                    </div>
                  )
                ) : (
                  <AstNodeEditor
                    label="Statutory Formula AST Expression"
                    node={ast}
                    onChange={(next) => {
                      setAst(next);
                      setIsDirty(true);
                    }}
                  />
                )}

                {/* Emerald Formula Preview Card */}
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
                        if (expressionPreview && navigator.clipboard) {
                          void navigator.clipboard.writeText(expressionPreview);
                          setCopiedPreview(true);
                          setTimeout(() => setCopiedPreview(false), 1800);
                        }
                      }}
                    >
                      {copiedPreview ? (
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

                  <div className="overflow-x-auto rounded-lg border border-emerald-500/20 bg-slate-950/90 px-3 py-2.5 font-mono text-xs text-emerald-400">
                    {expressionPreview || '—'}
                  </div>

                  <p className="text-xs leading-relaxed text-muted-foreground">{readableSummary}</p>

                  <button
                    type="button"
                    onClick={() => setShowTechnicalAst((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                  >
                    {showTechnicalAst ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                    Technical AST JSON
                  </button>
                  {showTechnicalAst && (
                    <pre className="max-h-40 overflow-auto rounded-lg border border-border/60 bg-slate-950 p-2 font-mono text-[10px] text-slate-300">
                      {serializeAst(ast)}
                    </pre>
                  )}
                </div>

                {/* 4-Button Quick-Access Bar */}
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setHelperPanel((p) => (p === 'variables' ? null : 'variables'))}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors',
                      helperPanel === 'variables'
                        ? 'border-amber-400 bg-amber-400/15 text-amber-700 dark:text-amber-300'
                        : 'border-border/70 bg-muted/15 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Variables
                  </button>
                  <button
                    type="button"
                    onClick={() => setHelperPanel((p) => (p === 'functions' ? null : 'functions'))}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors',
                      helperPanel === 'functions'
                        ? 'border-amber-400 bg-amber-400/15 text-amber-700 dark:text-amber-300'
                        : 'border-border/70 bg-muted/15 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    fx Functions
                  </button>
                  <button
                    type="button"
                    onClick={() => setHelperPanel((p) => (p === 'operators' ? null : 'operators'))}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors',
                      helperPanel === 'operators'
                        ? 'border-amber-400 bg-amber-400/15 text-amber-700 dark:text-amber-300'
                        : 'border-border/70 bg-muted/15 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    + Operators
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleValidate()}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-2 text-xs font-medium text-emerald-400 hover:bg-emerald-500/20"
                  >
                    Validate
                  </button>
                </div>

                {helperPanel === 'variables' && (
                  <div className="max-h-36 overflow-y-auto rounded-lg border border-border/70 bg-muted/15 p-2.5 text-[11px]">
                    <div className="flex flex-wrap gap-1.5">
                      {variables.slice(0, 30).map((v) => (
                        <Badge key={v.code} variant="outline" className="font-mono text-[10px]">
                          {v.code}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {helperPanel === 'functions' && (
                  <div className="max-h-36 overflow-y-auto rounded-lg border border-border/70 bg-muted/15 p-2.5 text-[11px]">
                    <div className="flex flex-wrap gap-1.5">
                      {functions.map((f) => (
                        <Badge key={f.name} variant="outline" className="font-mono text-[10px]">
                          {f.name}()
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {helperPanel === 'operators' && (
                  <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border/70 bg-muted/15 p-2.5 text-[11px]">
                    {['+', '-', '*', '/', '>=', '<=', '==', 'IF / THEN / ELSE'].map((op) => (
                      <Badge key={op} variant="outline" className="font-mono text-[10px]">
                        {op}
                      </Badge>
                    ))}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="ml-auto h-6 text-[11px]"
                      onClick={() => {
                        setAst(createEmptyConditional());
                        setFormulaEditMode('advanced');
                        setIsDirty(true);
                      }}
                    >
                      Insert Conditional
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: ELIGIBILITY */}
            {activeTab === 'eligibility' && (
              <div className="space-y-3.5">
                {kind === 'eosb' && (
                  <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Minimum Eligible Service (Years)</Label>
                      <Input
                        type="number"
                        min={0}
                        step="0.5"
                        className="h-9 font-mono text-xs"
                        value={eosbCfg.minEligibleServiceYears}
                        onChange={(e) =>
                          patchEosb({
                            minEligibleServiceYears: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                      />
                    </div>
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                      <span>Exclude Unpaid Absence Days from Service</span>
                      <Switch
                        checked={eosbCfg.excludeUnpaidAbsence}
                        onCheckedChange={(checked) => patchEosb({ excludeUnpaidAbsence: checked })}
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                      <span>Support Voluntary Alternative Savings Scheme</span>
                      <Switch
                        checked={eosbCfg.supportsAlternativeSavingsScheme}
                        onCheckedChange={(checked) =>
                          patchEosb({ supportsAlternativeSavingsScheme: checked })
                        }
                      />
                    </label>
                  </div>
                )}

                {kind === 'gpssa' && (
                  <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Eligible Nationalities</Label>
                      <Input
                        className="h-9 font-mono text-xs"
                        value={gpssaCfg.eligibleNationalities.join(', ')}
                        readOnly
                      />
                      <p className="text-[11px] text-muted-foreground">
                        GPSSA applies strictly to UAE Nationals (AE). Expatriates are excluded.
                      </p>
                    </div>
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                      <span>Private Sector Applicable</span>
                      <Switch
                        checked={gpssaCfg.privateSectorApplicable}
                        onCheckedChange={(checked) =>
                          patchGpssa({ privateSectorApplicable: checked })
                        }
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                      <span>Requires GPSSA Registration</span>
                      <Switch
                        checked={gpssaCfg.requiresRegistration}
                        onCheckedChange={(checked) => patchGpssa({ requiresRegistration: checked })}
                      />
                    </label>
                  </div>
                )}

                {kind === 'employer_pension' && (
                  <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Employee Category</Label>
                      <Select
                        value={empPenCfg.employeeCategory}
                        onValueChange={(v) =>
                          patchEmpPen({ employeeCategory: v as EmployerPensionEmployeeCategory })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {EMPLOYER_PENSION_CATEGORIES.map((c) => (
                            <SelectItem key={c.value} value={c.value} className="text-xs">
                              {c.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                      <span>Exclude GPSSA-Covered UAE Nationals</span>
                      <Switch
                        checked={empPenCfg.excludeGpssaCovered}
                        onCheckedChange={(checked) => patchEmpPen({ excludeGpssaCovered: checked })}
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                      <span>Prevent Duplicate with GPSSA Employer Share</span>
                      <Switch
                        checked={empPenCfg.preventDuplicateWithGpssaEmployer}
                        onCheckedChange={(checked) =>
                          patchEmpPen({ preventDuplicateWithGpssaEmployer: checked })
                        }
                      />
                    </label>
                  </div>
                )}

                <div className="rounded-lg border border-border/70 bg-muted/15 px-3 py-2 text-[11px] text-muted-foreground">
                  <ShieldCheck className="mr-1.5 inline h-3.5 w-3.5 text-amber-400" />
                  Effective Window:{' '}
                  <strong className="text-foreground">{effectiveFrom || 'Immediate'}</strong>
                  {effectiveTo ? ` to ${effectiveTo}` : ' (Open-ended)'}.
                </div>
              </div>
            )}

            {/* TAB 4: TEST & PREVIEW */}
            {activeTab === 'test' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">Test &amp; Preview (Backend Evaluator)</h3>
                    <p className="text-xs text-muted-foreground">
                      Executed live via <code className="font-mono">POST /formulas/test-run</code>.
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    Sample Values Only
                  </Badge>
                </div>

                <div className="space-y-3 rounded-lg border border-border/80 bg-muted/15 p-3">
                  {kind === 'eosb' ? (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <div className="space-y-1">
                        <Label className="text-[11px]">Basic Salary ({currencyCode})</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-8 font-mono text-xs"
                          value={testBasicSalary}
                          onChange={(e) => setTestBasicSalary(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Service Years</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-8 font-mono text-xs"
                          value={testServiceYears}
                          onChange={(e) => setTestServiceYears(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Additional Months</Label>
                        <Input
                          type="number"
                          min={0}
                          max={11}
                          className="h-8 font-mono text-xs"
                          value={testServiceMonths}
                          onChange={(e) => setTestServiceMonths(e.target.value)}
                        />
                      </div>
                    </div>
                  ) : kind === 'gpssa' || kind === 'employer_pension' ? (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-[11px]">
                          Pensionable / Basic Salary ({currencyCode})
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-8 font-mono text-xs"
                          value={testBasicSalary}
                          onChange={(e) => setTestBasicSalary(e.target.value)}
                        />
                      </div>
                      <div className="flex items-end pb-1">
                        <label className="flex cursor-pointer items-center gap-2 text-xs">
                          <Switch
                            checked={testIsUaeNational}
                            onCheckedChange={setTestIsUaeNational}
                          />
                          <span>UAE National (AE)</span>
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {(usedVars.length > 0 ? usedVars : ['Salary.Basic']).map((v) => (
                        <div key={v} className="space-y-1">
                          <Label className="font-mono text-[11px]">{v}</Label>
                          <Input
                            type="number"
                            className="h-8 font-mono text-xs"
                            value={testCustomInputs[v] ?? '20000'}
                            onChange={(e) =>
                              setTestCustomInputs((prev) => ({ ...prev, [v]: e.target.value }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Button
                  type="button"
                  className="w-full bg-amber-400 font-semibold text-slate-950 hover:bg-amber-300"
                  disabled={busy}
                  onClick={() => void handleTestRun()}
                >
                  <Calculator className="mr-2 h-4 w-4" />
                  {testRunFormula.isPending ? 'Evaluating on Server…' : 'Calculate'}
                </Button>

                {kind === 'eosb' && (
                  <UaeEosbTestBreakdownPanel
                    joiningDate={testJoiningDate}
                    terminationDate={testTerminationDate}
                    onJoiningDateChange={setTestJoiningDate}
                    onTerminationDateChange={setTestTerminationDate}
                    onApplyComputedDates={(y, m) => {
                      setTestServiceYears(String(y));
                      setTestServiceMonths(String(m));
                    }}
                    eligibleFlag={testEosbEligible}
                    duplicateFlag={testEosbDuplicate}
                    onEligibleChange={setTestEosbEligible}
                    onDuplicateChange={setTestEosbDuplicate}
                    breakdown={testResult?.breakdown?.eosbBreakdown ?? null}
                    currencyCode={currencyCode}
                  />
                )}

                {kind === 'gpssa' && (
                  <UaeGpssaTestBreakdownPanel
                    registered={testGpssaRegistered}
                    duplicateFlag={testGpssaDuplicate}
                    onRegisteredChange={setTestGpssaRegistered}
                    onDuplicateChange={setTestGpssaDuplicate}
                    breakdown={testResult?.breakdown?.gpssaBreakdown ?? null}
                    currencyCode={currencyCode}
                  />
                )}

                {testResult && (
                  <div className="space-y-3">
                    <div
                      className={cn(
                        'rounded-xl border p-3.5',
                        testResult.success
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-destructive/40 bg-destructive/10',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" />
                            Calculation Result
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {activeRuleName} ·{' '}
                            {kind === 'eosb' || kind === 'employer_pension'
                              ? 'Employer Liability (0 Employee Net Pay Impact)'
                              : 'Statutory Contribution'}{' '}
                            ({displayVersion})
                          </p>
                        </div>
                        <p className="font-mono text-xl font-bold text-emerald-400">
                          {formatMoney(testResult.result, currencyCode)}
                        </p>
                      </div>
                    </div>

                    {kind !== 'gpssa' && gpssaPreview && (
                      <div className="grid grid-cols-3 gap-2 rounded-xl border border-border/80 bg-muted/15 p-3 text-xs">
                        <div>
                          <p className="text-[11px] text-muted-foreground">Employee Share</p>
                          <p className="font-mono font-semibold text-foreground">
                            {formatMoney(gpssaPreview.employeeContribution, currencyCode)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Employer Share</p>
                          <p className="font-mono font-semibold text-foreground">
                            {formatMoney(gpssaPreview.employerContribution, currencyCode)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Gov Support</p>
                          <p className="font-mono font-semibold text-emerald-400">
                            {formatMoney(gpssaPreview.governmentSupport, currencyCode)}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl border border-border/80 bg-muted/15">
                      <button
                        type="button"
                        onClick={() => setBreakdownOpen((v) => !v)}
                        className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold"
                      >
                        <span>Calculation Breakdown &amp; Trace</span>
                        {breakdownOpen ? (
                          <ChevronUp className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </button>
                      {breakdownOpen && (
                        <div className="space-y-2 border-t border-border/70 px-3.5 py-3 text-xs">
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {testResult.expressionPreview || expressionPreview}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Steps: {testResult.steps} · AST Depth: {testResult.depth} · Result:{' '}
                            <strong className="text-foreground">
                              {formatMoney(testResult.result, currencyCode)}
                            </strong>
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-muted/20 px-4 py-2.5">
            <Button type="button" variant="ghost" size="sm" className="h-8 text-xs" onClick={onClose}>
              Cancel
            </Button>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                disabled={busy}
                onClick={() => void handleSaveDraft('Draft')}
              >
                <Save className="mr-1.5 h-3.5 w-3.5" />
                Save as Draft
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                disabled={busy}
                onClick={() => void handleValidate()}
              >
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                Validate
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                disabled={busy}
                onClick={() => {
                  setActiveTab('test');
                  void handleTestRun();
                }}
              >
                <Play className="mr-1.5 h-3.5 w-3.5" />
                Test Run
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-500"
                disabled={busy}
                onClick={() => void handleSaveDraft('Active')}
              >
                <Save className="mr-1.5 h-3.5 w-3.5" />
                Save
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={publishConfirmOpen} onOpenChange={setPublishConfirmOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-base">Publish Statutory Formula?</DialogTitle>
            <DialogDescription className="text-xs">
              Publishing <strong>{activeRuleName}</strong> ({activeFormulaCode}) locks the current
              version as immutable. Any future edits will automatically create a new Draft version.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPublishConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              className="bg-emerald-600 text-white hover:bg-emerald-500"
              onClick={() => void handleConfirmPublish()}
            >
              Confirm Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
