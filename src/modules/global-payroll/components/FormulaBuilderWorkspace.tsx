import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Code2,
  FlaskConical,
  Landmark,
  Layers,
  MinusCircle,
  Plus,
  PlusCircle,
  Save,
  Send,
  Sigma,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  FormulaAstNode,
  FormulaTestRunResult,
  GlobalPayrollFormulaValidation,
  GlobalPayrollFormulaVariable,
} from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  useCreateFormulaVersion,
  useFormulaFunctions,
  useFormulaVariables,
  useGlobalPayrollComponents,
  useGlobalPayrollFormula,
  useGlobalPayrollFormulas,
  useGlobalPayrollStatutoryRules,
  usePublishFormula,
  useSaveGlobalPayrollFormula,
  useSeedUaeFormulas,
  useTestRunFormula,
  useValidateFormula,
} from '../hooks/useGlobalPayroll';
import { templateStatusTone } from '../utils/status';
import {
  FORMULA_TYPES,
  GUIDED_TEMPLATE_TYPES,
  OPERATOR_TOOLBAR,
  ROUNDING_OPTIONS,
  STATUTORY_OWNED_COMPONENT_CODES,
  VARIABLE_GROUP_ORDER,
  collectVariables,
  createBalanceTemplate,
  createCapFloorTemplate,
  createDirectInputTemplate,
  createEmptyConditional,
  createFixedAmountTemplate,
  createIndiaEmployeeEsiTemplate,
  createIndiaEmployeePfTemplate,
  createIndiaEmployeePtTemplate,
  createIndiaEmployeeTdsTemplate,
  createPercentageTemplate,
  createUaeEosbTemplate,
  hydrateGuidedFromAst,
  parseAst,
  previewAst,
  serializeAst,
  type GuidedTemplateType,
} from '../utils/formulaAst';
import { AstNodeEditor } from './formula-builder/AstNodeEditor';
import {
  FormulaAuditHistoryPanel,
  FormulaVersionHistoryPanel,
} from './formula-builder/FormulaHistoryPanels';
import { UaeDeductionsGuidedWorkspace } from './formula-builder/UaeDeductionsGuidedWorkspace';
import { UaeEosbGuidedWorkspace } from './formula-builder/UaeEosbGuidedWorkspace';
import { WorkspaceModuleHeader } from './workspace/WorkspaceModuleHeader';

type Props = {
  countryCode?: string;
  currencyCode?: string;
  compact?: boolean;
  /** When set (e.g. from Global Components), pre-select that component target and load its formula. */
  initialComponentCode?: string | null;
  /** When set (from Statutory Rules), pre-select that statutory rule target and load its formula. */
  initialStatutoryRuleCode?: string | null;
};

type TargetType = 'Component' | 'Statutory';

type Draft = {
  id?: string;
  code: string;
  name: string;
  formulaType: string;
  mappedComponentCode: string;
  countryCode: string;
  currencyCode: string;
  returnType: string;
  precision: number;
  rounding: string;
  effectiveFrom: string;
  effectiveTo: string;
  notes: string;
  status: string;
};

type GuidedState = {
  template: GuidedTemplateType;
  percent: string;
  baseVariable: string;
  fixedAmount: string;
  directInputVar: string;
  balanceBase: string;
  balanceParts: string;
  capValueVar: string;
  capFloor: string;
  capCeiling: string;
};

const DEFAULT_DRAFT = (country = 'IN', currency = 'INR'): Draft => ({
  code: '',
  name: '',
  formulaType: 'Percentage',
  mappedComponentCode: '',
  countryCode: country,
  currencyCode: currency,
  returnType: 'Decimal',
  precision: 2,
  rounding: 'HalfUp',
  effectiveFrom: '',
  effectiveTo: '',
  notes: '',
  status: 'Draft',
});

const DEFAULT_GUIDED: GuidedState = {
  template: 'Percentage',
  percent: '50',
  baseVariable: 'Salary.Basic',
  fixedAmount: '0',
  directInputVar: 'Salary.TransportAllowance',
  balanceBase: 'Salary.MonthlyGross',
  balanceParts: 'Component.BASIC, Component.HOUSING, Component.TRANSPORT',
  capValueVar: 'Salary.Gross',
  capFloor: '5000',
  capCeiling: '25000',
};

function displayGroupName(group: string): string {
  if (group === 'Config') return 'Configuration';
  if (group === 'Rates') return 'Salary';
  if (group === 'Variable') return 'Employee';
  if (group === 'Period' || group === 'Historical') return 'Configuration';
  return group;
}

function suggestFormulaMeta(code: string, name: string) {
  const safe = code.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  return {
    code: safe ? `${safe}_CALC` : '',
    name: name.trim() ? `${name.trim()} Formula` : '',
  };
}

const GUIDED_TARGET_TYPE_OPTIONS = [
  { value: 'Fixed Earnings', label: 'Fixed Earnings', icon: Layers },
  { value: 'Variable Earnings', label: 'Variable Earnings', icon: BarChart3 },
  { value: 'Additional Earnings', label: 'Additional Earnings', icon: PlusCircle },
  { value: 'Employee Deductions', label: 'Employee Deductions', icon: MinusCircle },
  { value: 'Statutory', label: 'Statutory', icon: Landmark },
  { value: 'Employee Liabilities', label: 'Employee Liabilities', icon: Users },
] as const;

const INDIA_GUIDED_TARGET_TYPE_OPTIONS = [
  { value: 'Earnings', label: 'Earnings', icon: Layers },
  { value: 'Employee Deductions', label: 'Deduction', icon: MinusCircle },
  { value: 'Employer Contributions', label: 'Employer Contribution', icon: Users },
  { value: 'Statutory', label: 'Statutory Rules', icon: Landmark },
] as const;

export function FormulaBuilderWorkspace({
  countryCode = 'IN',
  currencyCode = 'INR',
  compact = false,
  initialComponentCode = null,
  initialStatutoryRuleCode = null,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(() => DEFAULT_DRAFT(countryCode, currencyCode));
  const [ast, setAst] = useState<FormulaAstNode | null>(() =>
    createPercentageTemplate('Salary.Basic', 0.5),
  );
  const [targetType, setTargetType] = useState<TargetType>(() =>
    initialStatutoryRuleCode?.trim() ? 'Statutory' : 'Component',
  );
  const [targetId, setTargetId] = useState('');
  const [editorMode, setEditorMode] = useState<'guided' | 'advanced'>('guided');
  const [guided, setGuided] = useState<GuidedState>(DEFAULT_GUIDED);
  const [leftTab, setLeftTab] = useState('variables');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [validation, setValidation] = useState<GlobalPayrollFormulaValidation | null>(null);
  const [testInputs, setTestInputs] = useState<Record<string, string>>({
    'Salary.Basic': '40000',
    'Salary.Base': '80000',
  });
  const [testResult, setTestResult] = useState<FormulaTestRunResult | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [initialTargetApplied, setInitialTargetApplied] = useState(false);
  const lastLoadedFormulaKeyRef = useRef<string | null>(null);
  // Guided is always the default; Advanced is opt-in via the right-corner toggle.
  const [workspaceMode, setWorkspaceMode] = useState<'guided' | 'legacy'>('guided');
  const [guidedRuleCode, setGuidedRuleCode] = useState<string>(() =>
    initialStatutoryRuleCode?.trim() || ((countryCode || '').toUpperCase() === 'AE' ? 'UAE-EOSB' : ''),
  );
  const [guidedSelectedComponentCode, setGuidedSelectedComponentCode] = useState<string | null>(
    () => initialComponentCode?.trim() || null,
  );
  const [guidedTargetCategory, setGuidedTargetCategory] = useState<string>(() =>
    (countryCode || '').toUpperCase() === 'IN' ? 'Earnings' : 'Fixed Earnings',
  );
  const isIndiaCountry = (draft.countryCode || countryCode || '').toUpperCase() === 'IN';
  const guidedTargetOptions = isIndiaCountry
    ? INDIA_GUIDED_TARGET_TYPE_OPTIONS
    : GUIDED_TARGET_TYPE_OPTIONS;

  useEffect(() => {
    const valid = guidedTargetOptions.some((o) => o.value === guidedTargetCategory);
    if (!valid) {
      setGuidedTargetCategory(isIndiaCountry ? 'Earnings' : 'Fixed Earnings');
    }
  }, [isIndiaCountry, guidedTargetOptions, guidedTargetCategory]);
  const [guidedDirty, setGuidedDirty] = useState(false);
  const [pendingWorkspaceSwitch, setPendingWorkspaceSwitch] = useState<'guided' | 'legacy' | null>(
    null,
  );

  const formulas = useGlobalPayrollFormulas({ countryCode });
  const formulaDetail = useGlobalPayrollFormula(selectedId);
  const variables = useFormulaVariables(countryCode);
  const functions = useFormulaFunctions();
  const components = useGlobalPayrollComponents({ countryCode });
  const statutoryRules = useGlobalPayrollStatutoryRules({ countryCode });
  const saveFormula = useSaveGlobalPayrollFormula();
  const createVersion = useCreateFormulaVersion();
  const validateFormula = useValidateFormula();
  const publishFormula = usePublishFormula();
  const seedUaeFormulas = useSeedUaeFormulas();
  const testRun = useTestRunFormula();

  const isPublishedLocked = draft.status === 'Published';

  useEffect(() => {
    setDraft((prev) => ({
      ...prev,
      countryCode: countryCode || prev.countryCode,
      currencyCode: currencyCode || prev.currencyCode,
    }));
  }, [countryCode, currencyCode]);

  function syncAstFromGuided(next: GuidedState) {
    if (next.template === 'Advanced' || next.template === 'Conditional') {
      return;
    }
    if (next.template === 'Percentage') {
      const pct = Math.max(0, Number(next.percent) || 0) / 100;
      setAst(createPercentageTemplate(next.baseVariable || 'Salary.Basic', pct));
      setDraft((d) => ({ ...d, formulaType: 'Percentage' }));
      return;
    }
    if (next.template === 'Fixed') {
      setAst(createFixedAmountTemplate(Number(next.fixedAmount) || 0));
      setDraft((d) => ({ ...d, formulaType: 'Fixed' }));
      return;
    }
    if (next.template === 'DirectInput') {
      setAst(createDirectInputTemplate(next.directInputVar || 'Salary.TransportAllowance'));
      setDraft((d) => ({ ...d, formulaType: 'DirectInput' }));
      return;
    }
    if (next.template === 'Balance') {
      const parts = next.balanceParts
        .split(/[,;\s]+/)
        .map((p) => p.trim())
        .filter(Boolean);
      setAst(createBalanceTemplate(next.balanceBase || 'Salary.MonthlyGross', parts));
      setDraft((d) => ({ ...d, formulaType: 'Balance' }));
      return;
    }
    if (next.template === 'CapFloor') {
      setAst(
        createCapFloorTemplate(
          next.capValueVar || 'Salary.Gross',
          Number(next.capFloor) || 0,
          Number(next.capCeiling) || 0,
        ),
      );
      setDraft((d) => ({ ...d, formulaType: 'CapFloor' }));
    }
  }

  function updateGuided(patch: Partial<GuidedState>) {
    setGuided((prev) => {
      const next = { ...prev, ...patch };
      syncAstFromGuided(next);
      return next;
    });
  }

  useEffect(() => {
    const detail = formulaDetail.data;
    if (!detail || detail.id !== selectedId) return;

    const mapped = detail.mappedComponentCode ?? '';
    const matchComponent = (components.data ?? []).find((c) => c.code === mapped);
    const matchRule = (statutoryRules.data ?? []).find((r) => r.code === mapped);
    if (matchRule) {
      setTargetType('Statutory');
      setTargetId(matchRule.id);
    } else if (matchComponent) {
      setTargetType('Component');
      setTargetId(matchComponent.id);
    }

    const loadKey = `${detail.id}:${detail.currentVersion?.id ?? ''}:${detail.status}:${detail.modifiedDate ?? ''}:${detail.currentVersion?.astJson ?? ''}`;
    if (lastLoadedFormulaKeyRef.current === loadKey) return;
    lastLoadedFormulaKeyRef.current = loadKey;

    setDraft({
      id: detail.id,
      code: detail.code,
      name: detail.name,
      formulaType: detail.formulaType,
      mappedComponentCode: detail.mappedComponentCode ?? '',
      countryCode: detail.countryCode,
      currencyCode: detail.currencyCode,
      returnType: detail.currentVersion?.returnType ?? 'Decimal',
      precision: detail.currentVersion?.precision ?? 2,
      rounding: detail.currentVersion?.rounding ?? 'HalfUp',
      effectiveFrom: detail.currentVersion?.effectiveFrom?.slice(0, 10) ?? '',
      effectiveTo: detail.currentVersion?.effectiveTo?.slice(0, 10) ?? '',
      notes: detail.currentVersion?.notes ?? '',
      status: detail.status,
    });
    const loaded = parseAst(detail.currentVersion?.astJson);
    if (loaded) setAst(loaded);

    if (detail.countryCode.toUpperCase() === 'AE' && loaded) {
      const uaeDefaults: Record<string, string> = {
        'Salary.MonthlyGross': '80000',
        'Salary.LastMonthlyWage': '80000',
        'Salary.Basic': '40000',
        'Salary.Base': '80000',
        'Salary.Gross': '80000',
        'Salary.TransportAllowance': '5000',
        'Component.BASIC': '40000',
        'Component.HOUSING': '20000',
        'Component.TRANSPORT': '5000',
        'Component.OTHER': '15000',
        'Input.ApprovedAdvanceInstalment': '2000',
        'Input.OutstandingAdvanceBalance': '10000',
        'Input.ApprovedSalesAmount': '100000',
        'Config.CommissionRate': '5',
        'Input.ApprovedVariablePay': '3000',
        'Input.ApprovedClaimAmount': '1800',
        'Config.ClaimLimit': '3000',
        'Input.ApprovedOvertimeHours': '10',
        'Config.NormalHoursPerDay': '8',
        'Config.OvertimeMultiplier': '1.25',
        'Input.EligibleUnusedLeaveDays': '5',
        'Input.ApprovedEMI': '5000',
        'Input.OutstandingLoanBalance': '60000',
        'Input.ApprovedFineAmount': '1000',
        'Config.MonthlyFineLimit': '4000',
        'Config.FineLimit': '4000',
        'Input.ApprovedDamageRecovery': '20000',
        'Input.ApprovedRecovery': '20000',
        'Config.MonthlyDamageLimit': '13333.33',
        'Input.ApprovedWithheldAmount': '5000',
        'Input.UnservedNoticeDays': '30',
        'Input.ApprovedUnpaidDays': '2',
        'Config.PayrollDivisor': '30',
        'Input.EligibleMedicalBill': '2000',
        'Input.CopayPercentage': '20',
        'Config.EmployeeCopayLimit': '1000',
        'Input.ApprovedCopay': '400',
        'Config.EmployeePlanLimit': '1000',
        // UAE Statutory & Employer Liability sample defaults for Formula Builder test runs
        'Salary.ContributionAccountSalary': '80000',
        'Config.GPSSA.WageFloor': '3000',
        'Config.GPSSA.WageCeiling': '70000',
        'Config.GPSSA.EmployeeRate': '11',
        'Config.GPSSA.EmployerRate': '15',
        'Config.GPSSA.GovernmentSupportRate': '2.5',
        'Config.GPSSA.GovernmentSupportMaxSalary': '20000',
        'Config.GPSSA.GovernmentSupportEligible': '1',
        'Config.GPSSA.ContributionSalary': '70000',
        'Config.GCC.WageCeiling': '45000',
        'Config.GCC.EmployeeRate': '9',
        'Config.GCC.EmployerRate': '11',
        'Input.IloePayrollDeductionAuthorized': '1',
        'Config.ILOE.CategoryAThreshold': '16000',
        'Config.ILOE.CategoryAPremium': '5',
        'Config.ILOE.CategoryBPremium': '10',
        'Config.ILOE.VatRate': '5',
        'Config.Pension.WageFloor': '3000',
        'Config.Pension.WageCeiling': '70000',
        'Config.Pension.EmployerRate': '15',
        'Employee.ServiceDays': '1825',
        'Employee.UnpaidAbsenceDays': '0',
        'Employee.EligibleServiceYears': '5',
        'Payroll.TerminationDate': '20260430',
        'Input.EligibleServiceYears': '5',
      };
      const vars = collectVariables(loaded);
      const seededInputs: Record<string, string> = {};
      for (const v of vars) {
        if (uaeDefaults[v] !== undefined) seededInputs[v] = uaeDefaults[v];
      }
      if (Object.keys(seededInputs).length > 0) {
        setTestInputs((prev) => ({ ...prev, ...seededInputs }));
      }
    }

    const hydrated = hydrateGuidedFromAst(loaded, detail.formulaType);
    if (hydrated.mode === 'guided') {
      setGuided((prev) => ({
        ...prev,
        template: hydrated.template,
        ...(hydrated.template === 'Percentage'
          ? { baseVariable: hydrated.baseVariable, percent: hydrated.percent }
          : {}),
        ...(hydrated.template === 'Fixed' ? { fixedAmount: hydrated.fixedAmount } : {}),
        ...(hydrated.template === 'DirectInput'
          ? { directInputVar: hydrated.directInputVar }
          : {}),
        ...(hydrated.template === 'Balance'
          ? { balanceBase: hydrated.balanceBase, balanceParts: hydrated.balanceParts }
          : {}),
      }));
      setEditorMode('guided');
    } else {
      setGuided((prev) => ({ ...prev, template: 'Advanced' }));
      setEditorMode('advanced');
    }
    setMessage(`Loaded ${detail.code} (${detail.status}).`);
  }, [formulaDetail.data, selectedId, components.data, statutoryRules.data]);

  const componentOptions = useMemo(
    () =>
      [...(components.data ?? [])]
        .filter((c) => !STATUTORY_OWNED_COMPONENT_CODES.has(c.code.toUpperCase()))
        .sort((a, b) => a.code.localeCompare(b.code)),
    [components.data],
  );

  const statutoryOptions = useMemo(
    () =>
      [...(statutoryRules.data ?? [])].sort((a, b) => a.code.localeCompare(b.code)),
    [statutoryRules.data],
  );

  const groupedVariables = useMemo(() => {
    const groups = new Map<string, GlobalPayrollFormulaVariable[]>();
    for (const v of variables.data ?? []) {
      const display = displayGroupName(v.group === 'Components' ? 'Components' : v.group);
      const list = groups.get(display) ?? [];
      list.push(v);
      groups.set(display, list);
    }
    // Fallback: inject Component.* when API catalog has not yet returned them.
    if (!groups.has('Components') || (groups.get('Components')?.length ?? 0) === 0) {
      const componentVars: GlobalPayrollFormulaVariable[] = (components.data ?? []).map((c) => ({
        code: `Component.${c.code}`,
        label: c.name,
        group: 'Components',
        dataType: 'Number',
        description: `${c.category} component`,
      }));
      if (componentVars.length) groups.set('Components', componentVars);
    }

    const ordered: [string, GlobalPayrollFormulaVariable[]][] = [];
    for (const name of VARIABLE_GROUP_ORDER) {
      const items = groups.get(name);
      if (items?.length) ordered.push([name, items]);
    }
    for (const [name, items] of groups) {
      if (!VARIABLE_GROUP_ORDER.includes(name as (typeof VARIABLE_GROUP_ORDER)[number])) {
        ordered.push([name, items]);
      }
    }
    return ordered;
  }, [variables.data, components.data]);

  const expressionPreview = previewAst(ast);
  const usedVars = collectVariables(ast);

  const duplicateWarning = useMemo(() => {
    const code = draft.code.trim().toUpperCase();
    if (!code) return null;
    const hit = (formulas.data ?? []).find(
      (f) => f.code.toUpperCase() === code && f.id !== draft.id,
    );
    return hit ? `Formula code ${hit.code} already exists.` : null;
  }, [draft.code, draft.id, formulas.data]);

  // Block only when targeting a statutory-owned *Global Component* (duplicate of adapter calc).
  // Statutory Rule targets (PF-IN, ESI-IN, …) are the supported Formula Builder path.
  const statutoryTargetWarning = useMemo(() => {
    if (targetType !== 'Component') return null;
    const mapped = draft.mappedComponentCode.trim().toUpperCase();
    if (!STATUTORY_OWNED_COMPONENT_CODES.has(mapped)) return null;
    return `Component '${mapped}' is calculated by Statutory Rules. Open Formula Builder from Statutory Rules (e.g. PF-IN) instead.`;
  }, [targetType, draft.mappedComponentCode]);

  const statutoryBlocked = Boolean(statutoryTargetWarning);

  const dependencies = formulaDetail.data?.dependencies ?? [];

  function applyTarget(nextType: TargetType, nextTargetId: string, opts?: { loadExisting?: boolean }) {
    setTargetType(nextType);
    setTargetId(nextTargetId);
    if (!nextTargetId) return;

    if (nextType === 'Component') {
      const component = componentOptions.find((c) => c.id === nextTargetId);
      if (!component) return;
      const meta = suggestFormulaMeta(component.code, component.name);
      setDraft((prev) => ({
        ...prev,
        mappedComponentCode: component.code,
        code: prev.id ? prev.code : meta.code,
        name: prev.id ? prev.name : meta.name,
      }));

      if (opts?.loadExisting) {
        const mapped = component.code.toUpperCase();
        const refCode = (component.formulaReference ?? '').trim().toUpperCase();
        const linked =
          (refCode
            ? (formulas.data ?? []).find((f) => f.code.toUpperCase() === refCode)
            : undefined) ??
          (formulas.data ?? []).find(
            (f) =>
              (f.mappedComponentCode ?? '').toUpperCase() === mapped &&
              f.code.toUpperCase().startsWith('UAE_'),
          ) ??
          (formulas.data ?? []).find(
            (f) => (f.mappedComponentCode ?? '').toUpperCase() === mapped,
          ) ??
          (formulas.data ?? []).find(
            (f) =>
              f.code.toUpperCase() === `${mapped}_CALC` ||
              f.code.toUpperCase() === `${mapped}_PCT` ||
              f.code.toUpperCase() === `${mapped}_FIXED` ||
              f.code.toUpperCase() === `${mapped}_BALANCE`,
          );
        lastLoadedFormulaKeyRef.current = null;
        if (linked) {
          setSelectedId(linked.id);
          setMessage(`Loaded formula ${linked.code} for ${component.code}.`);
        } else {
          setSelectedId(null);
          setMessage(`New formula for component ${component.code}. Save to link it.`);
        }
      }
      return;
    }

    const rule = statutoryOptions.find((r) => r.id === nextTargetId);
    if (!rule) return;
    const meta = suggestFormulaMeta(rule.code, rule.name);
    setDraft((prev) => ({
      ...prev,
      mappedComponentCode: rule.code,
      code: prev.id ? prev.code : meta.code,
      name: prev.id ? prev.name : meta.name,
    }));

    if (opts?.loadExisting) {
      lastLoadedFormulaKeyRef.current = null;
      const mapped = rule.code.toUpperCase();
      const linked = (formulas.data ?? []).find(
        (f) => (f.mappedComponentCode ?? '').toUpperCase() === mapped,
      );
      if (linked) {
        setSelectedId(linked.id);
        setMessage(`Loaded formula ${linked.code} for statutory rule ${rule.code}.`);
      } else {
        setSelectedId(null);
        // Seed India employee PF / ESI AST when opening statutory rules without an existing formula.
        if (
          mapped === 'PF-IN' ||
          rule.ruleType.toUpperCase() === 'PF'
        ) {
          setAst(createIndiaEmployeePfTemplate());
          setDraft((prev) => ({
            ...prev,
            code: prev.id ? prev.code : 'PF_EE_IN',
            name: prev.id ? prev.name : 'Employee PF (PF-IN)',
            formulaType: 'Arithmetic',
            mappedComponentCode: rule.code,
          }));
          setTestInputs({
            'Salary.Basic': '40000',
            'Salary.Gross': '80000',
            'Config.PF.WageCeiling': '15000',
            'Config.PF.EmployeeRate': '12',
          });
          setEditorMode('advanced');
          setGuided((g) => ({ ...g, template: 'Advanced' }));
          setMessage(
            `New Employee PF formula for ${rule.code}. Rates/ceiling come from Statutory Rules (Config.PF.*).`,
          );
        } else if (
          mapped === 'ESI-IN' ||
          rule.ruleType.toUpperCase() === 'ESI'
        ) {
          setAst(createIndiaEmployeeEsiTemplate());
          setDraft((prev) => ({
            ...prev,
            code: prev.id ? prev.code : 'ESI_EE_IN',
            name: prev.id ? prev.name : 'Employee ESI (ESI-IN)',
            formulaType: 'Conditional',
            mappedComponentCode: rule.code,
          }));
          setTestInputs({
            'Salary.Basic': '10000',
            'Component.HRA': '5000',
            'Component.SPECIAL': '3000',
            'Config.ESI.WageCeiling': '21000',
            'Config.ESI.EmployeeRate': '0.75',
            'Config.ESI.EmployerRate': '3.25',
            'Config.ESI.ContinueCoverage': '0',
          });
          setEditorMode('advanced');
          setGuided((g) => ({ ...g, template: 'Advanced' }));
          setMessage(
            `New Employee ESI formula for ${rule.code}. Rates/ceiling/continuation come from Statutory Rules (Config.ESI.*).`,
          );
        } else if (
          mapped === 'PT-TN' ||
          rule.ruleType.toUpperCase() === 'PT'
        ) {
          setAst(createIndiaEmployeePtTemplate());
          setDraft((prev) => ({
            ...prev,
            code: prev.id ? prev.code : 'PT_EE_TN',
            name: prev.id ? prev.name : 'Employee PT (PT-TN)',
            formulaType: 'Conditional',
            mappedComponentCode: rule.code,
          }));
          setTestInputs({
            'Salary.Basic': '40000',
            'Component.HRA': '20000',
            'Component.SPECIAL': '20000',
            'Period.Month': '4',
            'Period.Year': '2025',
            'Config.PT.PriorAccumulatedWage': '0',
            'Config.PT.PriorDeducted': '0',
          });
          setEditorMode('advanced');
          setGuided((g) => ({ ...g, template: 'Advanced' }));
          setMessage(
            `New Employee PT formula for ${rule.code}. Half-yearly slabs/installments come from Statutory Rules (FLOOR(liability/6)).`,
          );
        } else if (
          mapped === 'TDS-IN' ||
          rule.ruleType.toUpperCase() === 'TDS'
        ) {
          setAst(createIndiaEmployeeTdsTemplate());
          setDraft((prev) => ({
            ...prev,
            code: prev.id ? prev.code : 'TDS_EE_IN',
            name: prev.id ? prev.name : 'Employee TDS (TDS-IN)',
            formulaType: 'Conditional',
            mappedComponentCode: rule.code,
          }));
          setTestInputs({
            'Salary.Gross': '110000',
            'Config.TDS.RegimeCode': '1',
            'Config.TDS.EligibleDeductions': '0',
            'Config.TDS.PriorTds': '0',
            'Config.TDS.RemainingMonths': '12',
          });
          setEditorMode('advanced');
          setGuided((g) => ({ ...g, template: 'Advanced' }));
          setMessage(
            `New Employee TDS formula for ${rule.code}. Progressive slabs, deductions, rebate, marginal relief and cess come from Statutory Rules (Config.TDS.*).`,
          );
        } else if (
          mapped === 'UAE-EOSB' ||
          rule.ruleType.toUpperCase() === 'EOSB_GRATUITY'
        ) {
          setAst(createUaeEosbTemplate());
          setDraft((prev) => ({
            ...prev,
            code: prev.id ? prev.code : 'UAE_EOSB',
            name: prev.id ? prev.name : 'UAE End of Service Gratuity',
            formulaType: 'Conditional',
            mappedComponentCode: rule.code,
          }));
          setTestInputs({
            'Salary.Basic': '40000',
            'Employee.ServiceDays': '1825',
            'Employee.UnpaidAbsenceDays': '0',
            'Employee.EligibleServiceYears': '5',
            'Payroll.TerminationDate': '20260430',
          });
          setEditorMode('advanced');
          setGuided((g) => ({ ...g, template: 'Advanced' }));
          setMessage(
            `New UAE EOSB Gratuity formula (UAE_EOSB) for ${rule.code}. Employer liability only — verify applicable UAE legal scheme before publishing.`,
          );
        } else {
          setMessage(`New formula for statutory rule ${rule.code}. Save to link it.`);
        }
      }
    }
  }

  useEffect(() => {
    setInitialTargetApplied(false);
  }, [initialComponentCode, initialStatutoryRuleCode]);

  // Deep-link from Global Components / Statutory Rules.
  useEffect(() => {
    if (initialTargetApplied) return;

    const statutoryCode = (initialStatutoryRuleCode ?? '').trim();
    if (statutoryCode && statutoryOptions.length > 0) {
      const match = statutoryOptions.find(
        (r) => r.code.toUpperCase() === statutoryCode.toUpperCase(),
      );
      if (match) {
        applyTarget('Statutory', match.id, { loadExisting: true });
        setInitialTargetApplied(true);
        return;
      }
    }

    const code = (initialComponentCode ?? '').trim();
    if (!code || componentOptions.length === 0) return;
    const match = componentOptions.find((c) => c.code.toUpperCase() === code.toUpperCase());
    if (!match) return;
    applyTarget('Component', match.id, { loadExisting: true });
    setInitialTargetApplied(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when catalog + code available
  }, [
    initialComponentCode,
    initialStatutoryRuleCode,
    componentOptions,
    statutoryOptions,
    formulas.data,
    initialTargetApplied,
  ]);

  function applyGuidedTemplate(template: GuidedTemplateType) {
    if (template === 'Advanced') {
      setGuided((g) => ({ ...g, template }));
      setEditorMode('advanced');
      return;
    }
    setEditorMode('guided');
    if (template === 'Conditional') {
      setGuided((g) => ({ ...g, template }));
      setAst(createEmptyConditional());
      setDraft((d) => ({ ...d, formulaType: 'Conditional' }));
      setTestInputs({
        'Salary.Gross': '60000',
        'Salary.Basic': '40000',
      });
      return;
    }
    updateGuided({ template });
  }

  function resetNew() {
    lastLoadedFormulaKeyRef.current = null;
    setSelectedId(null);
    setDraft(DEFAULT_DRAFT(countryCode, currencyCode));
    setTargetType('Component');
    setTargetId('');
    setGuided(DEFAULT_GUIDED);
    setAst(createPercentageTemplate('Salary.Basic', 0.5));
    setEditorMode('guided');
    setValidation(null);
    setTestResult(null);
    setMessage(null);
    setError(null);
  }

  function loadFormula(id: string) {
    lastLoadedFormulaKeyRef.current = null;
    setSelectedId(id);
    setValidation(null);
    setTestResult(null);
    setError(null);
    setMessage('Loading formula…');
  }

  async function onCreateDraftVersion() {
    if (!selectedId) return;
    setError(null);
    try {
      await createVersion.mutateAsync({
        id: selectedId,
        payload: {
          notes: 'Draft version created to edit published formula.',
          astJson: serializeAst(ast),
          expressionPreview,
        },
      });
      setDraft((d) => ({ ...d, status: 'Draft' }));
      setMessage('Draft version created. You can edit and save.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onSave() {
    setError(null);
    setMessage(null);
    if (duplicateWarning) {
      setError(duplicateWarning);
      return;
    }
    if (statutoryBlocked) {
      setError(statutoryTargetWarning);
      return;
    }
    if (!draft.code.trim() || !draft.name.trim()) {
      setError('Formula code and name are required.');
      return;
    }
    if (isPublishedLocked) {
      setError('Published formulas are immutable. Create a new draft version first.');
      return;
    }
    try {
      const deps = usedVars
        .filter((v) => v.startsWith('Component.'))
        .map((v) => ({
          dependsOnComponentCode: v.replace(/^Component\./, ''),
          dependsOnFormulaCode: null,
        }));
      const saved = await saveFormula.mutateAsync({
        id: draft.id,
        code: draft.code.trim().toUpperCase(),
        name: draft.name.trim(),
        formulaType: draft.formulaType,
        mappedComponentCode: draft.mappedComponentCode || null,
        countryCode: draft.countryCode,
        currencyCode: draft.currencyCode,
        astJson: serializeAst(ast),
        expressionPreview,
        returnType: draft.returnType,
        precision: draft.precision,
        rounding: draft.rounding,
        effectiveFrom: draft.effectiveFrom || null,
        effectiveTo: draft.effectiveTo || null,
        notes: draft.notes || null,
        status: 'Draft',
        dependencies: deps.length ? deps : undefined,
      });
      lastLoadedFormulaKeyRef.current = `${saved.id}:${saved.currentVersion?.id ?? ''}:${saved.status}:${saved.modifiedDate ?? ''}:${saved.currentVersion?.astJson ?? ''}`;
      setSelectedId(saved.id);
      setDraft((d) => ({
        ...d,
        id: saved.id,
        status: saved.status,
        formulaType: saved.formulaType,
      }));
      if (saved.currentVersion?.astJson) {
        setAst(parseAst(saved.currentVersion.astJson) ?? ast);
      }
      setMessage('Formula draft saved.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onValidate() {
    setError(null);
    setMessage(null);
    try {
      const result = await validateFormula.mutateAsync({
        astJson: serializeAst(ast),
        mappedComponentCode: draft.mappedComponentCode || null,
        formulaType: draft.formulaType,
        countryCode: draft.countryCode,
        formulaCode: draft.code,
      });
      setValidation(result);
      if (result.isValid) {
        setMessage(
          result.warnings.length
            ? `Valid with warnings: ${result.warnings.join(' ')}`
            : 'Formula validated successfully.',
        );
      } else {
        setError(result.errors.join(' '));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onPublish() {
    setError(null);
    setMessage(null);
    if (!selectedId) {
      setError('Save the formula before publishing.');
      return;
    }
    if (statutoryBlocked) {
      setError(statutoryTargetWarning);
      return;
    }
    try {
      const published = await publishFormula.mutateAsync(selectedId);
      setDraft((d) => ({ ...d, status: published.status }));
      setMessage(
        `Published ${published.code} (${published.currentVersion?.versionLabel}) — immutable.`,
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onTestRun() {
    setError(null);
    setTestResult(null);
    if (!ast) {
      setError('Build a formula before running a test.');
      return;
    }
    const inputs: Record<string, number> = {};
    for (const [k, v] of Object.entries(testInputs)) {
      const n = Number(v);
      if (!Number.isNaN(n)) inputs[k] = n;
    }
    for (const code of usedVars) {
      if (inputs[code] == null) inputs[code] = 0;
    }
    try {
      // Always evaluate the live editor AST. Passing formulaId makes the API
      // ignore astJson and re-load the saved version instead.
      const result = await testRun.mutateAsync({
        astJson: serializeAst(ast),
        inputs,
        precision: draft.precision,
        rounding: draft.rounding,
      });
      if (!result) {
        setError('Test run returned no result.');
        return;
      }
      setTestResult(result);
      if (!result.success) setError(result.error ?? 'Test run failed.');
      else setMessage(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function insertVariable(code: string) {
    if (editorMode === 'guided' && guided.template === 'DirectInput') {
      updateGuided({ directInputVar: code });
      return;
    }
    if (editorMode === 'guided' && guided.template === 'Percentage') {
      updateGuided({ baseVariable: code });
      return;
    }
    if (editorMode === 'guided' && guided.template === 'CapFloor') {
      updateGuided({ capValueVar: code });
      return;
    }
    if (editorMode === 'guided' && guided.template === 'Balance') {
      updateGuided({
        balanceParts: guided.balanceParts.trim()
          ? `${guided.balanceParts}, ${code}`
          : code,
      });
      return;
    }
    setAst((prev) => {
      if (!prev || prev.kind !== 'conditional') {
        return {
          kind: 'binary',
          operator: '*',
          left: { kind: 'variable', name: code },
          right: { kind: 'literal', number: 1 },
        };
      }
      return { ...prev, then: { kind: 'variable', name: code } };
    });
  }

  function applyOperator(op: string) {
    setAst((prev) => ({
      kind: 'binary',
      operator: op,
      left: prev ?? { kind: 'literal', number: 0 },
      right: { kind: 'literal', number: 1 },
    }));
  }

  function applyFunction(name: string) {
    setAst({
      kind: 'function',
      name,
      arguments: [
        ast ?? { kind: 'literal', number: 0 },
        { kind: 'literal', number: 0 },
      ],
    });
  }

  async function onSeedUaeFormulas() {
    setError(null);
    setMessage(null);
    try {
      const res = await seedUaeFormulas.mutateAsync();
      await Promise.all([formulas.refetch(), statutoryRules.refetch(), components.refetch()]);
      setMessage(
        `Seeded UAE calculation config: ${res.formulasCreated} formulas created (${res.formulasSkipped} existing), ${res.statutoryCreated} statutory rules created (${res.statutorySkipped} existing). Draft until verified & published.`,
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const busy =
    saveFormula.isPending ||
    validateFormula.isPending ||
    publishFormula.isPending ||
    seedUaeFormulas.isPending ||
    testRun.isPending ||
    createVersion.isPending;

  const selectedTargetComponent = useMemo(
    () => (components.data ?? []).find((c) => c.id === targetId || c.code === draft.mappedComponentCode),
    [components.data, targetId, draft.mappedComponentCode],
  );

  const selectedTargetRule = useMemo(
    () => (statutoryRules.data ?? []).find((r) => r.id === targetId || r.code === draft.mappedComponentCode),
    [statutoryRules.data, targetId, draft.mappedComponentCode],
  );

  const salaryVariables = useMemo(() => {
    const fromApi = (variables.data ?? [])
      .filter((v) => displayGroupName(v.group) === 'Salary')
      .map((v) => v.code);
    const baseList = fromApi.length
      ? fromApi
      : ['Salary.MonthlyGross', 'Salary.Basic', 'Salary.Base', 'Salary.Gross', 'Salary.CTC'];
    const extras = [guided.baseVariable, guided.balanceBase].filter(
      (v) => v && !baseList.includes(v),
    );
    return [...extras, ...baseList];
  }, [variables.data, guided.baseVariable, guided.balanceBase]);

  function requestWorkspaceSwitch(next: 'guided' | 'legacy', opts?: { ruleCode?: string }) {
    if (next === workspaceMode) return;
    if (opts?.ruleCode) {
      setGuidedRuleCode(opts.ruleCode);
      const match = (statutoryRules.data ?? []).find(
        (r) => r.code.toUpperCase() === opts.ruleCode!.toUpperCase(),
      );
      if (match && next === 'legacy') {
        applyTarget('Statutory', match.id, { loadExisting: true });
      }
    }
    if (guidedDirty) {
      setPendingWorkspaceSwitch(next);
      return;
    }
    setWorkspaceMode(next);
  }

  function confirmWorkspaceSwitch() {
    if (!pendingWorkspaceSwitch) return;
    const next = pendingWorkspaceSwitch;
    setPendingWorkspaceSwitch(null);
    setGuidedDirty(false);
    setWorkspaceMode(next);
  }

  return (
    <div className={cn('flex h-full min-h-[420px] flex-col gap-3', compact && 'min-h-[380px]')}>
      {/* Workspace bar: Guided by default; Advanced hidden behind a right-corner switch */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3.5 py-2"
        data-testid="formula-workspace-toggle-bar"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Formula Builder</span>
          {workspaceMode === 'guided' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
              <Sparkles className="h-3 w-3" />
              Guided
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              <Code2 className="h-3 w-3" />
              Advanced
            </span>
          )}
        </div>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-2.5">
          <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">
            {draft.countryCode} · {draft.currencyCode}
          </Badge>
          <label
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border/70 bg-muted/20 px-2.5 py-1"
            title={
              workspaceMode === 'legacy'
                ? 'Turn off to return to Guided Mode'
                : 'Show Advanced AST workspace'
            }
          >
            <Code2 className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-[11px] font-medium text-muted-foreground">Advanced</span>
            <Switch
              size="sm"
              checked={workspaceMode === 'legacy'}
              onCheckedChange={(checked) =>
                requestWorkspaceSwitch(checked ? 'legacy' : 'guided')
              }
              aria-label="Show Advanced Mode"
            />
          </label>
        </div>
      </div>

      {/* Unsaved Changes Confirmation Dialog on Workspace Switch */}
      <AlertDialog
        open={pendingWorkspaceSwitch !== null}
        onOpenChange={(open) => {
          if (!open) setPendingWorkspaceSwitch(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Switch Formula Builder Workspace?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved configuration or formula changes. Your selected statutory rule and
              current formula AST will be preserved where possible, but unsaved draft fields may not
              be persisted until you click Save as Draft.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay on Current Workspace</AlertDialogCancel>
            <AlertDialogAction onClick={confirmWorkspaceSwitch}>Switch Workspace</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {workspaceMode === 'guided' ? (
        <div className="space-y-3">
          {/* Shared Target Type + Global Component / Statutory Rule Dropdown Bar */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2">
            <div className="flex min-w-[160px] flex-1 flex-col gap-1">
              <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Target Type
              </Label>
              <Select
                value={targetType === 'Statutory' ? 'Statutory' : guidedTargetCategory}
                onValueChange={(v) => {
                  if (v === 'Statutory') {
                    setTargetType('Statutory');
                    setTargetId('');
                  } else {
                    setTargetType('Component');
                    setGuidedTargetCategory(v);
                    setTargetId('');
                    setGuidedSelectedComponentCode(null);
                  }
                }}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {guidedTargetOptions.map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <SelectItem key={opt.value} value={opt.value}>
                        <span className="inline-flex items-center gap-2">
                          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{opt.label}</span>
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="flex min-w-[220px] flex-[2] flex-col gap-1">
              <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {targetType === 'Component' ? 'Global Component' : 'Statutory Rule'}
              </Label>
              <Select
                value={targetId || undefined}
                onValueChange={(id) => {
                  applyTarget(targetType, id, { loadExisting: true });
                  if (targetType === 'Component') {
                    const comp = componentOptions.find((c) => c.id === id);
                    if (comp) setGuidedSelectedComponentCode(comp.code);
                  } else {
                    const rule = statutoryOptions.find((r) => r.id === id);
                    if (rule) setGuidedRuleCode(rule.code);
                  }
                }}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue
                    placeholder={
                      targetType === 'Component' ? 'Select component' : 'Select statutory rule'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {targetType === 'Component'
                    ? componentOptions.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.code} — {c.name}
                        </SelectItem>
                      ))
                    : statutoryOptions.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.code} — {r.name} ({r.ruleType})
                        </SelectItem>
                      ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {targetType === 'Component' ? (
            <UaeDeductionsGuidedWorkspace
              countryCode={draft.countryCode}
              currencyCode={draft.currencyCode}
              components={components.data ?? []}
              formulas={formulas.data ?? []}
              variables={variables.data ?? []}
              functions={functions.data ?? []}
              initialComponentCode={initialComponentCode}
              selectedComponentCode={guidedSelectedComponentCode}
              externalCategoryFilter={guidedTargetCategory}
              onSelectComponentCode={(code) => {
                setGuidedSelectedComponentCode(code);
                const match = componentOptions.find(
                  (c) => c.code.toUpperCase() === code.toUpperCase(),
                );
                if (match) setTargetId(match.id);
              }}
              onDirtyChange={setGuidedDirty}
              onSwitchToLegacy={(opts) => {
                if (opts?.componentCode) {
                  const match = (components.data ?? []).find(
                    (c) => c.code.toUpperCase() === opts.componentCode!.toUpperCase(),
                  );
                  if (match) applyTarget('Component', match.id, { loadExisting: true });
                }
                requestWorkspaceSwitch('legacy');
              }}
            />
          ) : (
            <UaeEosbGuidedWorkspace
              countryCode={draft.countryCode}
              currencyCode={draft.currencyCode}
              statutoryRules={statutoryRules.data ?? []}
              formulas={formulas.data ?? []}
              variables={variables.data ?? []}
              functions={functions.data ?? []}
              selectedRuleCode={guidedRuleCode}
              onSelectRuleCode={(code) => {
                setGuidedRuleCode(code);
                const match = statutoryOptions.find(
                  (r) => r.code.toUpperCase() === code.toUpperCase(),
                );
                if (match) setTargetId(match.id);
              }}
              selectedFormulaDetail={formulaDetail.data ?? null}
              onSelectFormulaId={setSelectedId}
              ast={ast}
              onChangeAst={setAst}
              onDirtyChange={setGuidedDirty}
              onSwitchToLegacy={(opts) => requestWorkspaceSwitch('legacy', opts)}
            />
          )}
        </div>
      ) : (
      <>
      <WorkspaceModuleHeader
        title="Formula Builder"
        description="Guided visual formulas for HR admins, with an Advanced AST editor for technical users — same calculation engine."
        icon={<Sigma className="h-4 w-4" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {draft.countryCode.toUpperCase() === 'AE' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8"
                disabled={busy}
                onClick={() => void onSeedUaeFormulas()}
              >
                <Sparkles className="mr-1.5 h-3.5 w-3.5 text-primary" />
                Seed UAE Formulas & Statutory Rules
              </Button>
            ) : null}
            <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">
              {draft.countryCode} · {draft.currencyCode}
            </Badge>
            <StatusBadge label={draft.status} tone={templateStatusTone(draft.status)} />
            <Button type="button" variant="outline" size="sm" onClick={resetNew} disabled={busy}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void onValidate()}
              disabled={busy}
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              Validate
            </Button>
            {isPublishedLocked ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy || !selectedId}
                onClick={() => void onCreateDraftVersion()}
              >
                New Draft Version
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void onSave()}
                disabled={busy || statutoryBlocked}
              >
                <Save className="mr-1.5 h-3.5 w-3.5" />
                Save
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => void onPublish()}
              disabled={busy || isPublishedLocked || statutoryBlocked}
            >
              <Send className="mr-1.5 h-3.5 w-3.5" />
              Publish
            </Button>
          </div>
        }
      />

      {(error || message || duplicateWarning || statutoryTargetWarning) && (
        <div
          className={cn(
            'rounded-lg border px-3 py-2 text-sm',
            error || duplicateWarning || statutoryTargetWarning
              ? 'border-destructive/30 bg-destructive/5 text-destructive'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200',
          )}
        >
          {error ?? duplicateWarning ?? statutoryTargetWarning ?? message}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2">
        <div className="flex min-w-[140px] flex-1 flex-col gap-1">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Target Type
          </Label>
          <Select
            value={targetType}
            onValueChange={(v) => {
              setTargetType(v as TargetType);
              setTargetId('');
            }}
            disabled={isPublishedLocked}
          >
            <SelectTrigger className="h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Component">Global Component</SelectItem>
              <SelectItem value="Statutory">Statutory Rule</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-[200px] flex-[2] flex-col gap-1">
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {targetType === 'Component' ? 'Global Component' : 'Statutory Rule'}
          </Label>
          <Select
            value={targetId || undefined}
            onValueChange={(id) => applyTarget(targetType, id, { loadExisting: true })}
            disabled={isPublishedLocked}
          >
            <SelectTrigger className="h-8">
              <SelectValue
                placeholder={
                  targetType === 'Component' ? 'Select component' : 'Select statutory rule'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {targetType === 'Component'
                ? componentOptions.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </SelectItem>
                  ))
                : statutoryOptions.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.code} — {r.name} ({r.ruleType})
                    </SelectItem>
                  ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedTargetComponent || selectedTargetRule ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border bg-muted/20 px-3 py-1.5 text-[11px]">
          <span className="font-mono font-semibold text-primary">
            {selectedTargetComponent?.code ?? selectedTargetRule?.code}
          </span>
          <span className="font-medium text-foreground">
            {selectedTargetComponent?.name ?? selectedTargetRule?.name}
          </span>
          <Badge variant="outline" className="text-[10px]">
            {selectedTargetComponent?.category ?? selectedTargetRule?.ruleType}
          </Badge>
          <span className="text-muted-foreground">
            Country: <strong className="text-foreground">{draft.countryCode}</strong>
          </span>
          <span className="text-muted-foreground">
            Target: <strong className="text-foreground">{targetType}</strong>
          </span>
          <span className="text-muted-foreground">
            Type: <strong className="text-foreground">{draft.formulaType}</strong>
          </span>
          <span className="text-muted-foreground">
            Ref: <strong className="font-mono text-foreground">{draft.code || selectedTargetComponent?.formulaReference || 'Draft'}</strong>
          </span>
          <span className="text-muted-foreground">
            Return: <strong className="text-foreground">{draft.returnType} ({draft.currencyCode})</strong>
          </span>
          <span className="text-muted-foreground">
            Version: <strong className="font-mono text-foreground">{formulaDetail.data?.currentVersion?.versionLabel ?? 'v0.1'}</strong>
          </span>
          <StatusBadge label={draft.status} tone={templateStatusTone(draft.status)} />
        </div>
      ) : null}

      <div className="grid flex-1 gap-3 xl:grid-cols-[210px_minmax(0,1fr)_300px]">
        {/* LEFT: variables */}
        <div className="rounded-lg border bg-card p-2">
          <Tabs value={leftTab} onValueChange={setLeftTab}>
            <TabsList className="mb-2 grid h-8 w-full grid-cols-2">
              <TabsTrigger value="variables" className="text-xs">
                Variables
              </TabsTrigger>
              <TabsTrigger value="functions" className="text-xs">
                Functions
              </TabsTrigger>
            </TabsList>
            <TabsContent value="variables" className="mt-0 max-h-[560px] space-y-3 overflow-y-auto">
              {groupedVariables.map(([group, items]) => (
                <div key={group}>
                  <p className="mb-1 px-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {group}
                  </p>
                  <div className="space-y-1">
                    {items.map((v) => (
                      <button
                        key={v.code}
                        type="button"
                        onClick={() => insertVariable(v.code)}
                        className="w-full rounded-md border border-transparent px-2 py-1.5 text-left text-xs hover:border-primary/40 hover:bg-primary/10"
                        title={v.description ?? v.code}
                      >
                        <span className="font-medium text-foreground">{v.label}</span>
                        <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                          {v.code}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </TabsContent>
            <TabsContent value="functions" className="mt-0 max-h-[560px] space-y-1 overflow-y-auto">
              {(functions.data ?? []).map((fn) => (
                <button
                  key={fn.name}
                  type="button"
                  onClick={() => applyFunction(fn.name)}
                  className="w-full rounded-md border border-transparent px-2 py-1.5 text-left text-xs hover:border-primary/40 hover:bg-primary/10"
                >
                  <span className="font-semibold text-primary">{fn.signature}</span>
                  <span className="mt-0.5 block text-muted-foreground">{fn.description}</span>
                </button>
              ))}
            </TabsContent>
          </Tabs>
        </div>

        {/* MIDDLE: guided / advanced */}
        <div className="flex flex-col gap-3 rounded-lg border bg-card p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Tabs
              value={editorMode}
              onValueChange={(v) => {
                const mode = v as 'guided' | 'advanced';
                setEditorMode(mode);
                if (mode === 'advanced') {
                  setGuided((g) => ({ ...g, template: 'Advanced' }));
                } else if (guided.template === 'Advanced') {
                  setGuided((g) => ({ ...g, template: 'Percentage' }));
                }
              }}
            >
              <TabsList className="h-8">
                <TabsTrigger value="guided" className="text-xs">
                  Guided
                </TabsTrigger>
                <TabsTrigger value="advanced" className="text-xs">
                  Advanced AST
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Select
              value={guided.template}
              onValueChange={(v) => applyGuidedTemplate(v as GuidedTemplateType)}
              disabled={isPublishedLocked}
            >
              <SelectTrigger className="h-8 w-[200px] text-xs">
                <Sparkles className="mr-1.5 h-3 w-3 text-primary" />
                <SelectValue placeholder="Template" />
              </SelectTrigger>
              <SelectContent>
                {GUIDED_TEMPLATE_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value} className="text-xs">
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {editorMode === 'guided' && guided.template === 'Percentage' ? (
            <div className="space-y-3 rounded-md border bg-muted/20 p-3">
              <p className="text-xs font-medium text-muted-foreground">
                Percentage of a base variable
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Base variable">
                  <Select
                    value={guided.baseVariable}
                    onValueChange={(v) => updateGuided({ baseVariable: v })}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {salaryVariables.map((code) => (
                        <SelectItem key={code} value={code}>
                          {code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Percentage">
                  <Input
                    type="number"
                    className="h-8"
                    min={0}
                    max={100}
                    value={guided.percent}
                    onChange={(e) => updateGuided({ percent: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          ) : null}

          {editorMode === 'guided' && guided.template === 'Fixed' ? (
            <div className="space-y-3 rounded-md border bg-muted/20 p-3">
              <Field label="Fixed amount">
                <Input
                  type="number"
                  className="h-8"
                  value={guided.fixedAmount}
                  onChange={(e) => updateGuided({ fixedAmount: e.target.value })}
                />
              </Field>
            </div>
          ) : null}

          {editorMode === 'guided' && guided.template === 'Balance' ? (
            <div className="space-y-3 rounded-md border bg-muted/20 p-3">
              <Field label="Balance base">
                <Select
                  value={guided.balanceBase}
                  onValueChange={(v) => updateGuided({ balanceBase: v })}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {salaryVariables.map((code) => (
                      <SelectItem key={code} value={code}>
                        {code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Subtract components (comma-separated)">
                <Input
                  className="h-8 font-mono text-xs"
                  value={guided.balanceParts}
                  onChange={(e) => updateGuided({ balanceParts: e.target.value })}
                  placeholder="Component.BASIC, Component.HRA"
                />
              </Field>
            </div>
          ) : null}

          {editorMode === 'guided' && guided.template === 'DirectInput' ? (
            <div className="space-y-3 rounded-md border bg-muted/20 p-3">
              <p className="text-xs font-medium text-muted-foreground">
                Direct Input / Variable reference (resolves dynamically per employee; sample amount is for preview &amp; test runs)
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Input / Salary variable">
                  <Input
                    className="h-8 font-mono text-xs"
                    value={guided.directInputVar}
                    onChange={(e) => updateGuided({ directInputVar: e.target.value })}
                    placeholder="Salary.TransportAllowance or Input.ApprovedVariablePay"
                  />
                </Field>
                <Field
                  label={`Sample / Test amount (${draft.countryCode.toUpperCase() === 'AE' ? 'AED' : draft.countryCode.toUpperCase() === 'IN' ? 'INR' : 'Currency'})`}
                >
                  <Input
                    type="number"
                    className="h-8 font-mono text-xs"
                    value={testInputs[guided.directInputVar] ?? ''}
                    onChange={(e) =>
                      setTestInputs((prev) => ({
                        ...prev,
                        [guided.directInputVar]: e.target.value,
                      }))
                    }
                    placeholder="e.g. 5000"
                  />
                </Field>
              </div>
            </div>
          ) : null}

          {editorMode === 'guided' && guided.template === 'CapFloor' ? (
            <div className="space-y-3 rounded-md border bg-muted/20 p-3">
              <p className="text-xs font-medium text-muted-foreground">
                Clamp a value between floor and ceiling (Min / Max)
              </p>
              <Field label="Value variable">
                <Select
                  value={guided.capValueVar}
                  onValueChange={(v) => updateGuided({ capValueVar: v })}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {salaryVariables.map((code) => (
                      <SelectItem key={code} value={code}>
                        {code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Floor">
                  <Input
                    type="number"
                    className="h-8"
                    value={guided.capFloor}
                    onChange={(e) => updateGuided({ capFloor: e.target.value })}
                  />
                </Field>
                <Field label="Ceiling (cap)">
                  <Input
                    type="number"
                    className="h-8"
                    value={guided.capCeiling}
                    onChange={(e) => updateGuided({ capCeiling: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          ) : null}

          {(editorMode === 'advanced' || guided.template === 'Conditional') && (
            <div className="space-y-2">
              {(editorMode === 'advanced' || guided.template === 'Conditional') && (
                <div className="flex flex-wrap gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 font-mono text-xs"
                    onClick={() => setAst(createEmptyConditional())}
                    disabled={isPublishedLocked}
                  >
                    IF
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 font-mono text-xs"
                    onClick={() =>
                      setAst({
                        kind: 'unary',
                        operator: '-',
                        operand: ast ?? { kind: 'literal', number: 0 },
                      })
                    }
                    disabled={isPublishedLocked}
                  >
                    −x
                  </Button>
                  {OPERATOR_TOOLBAR.map((op) => (
                    <Button
                      key={op}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 min-w-8 px-2 font-mono text-xs"
                      onClick={() => applyOperator(op)}
                      disabled={isPublishedLocked}
                    >
                      {op}
                    </Button>
                  ))}
                </div>
              )}
              {ast ? (
                <AstNodeEditor
                  label="Expression"
                  node={ast}
                  disabled={isPublishedLocked}
                  onChange={setAst}
                />
              ) : (
                <div className="rounded-md border border-dashed bg-muted/20 px-3 py-4 text-center text-xs text-muted-foreground">
                  Insert a variable or choose IF / Cap-Floor / operators.
                </div>
              )}
            </div>
          )}

          <div className="rounded-md border bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100">
            <span className="text-slate-400">Preview · </span>
            {expressionPreview || '—'}
            {editorMode === 'guided' &&
            guided.template === 'DirectInput' &&
            guided.directInputVar &&
            testInputs[guided.directInputVar] !== undefined &&
            testInputs[guided.directInputVar] !== '' ? (
              <span className="ml-2 text-emerald-400">
                (Sample:{' '}
                {draft.countryCode.toUpperCase() === 'AE'
                  ? 'AED'
                  : draft.countryCode.toUpperCase() === 'IN'
                    ? 'INR'
                    : ''}{' '}
                {Number(testInputs[guided.directInputVar]).toLocaleString()})
              </span>
            ) : null}
          </div>

          <div
            className={cn(
              'rounded-md border px-3 py-2 text-xs',
              validation && !validation.isValid
                ? 'border-destructive/30 bg-destructive/5 text-destructive'
                : 'border-border bg-muted/30 text-muted-foreground',
            )}
          >
            {validation ? (
              validation.isValid ? (
                <>
                  Valid · depth {validation.depth} · vars:{' '}
                  {validation.variables.join(', ') || 'none'}
                  {validation.warnings.length > 0 ? ` · ${validation.warnings.join(' ')}` : ''}
                </>
              ) : (
                validation.errors.join(' ')
              )
            ) : (
              'Run Validate to check depth, variables and types.'
            )}
          </div>
        </div>

        {/* RIGHT: identity + advanced + test */}
        <div className="space-y-3 rounded-lg border bg-card p-3">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Formula
          </p>
          <div className="space-y-2">
            <Field label="Name">
              <Input
                className="h-8"
                value={draft.name}
                disabled={isPublishedLocked}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </Field>
            <Field label="Code">
              <Input
                className="h-8 font-mono text-xs"
                value={draft.code}
                disabled={isPublishedLocked || Boolean(draft.id)}
                onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
              />
            </Field>
            <Field label="Type">
              <Select
                value={draft.formulaType}
                onValueChange={(formulaType) => setDraft({ ...draft, formulaType })}
                disabled={isPublishedLocked}
              >
                <SelectTrigger className="h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FORMULA_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Mapped target">
              <Input
                className="h-8 bg-muted/40 font-mono text-xs"
                value={draft.mappedComponentCode}
                readOnly
                disabled
              />
            </Field>
            <Field label="Notes">
              <Input
                className="h-8 text-xs"
                value={draft.notes}
                disabled={isPublishedLocked}
                placeholder="Version notes / audit comment"
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
            </Field>
          </div>

          {dependencies.length > 0 ? (
            <div className="rounded-md border bg-muted/20 px-2 py-2">
              <p className="mb-1 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                Dependencies
              </p>
              <ul className="space-y-0.5 text-[11px]">
                {dependencies.map((d) => (
                  <li key={d.id}>
                    {d.dependsOnComponentCode
                      ? `Component · ${d.dependsOnComponentCode}`
                      : `Formula · ${d.dependsOnFormulaCode}`}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
            <CollapsibleTrigger asChild>
              <Button type="button" variant="ghost" size="sm" className="h-8 w-full justify-between px-2">
                Versions &amp; audit
                <ChevronDown
                  className={cn('h-3.5 w-3.5 transition-transform', historyOpen && 'rotate-180')}
                />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 pt-1">
              <FormulaVersionHistoryPanel detail={formulaDetail.data} />
              <FormulaAuditHistoryPanel detail={formulaDetail.data} />
            </CollapsibleContent>
          </Collapsible>

          <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
            <CollapsibleTrigger asChild>
              <Button type="button" variant="ghost" size="sm" className="h-8 w-full justify-between px-2">
                Advanced Settings
                <ChevronDown
                  className={cn('h-3.5 w-3.5 transition-transform', advancedOpen && 'rotate-180')}
                />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <Field label="Return">
                  <Input
                    className="h-8"
                    value={draft.returnType}
                    disabled={isPublishedLocked}
                    onChange={(e) => setDraft({ ...draft, returnType: e.target.value })}
                  />
                </Field>
                <Field label="Currency">
                  <Input
                    className="h-8"
                    value={draft.currencyCode}
                    disabled={isPublishedLocked}
                    onChange={(e) =>
                      setDraft({ ...draft, currencyCode: e.target.value.toUpperCase() })
                    }
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Precision">
                  <Input
                    type="number"
                    className="h-8"
                    value={draft.precision}
                    disabled={isPublishedLocked}
                    onChange={(e) =>
                      setDraft({ ...draft, precision: Number(e.target.value) || 0 })
                    }
                  />
                </Field>
                <Field label="Rounding">
                  <Select
                    value={draft.rounding}
                    onValueChange={(rounding) => setDraft({ ...draft, rounding })}
                    disabled={isPublishedLocked}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROUNDING_OPTIONS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Effective From">
                  <Input
                    type="date"
                    className="h-8"
                    value={draft.effectiveFrom}
                    disabled={isPublishedLocked}
                    onChange={(e) => setDraft({ ...draft, effectiveFrom: e.target.value })}
                  />
                </Field>
                <Field label="Effective To">
                  <Input
                    type="date"
                    className="h-8"
                    value={draft.effectiveTo}
                    disabled={isPublishedLocked}
                    onChange={(e) => setDraft({ ...draft, effectiveTo: e.target.value })}
                  />
                </Field>
              </div>
            </CollapsibleContent>
          </Collapsible>

          <div className="border-t pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <FlaskConical className="h-3.5 w-3.5" />
              Test Run
            </p>
            <div className="space-y-2">
              {(usedVars.length ? usedVars : Object.keys(testInputs)).map((code) => (
                <Field key={code} label={code}>
                  <Input
                    type="number"
                    className="h-8 font-mono text-xs"
                    value={testInputs[code] ?? ''}
                    onChange={(e) =>
                      setTestInputs((prev) => ({ ...prev, [code]: e.target.value }))
                    }
                  />
                </Field>
              ))}
              <Button
                type="button"
                size="sm"
                className="w-full"
                disabled={busy}
                onClick={() => void onTestRun()}
              >
                Run Test
              </Button>
              {testResult ? (
                <div
                  className={cn(
                    'rounded-md border px-3 py-2 text-sm',
                    testResult.success
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                      : 'border-destructive/30 bg-destructive/5 text-destructive',
                  )}
                >
                  {testResult.success ? (
                    <>
                      <p>
                        Result:{' '}
                        <span className="font-semibold">
                          {testResult.result?.toLocaleString(undefined, {
                            minimumFractionDigits: draft.precision,
                            maximumFractionDigits: draft.precision,
                          })}{' '}
                          {draft.currencyCode}
                        </span>
                      </p>
                      {testResult.breakdown ? (
                        <ul className="mt-2 space-y-0.5 text-[11px] text-muted-foreground">
                          {testResult.breakdown.tdsBreakdown ? (
                            <>
                              <li>
                                Regime:{' '}
                                <span className="font-medium text-foreground">
                                  {testResult.breakdown.tdsBreakdown.selectedRegime} (
                                  {testResult.breakdown.tdsBreakdown.financialYear})
                                </span>
                              </li>
                              <li>
                                Annual gross salary:{' '}
                                <span className="font-medium text-foreground">
                                  ₹{testResult.breakdown.tdsBreakdown.annualGross.toLocaleString('en-IN')}
                                </span>
                              </li>
                              <li>
                                Standard + eligible deductions:{' '}
                                <span className="font-medium text-foreground">
                                  ₹
                                  {testResult.breakdown.tdsBreakdown.standardDeduction.toLocaleString(
                                    'en-IN',
                                  )}
                                  {testResult.breakdown.tdsBreakdown.eligibleDeductions > 0
                                    ? ` + ₹${testResult.breakdown.tdsBreakdown.eligibleDeductions.toLocaleString('en-IN')}`
                                    : ''}
                                </span>
                              </li>
                              <li>
                                Taxable annual income:{' '}
                                <span className="font-medium text-foreground">
                                  ₹
                                  {testResult.breakdown.tdsBreakdown.taxableAnnualIncome.toLocaleString(
                                    'en-IN',
                                  )}
                                </span>
                              </li>
                              <li>
                                Tax before rebate / relief:{' '}
                                <span className="font-medium text-foreground">
                                  ₹
                                  {testResult.breakdown.tdsBreakdown.taxBeforeRebateAndRelief.toLocaleString(
                                    'en-IN',
                                  )}
                                </span>
                              </li>
                              <li>
                                Rebate / Marginal relief:{' '}
                                <span className="font-medium text-foreground">
                                  ₹{testResult.breakdown.tdsBreakdown.rebate.toLocaleString('en-IN')}{' '}
                                  / ₹
                                  {testResult.breakdown.tdsBreakdown.marginalRelief.toLocaleString(
                                    'en-IN',
                                  )}
                                </span>
                              </li>
                              <li>
                                Cess ({testResult.breakdown.tdsBreakdown.cessPercent}%):{' '}
                                <span className="font-medium text-foreground">
                                  ₹{testResult.breakdown.tdsBreakdown.cess.toLocaleString('en-IN')}
                                </span>
                              </li>
                              <li>
                                Total annual tax:{' '}
                                <span className="font-medium text-foreground">
                                  ₹
                                  {testResult.breakdown.tdsBreakdown.totalAnnualTax.toLocaleString(
                                    'en-IN',
                                  )}
                                </span>
                              </li>
                              <li>
                                Previous TDS / Remaining liability:{' '}
                                <span className="font-medium text-foreground">
                                  ₹
                                  {testResult.breakdown.tdsBreakdown.tdsAlreadyDeducted.toLocaleString(
                                    'en-IN',
                                  )}{' '}
                                  / ₹
                                  {testResult.breakdown.tdsBreakdown.remainingAnnualLiability.toLocaleString(
                                    'en-IN',
                                  )}
                                </span>
                              </li>
                              <li>
                                Monthly TDS ({testResult.breakdown.tdsBreakdown.remainingMonths} mo):{' '}
                                <span className="font-semibold text-foreground">
                                  ₹
                                  {testResult.breakdown.tdsBreakdown.monthlyTds.toLocaleString(
                                    'en-IN',
                                  )}
                                </span>
                              </li>
                              {testResult.breakdown.tdsBreakdown.slabBreakdown.length > 0 ? (
                                <li className="pt-1">
                                  <span className="font-medium text-foreground">Slab breakdown:</span>
                                  <ul className="mt-0.5 space-y-0.5 pl-3">
                                    {testResult.breakdown.tdsBreakdown.slabBreakdown
                                      .filter((s) => s.taxableAmount > 0)
                                      .map((s, idx) => (
                                        <li key={idx}>
                                          {s.label} @ {s.ratePercent}% on ₹
                                          {s.taxableAmount.toLocaleString('en-IN')} = ₹
                                          {s.taxAmount.toLocaleString('en-IN')}
                                        </li>
                                      ))}
                                  </ul>
                                </li>
                              ) : null}
                            </>
                          ) : testResult.breakdown.assessmentPeriodKey ||
                          testResult.breakdown.halfYearlyLiability != null ? (
                            <>
                              <li>
                                Monthly PT wage:{' '}
                                <span className="font-medium text-foreground">
                                  {testResult.breakdown.eligibleWage?.toLocaleString(undefined, {
                                    minimumFractionDigits: draft.precision,
                                    maximumFractionDigits: draft.precision,
                                  })}
                                </span>
                              </li>
                              <li>
                                Half-yearly accumulated wage:{' '}
                                <span className="font-medium text-foreground">
                                  {testResult.breakdown.halfYearlyAccumulatedWage?.toLocaleString(
                                    undefined,
                                    {
                                      minimumFractionDigits: draft.precision,
                                      maximumFractionDigits: draft.precision,
                                    },
                                  )}
                                </span>
                              </li>
                              <li>
                                Selected slab / liability:{' '}
                                <span className="font-medium text-foreground">
                                  {testResult.breakdown.selectedSlabAmount?.toLocaleString(undefined, {
                                    minimumFractionDigits: draft.precision,
                                    maximumFractionDigits: draft.precision,
                                  })}{' '}
                                  /{' '}
                                  {testResult.breakdown.halfYearlyLiability?.toLocaleString(undefined, {
                                    minimumFractionDigits: draft.precision,
                                    maximumFractionDigits: draft.precision,
                                  })}
                                </span>
                              </li>
                              <li>
                                Monthly deduction:{' '}
                                <span className="font-medium text-foreground">
                                  {testResult.breakdown.monthlyDeduction?.toLocaleString(undefined, {
                                    minimumFractionDigits: draft.precision,
                                    maximumFractionDigits: draft.precision,
                                  })}
                                </span>
                              </li>
                              <li>
                                Remaining balance:{' '}
                                <span className="font-medium text-foreground">
                                  {testResult.breakdown.remainingLiability?.toLocaleString(undefined, {
                                    minimumFractionDigits: draft.precision,
                                    maximumFractionDigits: draft.precision,
                                  })}
                                </span>
                              </li>
                              {testResult.breakdown.assessmentPeriodKey ? (
                                <li>Period: {testResult.breakdown.assessmentPeriodKey}</li>
                              ) : null}
                              {testResult.breakdown.monthAction ? (
                                <li>Action: {testResult.breakdown.monthAction}</li>
                              ) : null}
                            </>
                          ) : (
                            <>
                              <li>
                                ESI eligible wage:{' '}
                                <span className="font-medium text-foreground">
                                  {testResult.breakdown.eligibleWage?.toLocaleString(undefined, {
                                    minimumFractionDigits: draft.precision,
                                    maximumFractionDigits: draft.precision,
                                  })}
                                </span>
                              </li>
                              <li>
                                Eligibility:{' '}
                                <span className="font-medium text-foreground">
                                  {(testResult.breakdown.eligible ?? 0) >= 1
                                    ? 'Eligible'
                                    : 'Not eligible'}
                                </span>
                              </li>
                              <li>
                                Employee ESI:{' '}
                                <span className="font-medium text-foreground">
                                  {testResult.breakdown.employeeContribution?.toLocaleString(
                                    undefined,
                                    {
                                      minimumFractionDigits: draft.precision,
                                      maximumFractionDigits: draft.precision,
                                    },
                                  )}
                                </span>
                              </li>
                              <li>
                                Employer ESI (excluded from net pay):{' '}
                                <span className="font-medium text-foreground">
                                  {testResult.breakdown.employerContribution?.toLocaleString(
                                    undefined,
                                    {
                                      minimumFractionDigits: draft.precision,
                                      maximumFractionDigits: draft.precision,
                                    },
                                  )}
                                </span>
                              </li>
                            </>
                          )}
                          {testResult.breakdown.notes ? (
                            <li>{testResult.breakdown.notes}</li>
                          ) : null}
                        </ul>
                      ) : null}
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Breakdown · steps {testResult.steps} · depth {testResult.depth}
                        {testResult.expressionPreview
                          ? ` · ${testResult.expressionPreview}`
                          : expressionPreview
                            ? ` · ${expressionPreview}`
                            : ''}
                      </p>
                    </>
                  ) : (
                    <p className="flex items-start gap-1.5">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      {testResult.error}
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-[11px] tracking-wide text-muted-foreground uppercase">{label}</Label>
      {children}
    </div>
  );
}
