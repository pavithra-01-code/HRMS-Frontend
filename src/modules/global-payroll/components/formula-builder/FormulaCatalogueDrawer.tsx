import {
  AlertTriangle,
  Calculator,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Coins,
  Copy,
  FileCheck2,
  Gavel,
  HeartPulse,
  Info,
  Layers,
  Percent,
  Play,
  Plus,
  Save,
  Send,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  Wallet,
  X,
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
  GlobalPayrollComponentListItem,
  GlobalPayrollFormulaFunction,
  GlobalPayrollFormulaListItem,
  GlobalPayrollFormulaValidation,
  GlobalPayrollFormulaVariable,
} from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  useCreateComponentVersion,
  useCreateFormulaVersion,
  useCreateStatutoryRuleVersion,
  useGlobalPayrollComponent,
  useGlobalPayrollFormula,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollStatutoryRule,
  useGlobalPayrollStatutoryRules,
  usePublishFormula,
  usePublishStatutoryRule,
  useSaveGlobalPayrollComponent,
  useSaveGlobalPayrollFormula,
  useSaveGlobalPayrollStatutoryRule,
  useTestRunFormula,
  useValidateFormula,
} from '../../hooks/useGlobalPayroll';
import {
  OPERATOR_TOOLBAR,
  ROUNDING_OPTIONS,
  collectVariables,
  createBalanceTemplate,
  createCapFloorTemplate,
  createDirectInputTemplate,
  createEmptyConditional,
  createFixedAmountTemplate,
  createPercentageTemplate,
  parseAst,
  previewAst,
  serializeAst,
} from '../../utils/formulaAst';
import {
  UAE_TEST_INPUT_DEFAULTS,
  checkDuplicateRuleMapping,
  type FormulaCatalogueRow,
} from '../../utils/formulaCatalogueHelpers';
import {
  UaeDamageRecoveryConfigSection,
  UaeDamageRecoveryGuidedFormulaCards,
  UaeDamageRecoveryTestBreakdownPanel,
} from './UaeDamageRecoveryGuidedPanels';
import {
  DAMAGE_RECOVERY_BASIS_OPTIONS,
  DAMAGE_RECOVERY_CALC_METHODS,
  DAMAGE_RECOVERY_PERIOD_OPTIONS,
  DAMAGE_RECOVERY_ROUNDING_OPTIONS,
  buildDamageRecoveryPlainExplanation,
  buildUaeDamageRecoveryFormulaAst,
  canRepresentDamageRecoveryAstInGuided,
  defaultUaeDamageRecoveryConfig,
  isDamageRecoveryComponent,
  parseDamageRecoveryConfigFromNotes,
  serializeDamageRecoveryNotes,
  validateUaeDamageRecoveryConfig,
  type DamageRecoveryCalcMethod,
  type DamageRecoveryDeductionBasis,
  type DamageRecoveryPeriod,
  type DamageRecoveryRounding,
  type UaeDamageRecoveryConfig,
} from '../../utils/uaeDamageRecoveryConfig';
import {
  createDefaultUaeDeductionConfig,
  parseUaeDeductionConfigJson,
  serializeUaeDeductionConfigJson,
  type UaeDeductionConfig,
} from '../../utils/uaeDeductionConfig';
import {
  buildFixedEarningAst,
  buildFixedEarningExplanation,
  canRepresentFixedEarningAstInGuided,
  checkOverlappingEffectiveDates,
  createDefaultFixedEarningState,
  hydrateFixedEarningFromAst,
  isUaeFixedEarningComponent,
  validateFixedEarningConfig,
  type UaeFixedEarningGuidedState,
} from '../../utils/uaeFixedEarningsConfig';
import { AstNodeEditor } from './AstNodeEditor';
import { UaeFixedEarningGuidedPanel } from './UaeFixedEarningGuidedPanel';
import { UaeVariableEarningGuidedPanel } from './UaeVariableEarningGuidedPanel';
import {
  buildIndiaPtAst,
  buildIndiaPtReadableFormula,
  computeIndiaPtBreakdown,
  createDefaultIndiaPtState,
  getPtExemptThreshold,
  isIndiaPtComponent,
  serializeIndiaPtRatesJson,
  serializePtSlabsJson,
  validatePtSlabs,
  type IndiaPtGuidedState,
  type PtDeductionStrategy,
  type PtWageBasis,
} from '../../utils/ptSlabs';
import { PtSlabConfigurationEditor } from '../PtSlabConfigurationEditor';
import { TdsSlabConfigurationEditor } from '../TdsSlabConfigurationEditor';
import {
  INDIA_TDS_EMPLOYEE_CATEGORIES,
  INDIA_TDS_TAXABLE_COMPONENTS,
  TDS_FINANCIAL_YEARS,
  buildIndiaTdsAst,
  buildIndiaTdsReadableFormula,
  createDefaultTdsConfig,
  isIndiaTdsComponent,
  parseTdsConfigJson,
  serializeTdsConfigJson,
  serializeTdsRatesJson,
  validateTdsConfig,
  type TdsConfigDocument,
  type TdsRegimeKey,
} from '../../utils/tdsSlabs';
import {
  IndiaTdsCalculationVisibilityPanel,
  IndiaTdsTestInputsForm,
  createDefaultIndiaTdsTestState,
  type IndiaTdsTestState,
} from './IndiaTdsTestPreviewPanel';
import {
  DEFAULT_ESI_CATALOG_COMPONENTS,
  INDIA_ESI_DISCLAIMER,
  INDIA_ESI_EMPLOYEE_CATEGORIES,
  buildIndiaEsiAst,
  buildIndiaEsiReadableFormula,
  createDefaultIndiaEsiState,
  isIndiaEsiComponent,
  parseIndiaEsiConfig,
  serializeIndiaEsiRatesJson,
  toEsiVariableName,
  validateIndiaEsiConfig,
  type EsiRoundingOption,
  type IndiaEsiGuidedState,
} from '../../utils/indiaEsiConfig';
import {
  IndiaEsiCalculationVisibilityPanel,
  IndiaEsiTestInputsForm,
  createDefaultIndiaEsiTestState,
  type IndiaEsiTestState,
} from './IndiaEsiTestPreviewPanel';
import {
  buildUaeLeaveEncashmentAst,
  buildUaeLeaveEncashmentReadableFormula,
  createDefaultUaeLeaveEncashmentState,
  hydrateUaeLeaveEncashmentFromAst,
  isUaeLeaveEncashmentComponent,
  validateUaeLeaveEncashmentState,
  type UaeLeaveEncashmentGuidedState,
} from '../../utils/uaeLeaveEncashmentConfig';
import {
  UaeLeaveEncashmentTestInputsForm,
  UaeLeaveEncashmentVisibilityPanel,
  createDefaultUaeLeaveEncashmentTestState,
  type UaeLeaveEncashmentTestState,
} from './UaeLeaveEncashmentTestPreviewPanel';
import {
  buildUaeOvertimeAst,
  buildUaeOvertimeReadableFormula,
  createDefaultUaeOvertimeState,
  hydrateUaeOvertimeFromAst,
  isUaeOvertimeComponent,
  multiplierToPremium,
  premiumToMultiplier,
  validateUaeOvertimeState,
  type RestDayCompensationMethod,
  type UaeOvertimeGuidedState,
  type UaeOvertimeRuleTab,
} from '../../utils/uaeOvertimeConfig';
import {
  UaeOvertimeTestInputsForm,
  UaeOvertimeVisibilityPanel,
  createDefaultUaeOvertimeTestState,
  type UaeOvertimeTestState,
} from './UaeOvertimeTestPreviewPanel';
import {
  UAE_DEDUCTION_METHOD_OPTIONS,
  UAE_LOAN_TYPE_OPTIONS,
  UAE_RECOVERY_FREQUENCY_OPTIONS,
  buildUaeGuidedDeductionAst,
  buildUaeGuidedDeductionReadableFormula,
  createDefaultUaeGuidedDeductionState,
  resolveUaeGuidedDeductionType,
  validateUaeGuidedDeductionState,
  type UaeDeductionCalcMethod,
  type UaeGuidedDeductionState,
  type UaeRecoveryFrequency,
} from '../../utils/uaeGuidedDeductionConfig';
import {
  UaeDeductionTestInputsForm,
  UaeDeductionVisibilityPanel,
  createDefaultUaeDeductionTestState,
  type UaeDeductionTestState,
} from './UaeDeductionTestPreviewPanel';
import {
  INDIA_PF_WAGE_BASE_OPTIONS,
  buildIndiaPfAst,
  buildIndiaPfExplanation,
  buildIndiaPfReadableFormula,
  computeIndiaPfBreakdown,
  createDefaultIndiaPfState,
  hydrateIndiaPfFromAst,
  isIndiaPfComponent,
  validateIndiaPfConfig,
  type IndiaPfGuidedState,
  type IndiaPfWageBaseOption,
} from '../../utils/indiaPfConfig';
import {
  VARIABLE_PAYOUT_FREQUENCIES,
  buildVariableEarningAst,
  buildVariableEarningExplanation,
  canRepresentVariableEarningAstInGuided,
  createDefaultVariableEarningState,
  hydrateVariableEarningFromAst,
  isSalesIncentiveComponent,
  isUaeVariableEarningComponent,
  validateVariableEarningConfig,
  type UaeVariableEarningGuidedState,
  type VariablePayoutFrequency,
} from '../../utils/uaeVariableEarningsConfig';

export type DrawerMode = 'existing' | 'create';
export type DrawerTab = 'configuration' | 'formula' | 'eligibility' | 'test';

export interface FormulaCatalogueDrawerProps {
  open: boolean;
  mode: DrawerMode;
  onModeChange: (mode: DrawerMode) => void;
  selectedRow: FormulaCatalogueRow | null;
  countryCode: string;
  currencyCode: string;
  components: GlobalPayrollComponentListItem[];
  formulas: GlobalPayrollFormulaListItem[];
  variables: GlobalPayrollFormulaVariable[];
  functions: GlobalPayrollFormulaFunction[];
  initialTab?: DrawerTab;
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onSaved?: (formulaId: string) => void;
}

function formatMoney(amount: number | null | undefined, currency = 'AED'): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return `${currency} 0.00`;
  }
  return `${currency} ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function componentIcon(code: string) {
  const c = code.toUpperCase();
  if (c.includes('DAMAGE')) return Coins;
  if (c.includes('FINE')) return Gavel;
  if (c.includes('HEALTH')) return HeartPulse;
  if (c.includes('ADVANCE') || c.includes('LOAN')) return Wallet;
  return Layers;
}

function extractBalanceFromAst(node: FormulaAstNode): {
  baseVar: string;
  parts: string[];
  floorZero: boolean;
} | null {
  let inner = node;
  let floorZero = false;
  if (
    inner.kind === 'function' &&
    inner.name.toLowerCase() === 'max' &&
    inner.arguments.length === 2
  ) {
    const [a, b] = inner.arguments;
    if (a?.kind === 'literal' && (a.number ?? 0) === 0 && b) {
      inner = b;
      floorZero = true;
    } else if (b?.kind === 'literal' && (b.number ?? 0) === 0 && a) {
      inner = a;
      floorZero = true;
    }
  }
  if (inner.kind !== 'binary' || inner.operator !== '-') return null;

  // Pattern A: Base - (Part1 + Part2 + ...)
  if (inner.left.kind === 'variable') {
    const parts: string[] = [];
    const collectAdds = (n: FormulaAstNode): boolean => {
      if (n.kind === 'variable') {
        parts.push(n.name);
        return true;
      }
      if (n.kind === 'binary' && n.operator === '+') {
        return collectAdds(n.left) && collectAdds(n.right);
      }
      return false;
    };
    if (collectAdds(inner.right) && parts.length > 0) {
      return { baseVar: inner.left.name, parts, floorZero };
    }
  }

  // Pattern B: ((Base - Part1) - Part2) - Part3
  const chainedParts: string[] = [];
  let cursor: FormulaAstNode = inner;
  while (cursor.kind === 'binary' && cursor.operator === '-') {
    if (cursor.right.kind !== 'variable') return null;
    chainedParts.unshift(cursor.right.name);
    cursor = cursor.left;
  }
  if (cursor.kind === 'variable' && chainedParts.length > 0) {
    return { baseVar: cursor.name, parts: chainedParts, floorZero };
  }
  return null;
}

export function FormulaCatalogueDrawer({
  open,
  mode,
  onModeChange,
  selectedRow,
  countryCode,
  currencyCode,
  components,
  formulas,
  variables,
  functions,
  initialTab = 'configuration',
  onClose,
  onDirtyChange,
  onSaved,
}: FormulaCatalogueDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>(initialTab);
  const [formulaEditMode, setFormulaEditMode] = useState<'guided' | 'advanced'>('guided');
  const [guidedWarning, setGuidedWarning] = useState<string | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(true);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [copiedPreview, setCopiedPreview] = useState(false);
  const [helperPanel, setHelperPanel] = useState<'variables' | 'functions' | 'operators' | null>(
    null,
  );
  const [applyMaxLimit, setApplyMaxLimit] = useState(true);
  const [applyOnlyActiveEmployees, setApplyOnlyActiveEmployees] = useState(true);
  const [recoverySource, setRecoverySource] = useState('Input.ApprovedDamageRecovery');
  const [probationPolicy, setProbationPolicy] = useState('All Employees');
  const [selectedConfigFormulaId, setSelectedConfigFormulaId] = useState<string | null>(null);
  const [fixedState, setFixedState] = useState<UaeFixedEarningGuidedState>(() =>
    createDefaultFixedEarningState('BASIC'),
  );
  const [varState, setVarState] = useState<UaeVariableEarningGuidedState>(() =>
    createDefaultVariableEarningState('SALES_INCENTIVE'),
  );
  const [pfState, setPfState] = useState<IndiaPfGuidedState>(() => createDefaultIndiaPfState());
  const [ptState, setPtState] = useState<IndiaPtGuidedState>(() => createDefaultIndiaPtState());
  const [ptTestMonth, setPtTestMonth] = useState(1);
  const [ptAlreadyPaid, setPtAlreadyPaid] = useState('0');
  const [tdsConfig, setTdsConfig] = useState<TdsConfigDocument>(() => createDefaultTdsConfig());
  const [tdsTestState, setTdsTestState] = useState<IndiaTdsTestState>(() =>
    createDefaultIndiaTdsTestState('New'),
  );
  const [esiState, setEsiState] = useState<IndiaEsiGuidedState>(() =>
    createDefaultIndiaEsiState(),
  );
  const [esiTestState, setEsiTestState] = useState<IndiaEsiTestState>(() =>
    createDefaultIndiaEsiTestState(),
  );
  const [leState, setLeState] = useState<UaeLeaveEncashmentGuidedState>(() =>
    createDefaultUaeLeaveEncashmentState(),
  );
  const [leTestState, setLeTestState] = useState<UaeLeaveEncashmentTestState>(() =>
    createDefaultUaeLeaveEncashmentTestState(30),
  );
  const [otState, setOtState] = useState<UaeOvertimeGuidedState>(() =>
    createDefaultUaeOvertimeState(),
  );
  const [otRuleTab, setOtRuleTab] = useState<UaeOvertimeRuleTab>('normal');
  const [otTestState, setOtTestState] = useState<UaeOvertimeTestState>(() =>
    createDefaultUaeOvertimeTestState(),
  );
  const [uaeDedState, setUaeDedState] = useState<UaeGuidedDeductionState>(() =>
    createDefaultUaeGuidedDeductionState('SalaryAdvance'),
  );
  const [uaeDedTestState, setUaeDedTestState] = useState<UaeDeductionTestState>(() =>
    createDefaultUaeDeductionTestState(createDefaultUaeGuidedDeductionState('SalaryAdvance')),
  );

  // Live backend queries
  const formulaId =
    mode === 'existing' ? selectedConfigFormulaId ?? selectedRow?.formula?.id ?? null : null;
  const componentId = mode === 'existing' ? selectedRow?.component?.id ?? null : null;
  const formulaDetail = useGlobalPayrollFormula(formulaId);
  const componentDetail = useGlobalPayrollComponent(componentId);
  const legalEntities = useGlobalPayrollLegalEntities({ countryCode });

  // Mutations
  const saveFormula = useSaveGlobalPayrollFormula();
  const createFormulaVersion = useCreateFormulaVersion();
  const validateFormula = useValidateFormula();
  const publishFormula = usePublishFormula();
  const testRunFormula = useTestRunFormula();
  const saveComponent = useSaveGlobalPayrollComponent();
  const createComponentVersion = useCreateComponentVersion();
  const statutoryRulesQuery = useGlobalPayrollStatutoryRules({ countryCode });
  const saveStatutoryRule = useSaveGlobalPayrollStatutoryRule();
  const createStatutoryRuleVersion = useCreateStatutoryRuleVersion();
  const publishStatutoryRule = usePublishStatutoryRule();

  // Create-new-rule metadata state
  const [newCompCode, setNewCompCode] = useState('');
  const [newFormulaCode, setNewFormulaCode] = useState('');
  const [newFormulaName, setNewFormulaName] = useState('');
  const [newCategory, setNewCategory] = useState('Employee Deductions');
  const [newFormulaType, setNewFormulaType] = useState('Formula');

  // Shared formula metadata
  const [effectiveFrom, setEffectiveFrom] = useState('2025-01-01');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [precision, setPrecision] = useState(2);
  const [rounding, setRounding] = useState('HalfUp');
  const [employmentType, setEmploymentType] = useState('All Types');

  // Damage Recovery config state
  const [drConfig, setDrConfig] = useState<UaeDamageRecoveryConfig>(() =>
    defaultUaeDamageRecoveryConfig(),
  );
  const [drTestEmployee, setDrTestEmployee] = useState('Sample UAE Employee');

  // Generic / UAE Deduction component config state (persisted to component EligibilityJson)
  const [dedConfig, setDedConfig] = useState<UaeDeductionConfig>(() =>
    createDefaultUaeDeductionConfig('DAMAGE_RECOVERY'),
  );

  // Guided template state for non-Damage-Recovery formulas
  const [genericTemplate, setGenericTemplate] = useState<
    'Percentage' | 'Fixed' | 'DirectInput' | 'CapFloor' | 'Balance'
  >('DirectInput');
  const [genericBaseVar, setGenericBaseVar] = useState('Salary.Basic');
  const [genericPct, setGenericPct] = useState('5');
  const [genericFixed, setGenericFixed] = useState('0');
  const [genericDirectVar, setGenericDirectVar] = useState('Input.ApprovedFineAmount');
  const [genericCapMax, setGenericCapMax] = useState('5000');
  const [genericBalanceBase, setGenericBalanceBase] = useState('Salary.Gross');
  const [genericBalanceParts, setGenericBalanceParts] = useState<string[]>([
    'Component.BASIC',
    'Component.HRA',
    'Component.LTA',
  ]);
  const [genericBalanceFloorZero, setGenericBalanceFloorZero] = useState(false);
  const [overviewCategory, setOverviewCategory] = useState('Earnings');
  const [overviewStatus, setOverviewStatus] = useState<'Active' | 'Inactive' | 'Draft'>('Active');
  const [overviewCountryCurrency, setOverviewCountryCurrency] = useState(
    `${countryCode}|${currencyCode}`,
  );

  // Live AST
  const [ast, setAst] = useState<FormulaAstNode>(() =>
    buildUaeDamageRecoveryFormulaAst(defaultUaeDamageRecoveryConfig()),
  );

  // Test & Preview inputs (always reset cleanly when switching formula)
  const [testInputs, setTestInputs] = useState<Record<string, string>>({});
  const [testApprovedFlag, setTestApprovedFlag] = useState(true);
  const [testDuplicateFlag, setTestDuplicateFlag] = useState(false);
  const [testResult, setTestResult] = useState<FormulaTestRunResult | null>(null);
  const [validationResult, setValidationResult] = useState<GlobalPayrollFormulaValidation | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const activeComponentCode =
    mode === 'create'
      ? newCompCode.trim().toUpperCase()
      : selectedRow?.componentCode ?? '';
  const activeFormulaCode =
    mode === 'create'
      ? newFormulaCode.trim().toUpperCase()
      : (selectedConfigFormulaId ? formulaDetail.data?.code : null) ??
        selectedRow?.formulaCode ??
        '';
  const activeName =
    mode === 'create'
      ? newFormulaName.trim() || 'New Rule'
      : (selectedConfigFormulaId ? formulaDetail.data?.name : null) ??
        selectedRow?.name ??
        'Formula';

  const isDamageRecovery = isDamageRecoveryComponent(activeComponentCode, activeFormulaCode);
  // UAE-only guided panels: never apply UAE BASIC/HOUSING/TRANSPORT/OTHER or SALES/VARIABLE_PAY
  // rules to other countries (e.g. India BASIC must stay a plain Earnings component).
  const isAeCountry = (countryCode || '').trim().toUpperCase() === 'AE';
  const isFixedEarning =
    isAeCountry && isUaeFixedEarningComponent(activeComponentCode, activeFormulaCode);
  const isVariableEarning =
    isAeCountry && isUaeVariableEarningComponent(activeComponentCode, activeFormulaCode);
  const isSalesIncentive = isSalesIncentiveComponent(activeComponentCode, activeFormulaCode);
  const isUaeLeaveEncashment = isUaeLeaveEncashmentComponent(
    countryCode,
    activeComponentCode,
    activeFormulaCode,
  );
  const isUaeOvertime = isUaeOvertimeComponent(
    countryCode,
    activeComponentCode,
    activeFormulaCode,
  );
  const uaeGuidedDeductionType = resolveUaeGuidedDeductionType(
    countryCode,
    activeComponentCode,
    activeFormulaCode,
  );
  const isUaeGuidedDeduction = uaeGuidedDeductionType !== null;
  const isIndiaPf = isIndiaPfComponent(activeComponentCode, activeFormulaCode, countryCode);
  const isIndiaPt = isIndiaPtComponent(activeComponentCode, activeFormulaCode, countryCode);
  const isIndiaEsi = isIndiaEsiComponent(
    countryCode,
    activeComponentCode,
    activeFormulaCode,
    selectedRow?.formula?.mappedComponentCode || selectedRow?.component?.formulaReference,
  );
  const isIndiaTds = isIndiaTdsComponent(
    countryCode,
    activeComponentCode,
    activeFormulaCode,
    selectedRow?.formula?.mappedComponentCode || selectedRow?.component?.formulaReference,
  );
  const linkedEsiRuleId = useMemo(() => {
    if (!isIndiaEsi) return null;
    const ruleCode = (
      selectedRow?.formula?.mappedComponentCode ||
      selectedRow?.component?.formulaReference ||
      'ESI-IN'
    ).toUpperCase();
    const match = (statutoryRulesQuery.data ?? []).find(
      (r) => r.code.toUpperCase() === ruleCode || r.ruleType.toUpperCase() === 'ESI',
    );
    return match?.id ?? null;
  }, [isIndiaEsi, selectedRow, statutoryRulesQuery.data]);
  const linkedEsiRuleDetail = useGlobalPayrollStatutoryRule(linkedEsiRuleId);

  useEffect(() => {
    if (!open || !isIndiaEsi || !linkedEsiRuleDetail.data?.currentVersion) return;
    const ver = linkedEsiRuleDetail.data.currentVersion;
    const parsedEsi = parseIndiaEsiConfig(
      ver.wageCeiling,
      ver.employeeRate,
      ver.employerRate,
      ver.ratesJson,
    );
    setEsiState(parsedEsi);
  }, [open, isIndiaEsi, linkedEsiRuleDetail.data?.id, linkedEsiRuleDetail.data?.currentVersion]);

  const linkedTdsRuleId = useMemo(() => {
    if (!isIndiaTds) return null;
    const ruleCode = (
      selectedRow?.formula?.mappedComponentCode ||
      selectedRow?.component?.formulaReference ||
      'TDS-IN'
    ).toUpperCase();
    const match = (statutoryRulesQuery.data ?? []).find(
      (r) => r.code.toUpperCase() === ruleCode || r.ruleType.toUpperCase() === 'TDS',
    );
    return match?.id ?? null;
  }, [isIndiaTds, selectedRow, statutoryRulesQuery.data]);
  const linkedTdsRuleDetail = useGlobalPayrollStatutoryRule(linkedTdsRuleId);

  useEffect(() => {
    if (!open || !isIndiaTds || !linkedTdsRuleDetail.data?.currentVersion) return;
    const parsedTds = parseTdsConfigJson(
      linkedTdsRuleDetail.data.currentVersion.slabsJson,
      linkedTdsRuleDetail.data.currentVersion.ratesJson,
    );
    setTdsConfig(parsedTds);
  }, [open, isIndiaTds, linkedTdsRuleDetail.data?.id, linkedTdsRuleDetail.data?.currentVersion]);

  const isGenericEarning =
    !isDamageRecovery &&
    !isFixedEarning &&
    !isVariableEarning &&
    !isUaeLeaveEncashment &&
    !isUaeOvertime &&
    !isUaeGuidedDeduction &&
    !isIndiaPf &&
    !isIndiaPt &&
    !isIndiaEsi &&
    !isIndiaTds &&
    !selectedRow?.isDeduction;
  const componentFormulas = useMemo(() => {
    const code = (selectedRow?.componentCode ?? '').trim().toUpperCase();
    if (!code) return [];
    return formulas.filter((f) => (f.mappedComponentCode ?? '').toUpperCase() === code);
  }, [formulas, selectedRow?.componentCode]);
  const isPublishedFormula =
    mode === 'existing' &&
    (formulaDetail.data?.status?.toLowerCase() === 'published' ||
      selectedRow?.isPublished === true);

  // Duplicate checks apply only when creating a brand-new rule, never when editing an existing configuration
  const duplicateCheck = useMemo(() => {
    if (mode !== 'create') {
      return { duplicateFormulaCode: null, duplicatePublishedMapping: null };
    }
    return checkDuplicateRuleMapping({
      formulaCode: activeFormulaCode,
      componentCode: activeComponentCode,
      editingFormulaId: null,
      formulas,
    });
  }, [activeFormulaCode, activeComponentCode, mode, formulas]);

  // Sync initialTab when prop changes
  useEffect(() => {
    setActiveTab(initialTab);
    setSelectedConfigFormulaId(null);
  }, [initialTab, selectedRow?.rowKey, mode]);

  // Propagate dirty flag
  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  // Hydrate drawer when selectedRow or mode or detail data changes
  useEffect(() => {
    if (!open) return;

    // Reset transient test/validation feedback on switch
    setTestResult(null);
    setValidationResult(null);
    setStatusMessage(null);
    setErrorMessage(null);
    setGuidedWarning(null);
    setIsDirty(false);

    if (mode === 'create') {
      const defDr = defaultUaeDamageRecoveryConfig();
      setNewCompCode('');
      setNewFormulaCode('');
      setNewFormulaName('');
      setNewCategory('Employee Deductions');
      setNewFormulaType('Formula');
      setEffectiveFrom('2025-01-01');
      setEffectiveTo('');
      setPrecision(2);
      setRounding('HalfUp');
      setDrConfig(defDr);
      setDedConfig(createDefaultUaeDeductionConfig(''));
      setAst(buildUaeDamageRecoveryFormulaAst(defDr));
      setFormulaEditMode('guided');
      setTestApprovedFlag(true);
      setTestDuplicateFlag(false);
      setTestInputs({
        'Input.ApprovedDamageRecovery': '20000',
        'Input.DamageOutstandingBalance': '20000',
        'Config.MonthlyDamageLimit': '5000',
      });
      return;
    }

    if (!selectedRow) return;

    const detail = formulaDetail.data;
    const compVer = componentDetail.data?.currentVersion;

    // Hydrate component-level deduction/eligibility JSON
    const parsedDed = parseUaeDeductionConfigJson(
      selectedRow.componentCode,
      compVer?.eligibilityJson,
    );
    setDedConfig(parsedDed);

    // Hydrate formula-level metadata
    const currentVer = detail?.currentVersion;
    setEffectiveFrom(
      currentVer?.effectiveFrom?.slice(0, 10) ||
        selectedRow.component?.effectiveFrom?.slice(0, 10) ||
        '2025-01-01',
    );
    setEffectiveTo(currentVer?.effectiveTo?.slice(0, 10) || '');
    setOverviewCategory(selectedRow.category || (isAeCountry ? 'Fixed Earnings' : 'Earnings'));
    const rawStat = (formulaDetail.data?.status || selectedRow.rawStatus || selectedRow.status || 'Active').toLowerCase();
    setOverviewStatus(
      rawStat === 'inactive' || rawStat === 'archived'
        ? 'Inactive'
        : rawStat === 'draft'
          ? 'Draft'
          : 'Active',
    );
    setOverviewCountryCurrency(`${countryCode}|${currencyCode}`);
    setPrecision(currentVer?.precision ?? 2);
    setRounding(currentVer?.rounding ?? 'HalfUp');

    const parsedAst = parseAst(currentVer?.astJson);

    if (isDamageRecoveryComponent(selectedRow.componentCode, selectedRow.formulaCode)) {
      const parsedDr = parseDamageRecoveryConfigFromNotes(currentVer?.notes);
      setDrConfig({
        ...parsedDr,
        effectiveFrom:
          currentVer?.effectiveFrom?.slice(0, 10) || parsedDr.effectiveFrom || '2025-01-01',
        effectiveTo: currentVer?.effectiveTo?.slice(0, 10) || parsedDr.effectiveTo || '',
        maxDeductionPerPeriod:
          parsedDed.maxMonthlyRecovery ?? parsedDr.maxDeductionPerPeriod ?? 5000,
        requiresApproval: parsedDed.approvalRequired ?? parsedDr.requiresApproval,
        status: selectedRow.isPublished ? 'Active' : 'Draft',
      });
      const resolvedAst = parsedAst ?? buildUaeDamageRecoveryFormulaAst(parsedDr);
      setAst(resolvedAst);
      setFormulaEditMode(
        parsedAst && !canRepresentDamageRecoveryAstInGuided(parsedAst) ? 'advanced' : 'guided',
      );
      setTestApprovedFlag(true);
      setTestDuplicateFlag(false);
      setTestInputs({
        'Input.ApprovedDamageRecovery': String(
          parsedDr.defaultRecoveryAmount > 0 ? parsedDr.defaultRecoveryAmount : 20000,
        ),
        'Input.DamageOutstandingBalance': '20000',
        'Config.MonthlyDamageLimit': String(parsedDr.maxDeductionPerPeriod || 5000),
      });
    } else if (
      isAeCountry &&
      isUaeFixedEarningComponent(selectedRow.componentCode, selectedRow.formulaCode)
    ) {
      const hydrated = hydrateFixedEarningFromAst(selectedRow.componentCode, parsedAst);
      setFixedState(hydrated.state);
      const resolvedAst = parsedAst ?? buildFixedEarningAst(hydrated.state);
      setAst(resolvedAst);
      setFormulaEditMode(hydrated.representable ? 'guided' : 'advanced');
      const vars = collectVariables(resolvedAst);
      const seeded: Record<string, string> = {};
      for (const v of vars) {
        seeded[v] = UAE_TEST_INPUT_DEFAULTS[v] ?? '80000';
      }
      setTestInputs(seeded);
    } else if (
      isAeCountry &&
      isUaeVariableEarningComponent(selectedRow.componentCode, selectedRow.formulaCode)
    ) {
      const hydrated = hydrateVariableEarningFromAst(selectedRow.componentCode, parsedAst);
      setVarState(hydrated.state);
      const resolvedAst =
        parsedAst ?? buildVariableEarningAst(selectedRow.componentCode, hydrated.state);
      setAst(resolvedAst);
      setFormulaEditMode(hydrated.representable ? 'guided' : 'advanced');
      setTestApprovedFlag(true);
      setTestDuplicateFlag(false);
      const vars = collectVariables(resolvedAst);
      const seeded: Record<string, string> = {};
      for (const v of vars) {
        seeded[v] = UAE_TEST_INPUT_DEFAULTS[v] ?? '5000';
      }
      if (isSalesIncentiveComponent(selectedRow.componentCode, selectedRow.formulaCode)) {
        seeded['Input.ApprovedSalesAmount'] ??= '100000';
        seeded['Config.CommissionRate'] ??= String(hydrated.state.commissionRate || 5);
      } else {
        seeded['Input.ApprovedVariablePay'] ??= '8000';
      }
      setTestInputs(seeded);
    } else if (
      isUaeLeaveEncashmentComponent(
        countryCode,
        selectedRow.componentCode,
        selectedRow.formulaCode,
      )
    ) {
      const hydrated = hydrateUaeLeaveEncashmentFromAst(parsedAst);
      setLeState(hydrated.state);
      setLeTestState(createDefaultUaeLeaveEncashmentTestState(hydrated.state.divisor));
      setAst(parsedAst ?? buildUaeLeaveEncashmentAst(hydrated.state));
      setFormulaEditMode(hydrated.representable ? 'guided' : 'advanced');
      setTestInputs({
        'Salary.Basic': '6000',
        'Input.EligibleUnusedLeaveDays': '18',
        'Config.LeaveWageDivisor': String(hydrated.state.divisor || 30),
      });
    } else if (
      isUaeOvertimeComponent(
        countryCode,
        selectedRow.componentCode,
        selectedRow.formulaCode,
      )
    ) {
      const hydrated = hydrateUaeOvertimeFromAst(parsedAst);
      setOtState(hydrated.state);
      setOtRuleTab('normal');
      setOtTestState(createDefaultUaeOvertimeTestState(hydrated.state));
      setAst(parsedAst ?? buildUaeOvertimeAst(hydrated.state));
      setFormulaEditMode(hydrated.representable ? 'guided' : 'advanced');
      setTestInputs({
        'Salary.Basic': '6000',
        'Config.OvertimeDailyDivisor': String(hydrated.state.dailyDivisor),
        'Config.NormalHoursPerDay': String(hydrated.state.normalHoursPerDay),
        'Input.NormalOvertimeHours': '4',
        'Input.NightOvertimeHours': '3',
        'Input.RestDaysWorked': '1',
      });
    } else if (
      resolveUaeGuidedDeductionType(
        countryCode,
        selectedRow.componentCode,
        selectedRow.formulaCode,
      ) !== null
    ) {
      const dType = resolveUaeGuidedDeductionType(
        countryCode,
        selectedRow.componentCode,
        selectedRow.formulaCode,
      )!;
      const defState = createDefaultUaeGuidedDeductionState(dType);
      setUaeDedState(defState);
      setUaeDedTestState(createDefaultUaeDeductionTestState(defState));
      setAst(parsedAst ?? buildUaeGuidedDeductionAst(defState));
      setFormulaEditMode('guided');
    } else if (
      isIndiaPfComponent(selectedRow.componentCode, selectedRow.formulaCode, countryCode)
    ) {
      const hydrated = hydrateIndiaPfFromAst(parsedAst);
      setPfState(hydrated.state);
      const resolvedAst = parsedAst ?? buildIndiaPfAst(hydrated.state);
      setAst(resolvedAst);
      setFormulaEditMode(hydrated.representable ? 'guided' : 'advanced');
      setTestInputs({
        'Salary.Gross': '80000',
        'Salary.Basic': '40000',
      });
    } else if (
      isIndiaPtComponent(selectedRow.componentCode, selectedRow.formulaCode, countryCode)
    ) {
      const defPt = createDefaultIndiaPtState();
      setPtState(defPt);
      setPtTestMonth(1);
      setPtAlreadyPaid('0');
      setTestDuplicateFlag(false);
      setAst(parsedAst ?? buildIndiaPtAst(defPt, 1));
      setFormulaEditMode('guided');
      setTestInputs({
        'Salary.Gross': '80000',
        'Component.BASIC': '40000',
        'Component.HRA': '20000',
        'Component.SPECIAL': '20000',
      });
    } else if (
      isIndiaEsiComponent(
        countryCode,
        selectedRow.componentCode,
        selectedRow.formulaCode,
        selectedRow.formula?.mappedComponentCode || selectedRow.component?.formulaReference,
      )
    ) {
      const ver = linkedEsiRuleDetail.data?.currentVersion;
      const parsedEsi = parseIndiaEsiConfig(
        ver?.wageCeiling,
        ver?.employeeRate,
        ver?.employerRate,
        ver?.ratesJson,
      );
      setEsiState(parsedEsi);
      setEsiTestState(createDefaultIndiaEsiTestState());
      setAst(parsedAst ?? buildIndiaEsiAst(parsedEsi));
      setFormulaEditMode('guided');
      setTestInputs({
        'Salary.Basic': '10000',
        'Component.HRA': '5000',
        'Component.SPECIAL': '5000',
      });
    } else if (
      isIndiaTdsComponent(
        countryCode,
        selectedRow.componentCode,
        selectedRow.formulaCode,
        selectedRow.formula?.mappedComponentCode || selectedRow.component?.formulaReference,
      )
    ) {
      const parsedTds = parseTdsConfigJson(
        linkedTdsRuleDetail.data?.currentVersion?.slabsJson,
        linkedTdsRuleDetail.data?.currentVersion?.ratesJson,
      );
      setTdsConfig(parsedTds);
      setTdsTestState(createDefaultIndiaTdsTestState(parsedTds.defaultRegime));
      setAst(parsedAst ?? buildIndiaTdsAst());
      setFormulaEditMode('guided');
      setTestInputs({
        'Salary.Gross': '110000',
        'Salary.Basic': '55000',
        'Component.HRA': '27500',
        'Component.SPECIAL': '27500',
      });
    } else {
      const fallbackAst =
        parsedAst ??
        createDirectInputTemplate(
          selectedRow.isDeduction ? 'Input.ApprovedFineAmount' : 'Salary.Basic',
        );
      setAst(fallbackAst);
      // Hydrate simple generic Balance / Percentage / Fixed / DirectInput ASTs into Guided Mode
      const parsedBalance = extractBalanceFromAst(fallbackAst);
      if (parsedBalance) {
        setGenericTemplate('Balance');
        setGenericBalanceBase(parsedBalance.baseVar);
        setGenericBalanceParts(parsedBalance.parts);
        setGenericBalanceFloorZero(parsedBalance.floorZero);
        setFormulaEditMode('guided');
      } else if (
        fallbackAst.kind === 'binary' &&
        fallbackAst.operator === '*' &&
        fallbackAst.left.kind === 'variable' &&
        fallbackAst.right.kind === 'literal'
      ) {
        const pctVal = Number(((fallbackAst.right.number ?? 0) * 100).toFixed(4));
        setGenericTemplate('Percentage');
        setGenericBaseVar(fallbackAst.left.name);
        setGenericDirectVar(fallbackAst.left.name);
        setGenericPct(String(pctVal));
        setFormulaEditMode('guided');
      } else if (fallbackAst.kind === 'literal') {
        setGenericTemplate('Fixed');
        setGenericFixed(String(fallbackAst.number ?? 0));
        setFormulaEditMode('guided');
      } else if (fallbackAst.kind === 'variable') {
        setGenericTemplate('DirectInput');
        setGenericBaseVar(fallbackAst.name);
        setGenericDirectVar(fallbackAst.name);
        setFormulaEditMode('guided');
      } else {
      setFormulaEditMode(parsedAst ? 'advanced' : 'guided');
      }
      const vars = collectVariables(fallbackAst);
      const seeded: Record<string, string> = {};
      for (const v of vars) {
        seeded[v] = UAE_TEST_INPUT_DEFAULTS[v] ?? '80000';
      }
      setTestInputs(seeded);
    }
  }, [
    open,
    mode,
    selectedRow?.rowKey,
    formulaDetail.data?.id,
    formulaDetail.data?.currentVersion?.id,
    componentDetail.data?.id,
    componentDetail.data?.currentVersion?.id,
  ]);

  const usedVars = useMemo(() => collectVariables(ast), [ast]);
  const usesDamageRecoveryVars = useMemo(
    () =>
      isDamageRecovery ||
      usedVars.some(
        (v) =>
          v === 'Input.ApprovedDamageRecovery' ||
          v === 'Input.DamageRecoveryApproved' ||
          v === 'Input.DamageOutstandingBalance' ||
          v === 'Input.DamageDuplicateRecoveryFlag',
      ),
    [isDamageRecovery, usedVars],
  );
  const expressionPreview = useMemo(() => previewAst(ast), [ast]);
  const plainExplanation = useMemo(
    () =>
      isDamageRecovery
        ? buildDamageRecoveryPlainExplanation(drConfig, currencyCode)
        : isFixedEarning
          ? buildFixedEarningExplanation(activeComponentCode, activeName, fixedState, currencyCode)
          : isVariableEarning
            ? buildVariableEarningExplanation(activeComponentCode, activeName, varState, currencyCode)
            : isUaeLeaveEncashment
              ? `UAE Termination Leave Encashment — calculates Daily Basic Wage (Salary.Basic / ${leState.divisor}) × Approved Eligible Unused Leave Days${leState.maxDaysEnabled ? ` (capped at ${leState.maxDays} days)` : ''}${leState.maxPayoutEnabled ? ` with max payout ${currencyCode} ${leState.maxPayout.toLocaleString('en-US')}` : ''}. Paid as an Additional Earning.`
              : isUaeOvertime
                ? `UAE Configurable Overtime — Basic Salary / ${otState.dailyDivisor} / ${otState.normalHoursPerDay}h hourly base. Normal OT (+${otState.normalPremiumPct}% / ${otState.normalMultiplier}×), Night OT ${otState.nightWindowStart}–${otState.nightWindowEnd} (+${otState.nightPremiumPct}% / ${otState.nightMultiplier}×${otState.excludeShiftWorkers ? ', non-shift workers only' : ''}), Weekly Rest Day (${otState.restDayCompensationMethod === 'Paid' ? `Paid +${otState.restDayPremiumPct}% / ${otState.restDayMultiplier}×` : 'Substitute Rest Day'}).`
              : isIndiaPf
              ? buildIndiaPfExplanation(pfState, currencyCode)
              : isIndiaPt
                ? `PT Wage = ${ptState.wageComponents.map((c) => c.replace(/^Component\./, '')).join(' + ')}. Matches configured half-yearly PT slabs (${ptState.period1} / ${ptState.period2}) using ${ptState.deductionStrategy === 'FullInDesignatedMonth' ? `full liability in Month ${ptState.designatedMonth}` : 'floor installments (5 × Floor(L/6) + Month 6 Remainder)'}.`
                : isIndiaEsi
                  ? `India ESI (ESI-IN) — evaluates ESI Wage Base (${esiState.wageComponents.join(' + ')}) against ₹${esiState.wageThreshold.toLocaleString('en-IN')} threshold${esiState.continueContributionPeriod ? ' with contribution-period continuation' : ''}. Employee deduction = ${esiState.employeeRate}%, Employer cost = ${esiState.employerRate}% (separate, never reduces Net Pay).`
                  : isIndiaTds
                    ? `India Salary TDS (${tdsConfig.financialYear}) — projects annual taxable salary under employee-selected Old or New Regime, applies progressive slabs, Sec 87A rebate, marginal relief, surcharge & cess, deducts prior/YTD TDS, and divides remaining tax over remaining months.`
            : `Evaluates ${activeName} using the configured Global Payroll AST expression (${expressionPreview || '—'}).`,
    [
      isDamageRecovery,
      isFixedEarning,
      isVariableEarning,
      drConfig,
      activeComponentCode,
      activeName,
      fixedState,
      varState,
      currencyCode,
      expressionPreview,
    ],
  );

  const busy =
    saveFormula.isPending ||
    createFormulaVersion.isPending ||
    validateFormula.isPending ||
    publishFormula.isPending ||
    testRunFormula.isPending ||
    saveComponent.isPending ||
    createComponentVersion.isPending;

  function patchDrConfig(patch: Partial<UaeDamageRecoveryConfig>) {
    setDrConfig((prev) => {
      const next = { ...prev, ...patch };
      if (formulaEditMode === 'guided' && isDamageRecovery) {
        setAst(buildUaeDamageRecoveryFormulaAst(next));
      }
      return next;
    });
    if (patch.maxDeductionPerPeriod !== undefined) {
      setDedConfig((prev) => ({ ...prev, maxMonthlyRecovery: patch.maxDeductionPerPeriod ?? null }));
    }
    if (patch.requiresApproval !== undefined) {
      setDedConfig((prev) => ({ ...prev, approvalRequired: patch.requiresApproval! }));
    }
    setIsDirty(true);
  }

  function patchDedConfig(patch: Partial<UaeDeductionConfig>) {
    setDedConfig((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  }

  function patchFixedState(patch: Partial<UaeFixedEarningGuidedState>) {
    setFixedState((prev) => {
      const next = { ...prev, ...patch };
      if (next.calcType !== 'FormulaBased') {
        const nextAst = buildFixedEarningAst(next);
        setAst(nextAst);
        const vars = collectVariables(nextAst);
        setTestInputs((curr) => {
          const updated = { ...curr };
          for (const v of vars) {
            if (updated[v] == null) updated[v] = UAE_TEST_INPUT_DEFAULTS[v] ?? '80000';
          }
          return updated;
        });
      }
      return next;
    });
    setIsDirty(true);
  }

  function patchVarState(patch: Partial<UaeVariableEarningGuidedState>) {
    setVarState((prev) => {
      const next = { ...prev, ...patch };
      if (next.calcType !== 'FormulaBased') {
        const nextAst = buildVariableEarningAst(activeComponentCode, next);
        setAst(nextAst);
        const vars = collectVariables(nextAst);
        setTestInputs((curr) => {
          const updated = { ...curr };
          for (const v of vars) {
            if (updated[v] == null) updated[v] = UAE_TEST_INPUT_DEFAULTS[v] ?? '5000';
          }
          if (patch.commissionRate !== undefined) {
            updated['Config.CommissionRate'] = String(patch.commissionRate);
          }
          return updated;
        });
      }
      return next;
    });
    setIsDirty(true);
  }

  const balanceSelectableComponents = useMemo(() => {
    const activeUpper = (activeComponentCode || '').trim().toUpperCase();
    return components
      .filter((c) => {
        const cat = (c.category ?? '').toLowerCase();
        const codeUpper = c.code.trim().toUpperCase();
        return (
          codeUpper !== activeUpper &&
          !codeUpper.startsWith('EMP_') &&
          !cat.includes('deduction') &&
          !cat.includes('statutory') &&
          !cat.includes('employer') &&
          !cat.includes('contribution')
        );
      })
      .map((c) => ({
        varName: `Component.${c.code.trim().toUpperCase()}`,
        code: c.code.trim().toUpperCase(),
        name: c.name,
      }));
  }, [components, activeComponentCode]);

  function patchPfState(patch: Partial<IndiaPfGuidedState>) {
    setPfState((prev) => {
      const next = { ...prev, ...patch };
      setAst(buildIndiaPfAst(next));
      return next;
    });
    setIsDirty(true);
  }

  function patchPtState(patch: Partial<IndiaPtGuidedState>) {
    setPtState((prev) => {
      const next = { ...prev, ...patch };
      setAst(buildIndiaPtAst(next, ptTestMonth));
      return next;
    });
    setIsDirty(true);
  }

  function patchEsiState(patch: Partial<IndiaEsiGuidedState>) {
    setEsiState((prev) => {
      const next = { ...prev, ...patch };
      setAst(buildIndiaEsiAst(next));
      return next;
    });
    setIsDirty(true);
  }

  function patchLeState(patch: Partial<UaeLeaveEncashmentGuidedState>) {
    setLeState((prev) => {
      const next = { ...prev, ...patch };
      setAst(buildUaeLeaveEncashmentAst(next));
      if (patch.divisor !== undefined) {
        setLeTestState((t) => ({ ...t, divisorOverride: String(next.divisor) }));
      }
      return next;
    });
    setIsDirty(true);
  }

  function patchOtState(patch: Partial<UaeOvertimeGuidedState>) {
    setOtState((prev) => {
      const next = { ...prev, ...patch };
      setAst(buildUaeOvertimeAst(next));
      if (patch.dailyDivisor !== undefined || patch.normalHoursPerDay !== undefined || patch.restDayCompensationMethod !== undefined) {
        setOtTestState((t) => ({
          ...t,
          dailyDivisor: String(next.dailyDivisor),
          normalHoursPerDay: String(next.normalHoursPerDay),
          restDayCompensationMethod: next.restDayCompensationMethod,
        }));
      }
      return next;
    });
    setIsDirty(true);
  }

  function patchUaeDedState(patch: Partial<UaeGuidedDeductionState>) {
    setUaeDedState((prev) => {
      const next = { ...prev, ...patch };
      setAst(buildUaeGuidedDeductionAst(next));
      return next;
    });
    setIsDirty(true);
  }

  function applyGenericGuidedTemplate(
    tmpl: 'Percentage' | 'Fixed' | 'DirectInput' | 'CapFloor' | 'Balance',
    opts?: {
      baseVar?: string;
      pct?: string;
      fixed?: string;
      directVar?: string;
      capMax?: string;
      balanceBase?: string;
      balanceParts?: string[];
      floorZero?: boolean;
    },
  ) {
    setGenericTemplate(tmpl);
    const bv = opts?.baseVar ?? genericBaseVar;
    const pct = opts?.pct ?? genericPct;
    const fx = opts?.fixed ?? genericFixed;
    const dv = opts?.directVar ?? genericDirectVar;
    const cm = opts?.capMax ?? genericCapMax;
    const bb = opts?.balanceBase ?? genericBalanceBase;
    const bp = opts?.balanceParts ?? genericBalanceParts;
    const fz = opts?.floorZero ?? genericBalanceFloorZero;
    if (opts?.baseVar) setGenericBaseVar(opts.baseVar);
    if (opts?.directVar) setGenericDirectVar(opts.directVar);
    if (opts?.balanceBase) setGenericBalanceBase(opts.balanceBase);
    if (opts?.balanceParts) setGenericBalanceParts(opts.balanceParts);
    if (opts?.floorZero !== undefined) setGenericBalanceFloorZero(opts.floorZero);
    let nextAst: FormulaAstNode;
    if (tmpl === 'Percentage') {
      nextAst = createPercentageTemplate(bv, Math.max(0, Number(pct) || 0) / 100);
    } else if (tmpl === 'Fixed') {
      nextAst = createFixedAmountTemplate(Number(fx) || 0);
    } else if (tmpl === 'Balance') {
      const safeParts = bp.length > 0 ? bp : ['Component.BASIC'];
      const core = createBalanceTemplate(bb || 'Salary.Gross', safeParts);
      nextAst = fz
        ? {
            kind: 'function',
            name: 'Max',
            arguments: [{ kind: 'literal', number: 0 }, core],
          }
        : core;
    } else if (tmpl === 'DirectInput') {
      nextAst = createDirectInputTemplate(dv);
    } else {
      nextAst = createCapFloorTemplate(dv, 0, Number(cm) || 5000);
    }
    setAst(nextAst);
    const nextVars = collectVariables(nextAst);
    setTestInputs((curr) => {
      const updated: Record<string, string> = {};
      for (const v of nextVars) {
        updated[v] = curr[v] ?? UAE_TEST_INPUT_DEFAULTS[v] ?? '10000';
      }
      return updated;
    });
    setIsDirty(true);
  }

  function handleFormulaModeSwitch(nextMode: 'guided' | 'advanced') {
    if (nextMode === formulaEditMode) return;
    if (nextMode === 'guided' && isDamageRecovery && !canRepresentDamageRecoveryAstInGuided(ast)) {
      setGuidedWarning(
        'This formula contains custom AST constructs that cannot be losslessly represented in Guided Mode. Stay in Advanced AST Mode to preserve your custom expression, or click "Replace with Guided Formula" to regenerate it.',
      );
      return;
    }
    if (
      nextMode === 'guided' &&
      isFixedEarning &&
      !canRepresentFixedEarningAstInGuided(activeComponentCode, ast)
    ) {
      setGuidedWarning(
        'This formula contains custom AST expressions that cannot be losslessly represented in Guided Mode. Stay in Advanced AST Mode to preserve your expression, or click "Replace with Guided Formula" to regenerate it.',
      );
      return;
    }
    if (
      nextMode === 'guided' &&
      isVariableEarning &&
      !canRepresentVariableEarningAstInGuided(activeComponentCode, ast)
    ) {
      setGuidedWarning(
        'This variable earning formula contains custom AST constructs that cannot be losslessly represented in Guided Mode. Stay in Advanced AST Mode to preserve it, or click "Replace with Guided Formula" to regenerate.',
      );
      return;
    }
    setGuidedWarning(null);
    setFormulaEditMode(nextMode);
  }

  async function handleValidate() {
    setErrorMessage(null);
    setStatusMessage(null);
    if (isDamageRecovery) {
      const localErrors = validateUaeDamageRecoveryConfig(drConfig);
      if (localErrors.length > 0) {
        setErrorMessage(localErrors.join(' '));
        return;
      }
    }
    if (isFixedEarning) {
      const fixedErrors = validateFixedEarningConfig(activeComponentCode, fixedState, ast);
      if (fixedErrors.length > 0) {
        setErrorMessage(fixedErrors.join(' '));
        return;
      }
    }
    if (isVariableEarning) {
      const varErrors = validateVariableEarningConfig(varState);
      if (varErrors.length > 0) {
        setErrorMessage(varErrors.join(' '));
        return;
      }
    }
    if (isIndiaPf) {
      const pfErrors = validateIndiaPfConfig(pfState);
      if (pfErrors.length > 0) {
        setErrorMessage(pfErrors.join(' '));
        return;
      }
    }
    if (isIndiaPt) {
      const ptErrors = validatePtSlabs(ptState.slabs);
      if (ptErrors.length > 0) {
        setErrorMessage(ptErrors.join(' '));
        return;
      }
    }
    if (isUaeLeaveEncashment) {
      const leErrors = validateUaeLeaveEncashmentState(leState, effectiveFrom, effectiveTo);
      if (leErrors.length > 0) {
        setErrorMessage(leErrors.join(' '));
        return;
      }
    }
    if (isUaeOvertime) {
      const otErrors = validateUaeOvertimeState(otState, effectiveFrom, effectiveTo);
      if (otErrors.length > 0) {
        setErrorMessage(otErrors.join(' '));
        return;
      }
    }
    if (isUaeGuidedDeduction) {
      const dedErrors = validateUaeGuidedDeductionState(uaeDedState, effectiveFrom, effectiveTo);
      if (dedErrors.length > 0) {
        setErrorMessage(dedErrors.join(' '));
        return;
      }
    }
    if (isIndiaEsi) {
      const esiErrors = validateIndiaEsiConfig(esiState, effectiveFrom, effectiveTo);
      if (esiErrors.length > 0) {
        setErrorMessage(esiErrors.join(' '));
        return;
      }
    }
    if (isIndiaTds) {
      const tdsErrors = validateTdsConfig(tdsConfig, effectiveFrom, effectiveTo);
      if (tdsErrors.length > 0) {
        setErrorMessage(tdsErrors.join(' '));
        return;
      }
    }
    try {
      const res = await validateFormula.mutateAsync({
        astJson: serializeAst(ast),
        mappedComponentCode: isIndiaPf
          ? selectedRow?.formula?.mappedComponentCode ||
            selectedRow?.component?.formulaReference ||
            'PF-IN'
          : isIndiaPt
            ? selectedRow?.formula?.mappedComponentCode ||
              selectedRow?.component?.formulaReference ||
              'PT-TN'
            : isIndiaEsi
              ? selectedRow?.formula?.mappedComponentCode ||
                selectedRow?.component?.formulaReference ||
                'ESI-IN'
              : isIndiaTds
                ? selectedRow?.formula?.mappedComponentCode ||
                  selectedRow?.component?.formulaReference ||
                  'TDS-IN'
                : selectedRow?.formula?.mappedComponentCode || activeComponentCode || null,
        formulaType: isDamageRecovery
          ? drConfig.calculationMethod === 'Installment'
            ? 'CapFloor'
            : drConfig.calculationMethod
          : isFixedEarning
            ? fixedState.calcType === 'FormulaBased'
              ? 'Arithmetic'
              : fixedState.calcType
            : isVariableEarning
              ? varState.calcType === 'Commission'
                ? 'Percentage'
                : varState.calcType === 'FormulaBased'
                  ? 'Arithmetic'
                  : varState.calcType
              : isIndiaPf
                ? 'Percentage'
                : isGenericEarning
                ? genericTemplate
                : newFormulaType && newFormulaType !== 'Formula'
                  ? newFormulaType
                  : 'Arithmetic',
        countryCode,
        formulaCode: activeFormulaCode || 'UAE_FORMULA',
      });
      setValidationResult(res);
      if (res.isValid) {
        setStatusMessage(
          res.warnings.length > 0
            ? `Validated with warnings: ${res.warnings.join(' ')}`
            : 'Formula validated successfully against the Global Payroll AST engine.',
        );
      } else {
        setErrorMessage(res.errors.join(' '));
      }
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    }
  }

  async function handleTestRun() {
    setErrorMessage(null);
    setTestResult(null);
    setActiveTab('test');

    const numericInputs: Record<string, number> = {};
    for (const [k, v] of Object.entries(testInputs)) {
      const n = Number(v);
      if (Number.isFinite(n)) numericInputs[k] = n;
    }

    if (usesDamageRecoveryVars) {
      const approvedAmt = Number(testInputs['Input.ApprovedDamageRecovery']) || 0;
      const wageAmt = Number(testInputs[drConfig.wageBase] ?? testInputs['Salary.Basic'] ?? '6000') || 0;
      numericInputs[drConfig.wageBase] = wageAmt;
      if (drConfig.wageBase === 'Salary.Basic') {
        numericInputs['Salary.Basic'] = wageAmt;
      } else if (drConfig.wageBase === 'Salary.Gross') {
        numericInputs['Salary.Gross'] = wageAmt;
        numericInputs['Salary.Basic'] = 0;
      } else {
        numericInputs['Salary.SelectedComponents'] = wageAmt;
      }
      numericInputs['Config.PayrollDivisor'] = drConfig.payrollDivisor > 0 ? drConfig.payrollDivisor : 30;
      numericInputs['Config.MaximumRecoveryDays'] =
        drConfig.maximumRecoveryDays > 0 ? drConfig.maximumRecoveryDays : 5;
      numericInputs['Config.ApplyMaxWageLimit'] = drConfig.applyMaxWageLimit ? 1 : 0;
      numericInputs['Config.ApplyMonthlyDamageCap'] = drConfig.applyMonthlyCap ? 1 : 0;
      numericInputs['Input.ApprovedDamageRecovery'] = approvedAmt;
      numericInputs['Input.DamageOutstandingBalance'] =
        Number(testInputs['Input.DamageOutstandingBalance']) || approvedAmt;
      numericInputs['Config.MonthlyDamageLimit'] = drConfig.applyMonthlyCap
        ? Math.max(0, Number(drConfig.monthlyRecoveryCap) || 0)
        : Number(testInputs['Config.MonthlyDamageLimit']) || 0;
      numericInputs['Input.DamageRecoveryApproved'] = testApprovedFlag ? 1 : 0;
      numericInputs['Input.DamageDuplicateRecoveryFlag'] = testDuplicateFlag ? 1 : 0;

      if (
        numericInputs['Input.ApprovedDamageRecovery'] < 0 ||
        numericInputs['Input.DamageOutstandingBalance'] < 0 ||
        numericInputs['Config.MonthlyDamageLimit'] < 0 ||
        wageAmt < 0
      ) {
        setErrorMessage('Negative salary, recovery amounts, balances, or limits are not permitted.');
        return;
      }
    } else if (isVariableEarning) {
      if (isSalesIncentive) {
        numericInputs['Input.ApprovedSalesAmount'] =
          Number(testInputs['Input.ApprovedSalesAmount']) || 0;
        numericInputs['Config.CommissionRate'] =
          Number(testInputs['Config.CommissionRate']) || varState.commissionRate || 0;
        numericInputs['Input.SalesIncentiveApproved'] = testApprovedFlag ? 1 : 0;
        numericInputs['Input.SalesDuplicateTransactionFlag'] = testDuplicateFlag ? 1 : 0;
        if (varState.applyThreshold && varState.minSalesThreshold > 0) {
          numericInputs['Config.SalesMinimumThreshold'] = varState.minSalesThreshold;
        }
        if (varState.applyMaxCap && varState.maxIncentiveCap > 0) {
          numericInputs['Config.SalesMaxIncentive'] = varState.maxIncentiveCap;
        }
      } else {
        numericInputs['Input.ApprovedVariablePay'] =
          Number(testInputs['Input.ApprovedVariablePay']) || 0;
        numericInputs['Input.VariablePayApproved'] = testApprovedFlag ? 1 : 0;
        numericInputs['Input.VariablePayDuplicateFlag'] = testDuplicateFlag ? 1 : 0;
      }
      for (const code of usedVars) {
        if (numericInputs[code] == null) numericInputs[code] = 0;
      }
    } else if (isUaeLeaveEncashment) {
      numericInputs['Salary.Basic'] = Number(leTestState.basicSalary) || 0;
      numericInputs['Input.EligibleUnusedLeaveDays'] = Number(leTestState.eligibleLeaveDays) || 0;
      numericInputs['Leave.EncashDays'] = Number(leTestState.eligibleLeaveDays) || 0;
      numericInputs['Config.LeaveWageDivisor'] = Number(leTestState.divisorOverride) || leState.divisor || 30;
      if (leState.maxDaysEnabled && leState.maxDays > 0) {
        numericInputs['Config.MaxEncashableDays'] = leState.maxDays;
      }
      if (leState.maxPayoutEnabled && leState.maxPayout > 0) {
        numericInputs['Config.LeaveEncashmentMaxPayout'] = leState.maxPayout;
      }
      numericInputs['Input.LeaveEncashmentDuplicateFlag'] = leTestState.duplicateFlag ? 1 : 0;
    } else if (isUaeOvertime) {
      numericInputs['Salary.Basic'] = Number(otTestState.basicSalary) || 0;
      numericInputs['Config.OvertimeDailyDivisor'] = Number(otTestState.dailyDivisor) || otState.dailyDivisor || 30;
      numericInputs['Config.NormalHoursPerDay'] = Number(otTestState.normalHoursPerDay) || otState.normalHoursPerDay || 8;
      numericInputs['Input.NormalOvertimeHours'] = Number(otTestState.normalOtHours) || 0;
      numericInputs['Input.ApprovedOvertimeHours'] = Number(otTestState.normalOtHours) || 0;
      numericInputs['Config.NormalOtMultiplier'] = otState.normalMultiplier;
      numericInputs['Config.OvertimeMultiplier'] = otState.normalMultiplier;
      numericInputs['Config.NormalOtMaxHours'] = otState.normalMaxHoursEnabled ? otState.normalMaxHours : 0;
      numericInputs['Input.NightOvertimeHours'] = Number(otTestState.nightOtHours) || 0;
      numericInputs['Config.NightOtMultiplier'] = otState.nightMultiplier;
      numericInputs['Config.NightOtMaxHours'] = otState.nightMaxHoursEnabled ? otState.nightMaxHours : 0;
      numericInputs['Input.IsShiftWorker'] = otTestState.isShiftWorker ? 1 : 0;
      numericInputs['Config.NightOtExcludeShiftWorkers'] = otState.excludeShiftWorkers ? 1 : 0;
      numericInputs['Input.RestDaysWorked'] = Number(otTestState.restDaysWorked) || 0;
      numericInputs['Input.SubstituteRestDays'] = Number(otTestState.substituteRestDays) || 0;
      numericInputs['Config.RestDayCompensationPaid'] = otTestState.restDayCompensationMethod === 'Paid' ? 1 : 0;
      numericInputs['Config.RestDayOtMultiplier'] = otState.restDayMultiplier;
      numericInputs['Input.OvertimeApprovedFlag'] = otTestState.approved ? 1 : 0;
      numericInputs['Input.OvertimeDuplicateFlag'] = otTestState.duplicateFlag ? 1 : 0;
    } else if (isUaeGuidedDeduction) {
      const sb = Number(uaeDedTestState.salaryBase) || 0;
      const basicSal = Number(uaeDedTestState.basicSalary) || sb;
      const outBal = Number(uaeDedTestState.outstandingBalance) || 0;
      const appAmt = Number(uaeDedTestState.approvedAmount) || 0;
      const isAdvOrLoan =
        uaeDedState.deductionType === 'SalaryAdvance' || uaeDedState.deductionType === 'LoanEmi';
      const startReached =
        !uaeDedTestState.recoveryStartDate ||
        !uaeDedTestState.payrollPeriodDate ||
        uaeDedTestState.payrollPeriodDate >= uaeDedTestState.recoveryStartDate;

      numericInputs['Salary.MonthlyGross'] = sb;
      numericInputs['Salary.Gross'] = sb;
      numericInputs['Salary.Basic'] = isAdvOrLoan ? basicSal : sb;
      numericInputs['Salary.SelectedComponents'] = isAdvOrLoan ? basicSal : sb;
      numericInputs['Salary.LastMonthlyWage'] = sb;
      numericInputs['Config.PayrollDivisor'] = uaeDedState.divisor || 30;
      numericInputs['Config.DeductionPercentage'] = uaeDedState.percentage || 0;
      numericInputs['Config.AmountPerOccurrence'] = uaeDedState.amountPerOccurrence || 0;
      numericInputs['Config.DeductionFixedAmount'] =
        isAdvOrLoan && uaeDedState.method === 'fixed' ? uaeDedState.fixedAmount || 0 : appAmt;
      numericInputs['Config.MinMonthlyDeduction'] = uaeDedState.minRecoveryAmount || 0;
      numericInputs['Config.MaxMonthlyDeduction'] = uaeDedState.maxCapEnabled ? uaeDedState.maxCapAmount : 0;
      numericInputs['Config.MaxRecoverySalaryPct'] = uaeDedState.maxRecoverySalaryPctEnabled
        ? uaeDedState.maxRecoverySalaryPct || 0
        : 0;
      numericInputs['Config.FullBalancePolicyAllowed'] = uaeDedState.fullBalancePolicyAllowed ? 1 : 0;
      numericInputs['Config.MonthlyFineLimit'] = uaeDedState.maxCapEnabled ? uaeDedState.maxCapAmount : 0;
      numericInputs['Config.EmployeeCopayLimit'] = uaeDedState.maxCapEnabled ? uaeDedState.maxCapAmount : 0;
      numericInputs['Config.MaxLopDays'] = uaeDedState.maxLopDaysEnabled ? uaeDedState.maxLopDays : 0;
      numericInputs['Config.AggregateDeductionLimitPct'] = uaeDedState.aggregateLimitPct || 50;
      numericInputs['Input.OriginalObligationAmount'] = Number(uaeDedTestState.originalAmount) || 0;
      numericInputs['Input.AlreadyRecoveredAmount'] = Number(uaeDedTestState.alreadyRecovered) || 0;
      numericInputs['Input.ApprovedAdvanceInstalment'] = appAmt;
      numericInputs['Input.OutstandingAdvanceBalance'] = outBal;
      numericInputs['Input.ApprovedEMI'] = appAmt;
      numericInputs['Input.OutstandingLoanBalance'] = outBal;
      numericInputs['Input.ApprovedFineAmount'] = appAmt;
      numericInputs['Input.IncidentCount'] = Number(uaeDedTestState.incidentCount) || 0;
      const nReq = Number(uaeDedTestState.noticeRequired) || 0;
      const nSrv = Number(uaeDedTestState.noticeServed) || 0;
      numericInputs['Input.NoticePeriodRequired'] = nReq;
      numericInputs['Input.NoticePeriodServed'] = nSrv;
      numericInputs['Input.UnservedNoticeDays'] = Math.max(0, nReq - nSrv);
      numericInputs['Input.ApprovedUnpaidDays'] = Number(uaeDedTestState.unpaidDays) || 0;
      numericInputs['Input.EligibleMedicalBill'] = Number(uaeDedTestState.medicalBill) || 0;
      numericInputs['Input.CopayPercentage'] = Number(uaeDedTestState.copayPercentage) || uaeDedState.percentage || 0;
      numericInputs['Input.ApprovedCopay'] = appAmt;
      numericInputs['Input.OutstandingCopayBalance'] = outBal;
      numericInputs['Input.OtherDeductionAmount'] = appAmt;
      numericInputs['Input.OtherDeductionOutstandingBalance'] = outBal;
      numericInputs['Input.ExistingPeriodDeductions'] = Number(uaeDedTestState.existingPeriodDeductions) || 0;
      numericInputs['Input.DeductionApprovedFlag'] = uaeDedTestState.approved ? 1 : 0;
      numericInputs['Input.DeductionDuplicateFlag'] = uaeDedTestState.duplicateFlag ? 1 : 0;
      numericInputs['Input.LoanRecordActiveFlag'] =
        !isAdvOrLoan || uaeDedTestState.recordStatus === 'Active' ? 1 : 0;
      numericInputs['Input.RecoveryStartDateReachedFlag'] = !isAdvOrLoan || startReached ? 1 : 0;
      numericInputs['Input.EmployeeActiveFlag'] = !isAdvOrLoan || uaeDedTestState.employeeActive ? 1 : 0;
    } else if (isIndiaPf) {
      const grossVal = Math.max(0, Number(testInputs['Salary.Gross']) || 0);
      const wageVal = Math.max(0, Number(testInputs['Salary.Basic']) || 0);
      numericInputs['Salary.Gross'] = grossVal;
      numericInputs['Salary.Basic'] = wageVal;
      numericInputs['Salary.Base'] = wageVal;
      numericInputs['Config.PF.WageCeiling'] = pfState.applyCeiling ? pfState.wageCeiling : 999999999;
      numericInputs['Config.PF.EmployeeRate'] = pfState.employeeRate;
      for (const compVar of pfState.selectedWageComponents) {
        numericInputs[compVar] = Number(testInputs[compVar]) || (compVar === 'Component.BASIC' ? wageVal : 0);
      }
      for (const code of usedVars) {
        if (numericInputs[code] == null) numericInputs[code] = wageVal;
      }
    } else if (isIndiaPt) {
      const grossVal = Math.max(0, Number(testInputs['Salary.Gross']) || 0);
      const basicVal = Math.max(0, Number(testInputs['Component.BASIC']) || 0);
      const hraVal = Math.max(0, Number(testInputs['Component.HRA']) || 0);
      const specialVal = Math.max(0, Number(testInputs['Component.SPECIAL']) || 0);
      numericInputs['Salary.Gross'] =
        ptState.wageBasis === 'EmployeeGross' ? grossVal : basicVal + hraVal + specialVal;
      numericInputs['Component.BASIC'] = basicVal;
      numericInputs['Salary.Basic'] = basicVal;
      numericInputs['Component.HRA'] = hraVal;
      numericInputs['Component.SPECIAL'] = specialVal;
      for (const compVar of ptState.wageComponents) {
        if (numericInputs[compVar] == null) {
          numericInputs[compVar] = Math.max(0, Number(testInputs[compVar]) || 0);
        }
      }
    } else if (isIndiaEsi) {
      let totalGross = 0;
      for (const [code, raw] of Object.entries(esiTestState.componentAmounts)) {
        const amt = Math.max(0, Number(raw) || 0);
        totalGross += amt;
        numericInputs[toEsiVariableName(code)] = amt;
      }
      numericInputs['Salary.Gross'] = totalGross;
      numericInputs['Config.ESI.WageCeiling'] = esiState.wageThreshold;
      numericInputs['Config.ESI.EmployeeRate'] = esiState.employeeRate;
      numericInputs['Config.ESI.EmployerRate'] = esiState.employerRate;
      numericInputs['Config.ESI.ContinueCoverage'] =
        esiState.continueContributionPeriod && esiTestState.coveredInCurrentPeriod ? 1 : 0;
      numericInputs['Config.ESI.CoveredInCurrentPeriod'] = esiTestState.coveredInCurrentPeriod
        ? 1
        : 0;
      numericInputs['Period.Month'] = esiTestState.payrollMonth;
    } else if (isIndiaTds) {
      const basicVal = Math.max(0, Number(tdsTestState.monthlyBasic) || 0);
      const hraVal = Math.max(0, Number(tdsTestState.monthlyHra) || 0);
      const specialVal = Math.max(0, Number(tdsTestState.monthlySpecial) || 0);
      const grossVal = basicVal + hraVal + specialVal;
      numericInputs['Salary.Gross'] = grossVal;
      numericInputs['Salary.Basic'] = basicVal;
      numericInputs['Component.HRA'] = hraVal;
      numericInputs['Component.SPECIAL'] = specialVal;
      numericInputs['Config.TDS.RegimeCode'] = tdsTestState.regime === 'Old' ? 2 : 1;
      numericInputs['Config.TDS.AgeProfileCode'] =
        tdsTestState.ageProfile === 'SuperSenior'
          ? 2
          : tdsTestState.ageProfile === 'Senior'
            ? 1
            : 0;
      numericInputs['Config.TDS.HraExemption'] = Math.max(0, Number(tdsTestState.hraExemption) || 0);
      numericInputs['Config.TDS.EligibleDeductions'] = Math.max(
        0,
        Number(tdsTestState.chapterViaDeductions) || 0,
      );
      numericInputs['Config.TDS.PreviousEmployerIncome'] = Math.max(
        0,
        Number(tdsTestState.previousEmployerIncome) || 0,
      );
      numericInputs['Config.TDS.PreviousTds'] = Math.max(0, Number(tdsTestState.previousTds) || 0);
      numericInputs['Config.TDS.PriorTds'] = Math.max(
        0,
        Number(tdsTestState.tdsAlreadyDeducted) || 0,
      );
      numericInputs['Config.TDS.RemainingMonths'] = Math.max(
        1,
        Math.min(12, Math.floor(Number(tdsTestState.remainingMonths) || 12)),
      );
      numericInputs['Config.TDS.AnnualBonus'] = Math.max(0, Number(tdsTestState.annualBonus) || 0);
      numericInputs['Config.TDS.AnnualVariablePay'] = Math.max(
        0,
        Number(tdsTestState.annualVariablePay) || 0,
      );
    } else {
      for (const code of usedVars) {
        if (numericInputs[code] == null) numericInputs[code] = 0;
      }
    }

    try {
      const evalAst = isIndiaPt
        ? buildIndiaPtAst(ptState, ptTestMonth)
        : isIndiaEsi
          ? buildIndiaEsiAst(esiState)
          : isUaeOvertime && formulaEditMode === 'guided'
            ? buildUaeOvertimeAst(otState)
            : isUaeLeaveEncashment && formulaEditMode === 'guided'
              ? buildUaeLeaveEncashmentAst(leState)
              : isUaeGuidedDeduction && formulaEditMode === 'guided'
                ? buildUaeGuidedDeductionAst(uaeDedState)
                : ast;
      const res = await testRunFormula.mutateAsync({
        astJson: serializeAst(evalAst),
        inputs: numericInputs,
        precision,
        rounding: isDamageRecovery && drConfig.rounding === 'None' ? 'HalfUp' : rounding,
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
    targetStatusOverride?: 'Active' | 'Inactive' | 'Draft',
  ): Promise<string | null> {
    const resolvedStatus = targetStatusOverride ?? overviewStatus;
    setErrorMessage(null);
    setStatusMessage(null);

    if (mode === 'create') {
      if (!activeComponentCode) {
        setErrorMessage('Select or enter a valid Component Code before saving.');
        return null;
      }
      if (!activeFormulaCode || !activeName) {
        setErrorMessage('Formula Code and Formula Name are required.');
        return null;
      }
      if (duplicateCheck.duplicateFormulaCode) {
        setErrorMessage(duplicateCheck.duplicateFormulaCode);
        return null;
      }
      if (duplicateCheck.duplicatePublishedMapping) {
        setErrorMessage(duplicateCheck.duplicatePublishedMapping);
        return null;
      }
    }

    if (isDamageRecovery) {
      const localErrors = validateUaeDamageRecoveryConfig(drConfig);
      if (localErrors.length > 0) {
        setErrorMessage(localErrors.join(' '));
        return null;
      }
    }

    if (isFixedEarning) {
      const fixedErrors = validateFixedEarningConfig(activeComponentCode, fixedState, ast);
      if (fixedErrors.length > 0) {
        setErrorMessage(fixedErrors.join(' '));
        return null;
      }
      if (mode === 'create') {
        const overlapErr = checkOverlappingEffectiveDates({
          componentCode: activeComponentCode,
          effectiveFrom,
          effectiveTo,
          editingFormulaId: null,
          formulas,
        });
        if (overlapErr) {
          setErrorMessage(overlapErr);
          return null;
        }
      }
    }

    if (isVariableEarning) {
      const varErrors = validateVariableEarningConfig(varState);
      if (varErrors.length > 0) {
        setErrorMessage(varErrors.join(' '));
        return null;
      }
      if (mode === 'create') {
        const overlapErr = checkOverlappingEffectiveDates({
          componentCode: activeComponentCode,
          effectiveFrom,
          effectiveTo,
          editingFormulaId: null,
          formulas,
        });
        if (overlapErr) {
          setErrorMessage(overlapErr);
          return null;
        }
      }
    }

    try {
      let targetFormulaId =
        mode === 'existing' ? selectedConfigFormulaId ?? selectedRow?.formula?.id ?? null : null;

      // Preserve immutability: if editing a published formula, create a new draft version first
      if (targetFormulaId && isPublishedFormula) {
        await createFormulaVersion.mutateAsync({
          id: targetFormulaId,
          payload: {
            astJson: serializeAst(ast),
            expressionPreview,
            effectiveFrom: effectiveFrom || null,
            effectiveTo: effectiveTo || null,
            notes: isDamageRecovery
              ? serializeDamageRecoveryNotes(drConfig)
              : `Draft revision for ${activeName}`,
          },
        });
      }

      const componentDeps = collectVariables(ast)
        .filter((v) => v.startsWith('Component.'))
        .map((v) => ({
          dependsOnComponentCode: v.replace(/^Component\./, ''),
          dependsOnFormulaCode: null,
        }));

      const [selectedCc, selectedCur] = overviewCountryCurrency.split('|');
      const saved = await saveFormula.mutateAsync({
        id: targetFormulaId ?? undefined,
        code: activeFormulaCode,
        name: activeName,
        formulaType: isDamageRecovery
          ? drConfig.calculationMethod === 'Installment'
            ? 'CapFloor'
            : drConfig.calculationMethod
          : isFixedEarning
            ? fixedState.calcType === 'FormulaBased'
              ? 'Arithmetic'
              : fixedState.calcType
            : isVariableEarning
              ? varState.calcType === 'Commission'
                ? 'Percentage'
                : varState.calcType === 'FormulaBased'
                  ? 'Arithmetic'
                  : varState.calcType
              : isIndiaPf
                ? 'Percentage'
                : isGenericEarning
                ? genericTemplate
                : selectedRow?.formula?.formulaType ||
                  (newFormulaType && newFormulaType !== 'Formula' ? newFormulaType : 'Arithmetic'),
        mappedComponentCode: isIndiaPf
          ? selectedRow?.formula?.mappedComponentCode ||
            selectedRow?.component?.formulaReference ||
            'PF-IN'
          : isIndiaPt
            ? selectedRow?.formula?.mappedComponentCode ||
              selectedRow?.component?.formulaReference ||
              'PT-TN'
            : isIndiaEsi
              ? selectedRow?.formula?.mappedComponentCode ||
                selectedRow?.component?.formulaReference ||
                'ESI-IN'
              : isIndiaTds
                ? selectedRow?.formula?.mappedComponentCode ||
                  selectedRow?.component?.formulaReference ||
                  'TDS-IN'
                : selectedRow?.formula?.mappedComponentCode || activeComponentCode || null,
        countryCode: selectedCc || countryCode,
        currencyCode: selectedCur || currencyCode,
        astJson: serializeAst(ast),
        expressionPreview,
        returnType: 'Decimal',
        precision,
        rounding: isDamageRecovery && drConfig.rounding === 'None' ? 'HalfUp' : rounding,
        effectiveFrom: effectiveFrom || null,
        effectiveTo: effectiveTo || null,
        notes: isDamageRecovery
          ? serializeDamageRecoveryNotes({
              ...drConfig,
              effectiveFrom,
              effectiveTo,
            })
          : isFixedEarning
            ? buildFixedEarningExplanation(activeComponentCode, activeName, fixedState, currencyCode)
            : isVariableEarning
              ? buildVariableEarningExplanation(activeComponentCode, activeName, varState, currencyCode)
              : `Configured via Guided Formula Builder (${dedConfig.employeeEligibility || 'All Employees'})`,
        status: resolvedStatus,
        dependencies: componentDeps.length > 0 ? componentDeps : undefined,
      });

      // Persist Eligibility JSON on the linked Global Payroll Component (if component exists)
      if (componentDetail.data) {
        const comp = componentDetail.data;
        const compVer = comp.currentVersion;
        if (compVer?.isImmutable) {
          await createComponentVersion.mutateAsync({
            id: comp.id,
            payload: {
              effectiveFrom: effectiveFrom || null,
              effectiveTo: effectiveTo || null,
            },
          });
        }
        await saveComponent.mutateAsync({
          id: comp.id,
          code: comp.code,
          name: comp.name,
          description: comp.description ?? null,
          category: overviewCategory || comp.category,
          status: comp.status,
          calculationType: compVer?.calculationType ?? 'Formula',
          formulaReference: saved.code,
          calculationBase: compVer?.calculationBase ?? null,
          taxability: compVer?.taxability ?? null,
          pensionability: compVer?.pensionability ?? null,
          socialInsuranceClassification: compVer?.socialInsuranceClassification ?? null,
          employerContributionClassification: compVer?.employerContributionClassification ?? null,
          prorationRule: compVer?.prorationRule ?? null,
          roundingRule: compVer?.roundingRule ?? rounding,
          effectiveFrom: effectiveFrom || compVer?.effectiveFrom || null,
          effectiveTo: effectiveTo || compVer?.effectiveTo || null,
          countryCodes: compVer?.countryCodes?.length ? compVer.countryCodes : [countryCode],
          currencyCode: compVer?.currencyCode ?? currencyCode,
          eligibilityJson: serializeUaeDeductionConfigJson(dedConfig),
        });
      }

      if (resolvedStatus === 'Active') {
        await publishFormula.mutateAsync(saved.id);
      }

      const syncLinkedStatutoryRule = async (
        existingRule: {
          id: string;
          code: string;
          name: string;
          description?: string | null;
          ruleType: string;
          status: string;
          effectiveFrom?: string | null;
          effectiveTo?: string | null;
        },
        fields: {
          wageCeiling?: number | null;
          employeeRate?: number | null;
          employerRate?: number | null;
          slabsJson?: string | null;
          ratesJson?: string | null;
          notes?: string | null;
        },
      ) => {
        const isPublished = existingRule.status.toLowerCase() === 'published';
        if (isPublished) {
          await createStatutoryRuleVersion.mutateAsync({
            id: existingRule.id,
            payload: {
              wageCeiling: fields.wageCeiling ?? null,
              employeeRate: fields.employeeRate ?? null,
              employerRate: fields.employerRate ?? null,
              slabsJson: fields.slabsJson ?? null,
              ratesJson: fields.ratesJson ?? null,
              effectiveFrom: effectiveFrom || existingRule.effectiveFrom || null,
              effectiveTo: effectiveTo || existingRule.effectiveTo || null,
              notes: fields.notes ?? null,
            },
          });
        } else {
          await saveStatutoryRule.mutateAsync({
            id: existingRule.id,
            code: existingRule.code,
            name: existingRule.name,
            description: existingRule.description ?? null,
            countryCode: selectedCc || countryCode,
            ruleType: existingRule.ruleType,
            wageCeiling: fields.wageCeiling ?? null,
            employeeRate: fields.employeeRate ?? null,
            employerRate: fields.employerRate ?? null,
            slabsJson: fields.slabsJson ?? null,
            ratesJson: fields.ratesJson ?? null,
            effectiveFrom: effectiveFrom || existingRule.effectiveFrom || null,
            effectiveTo: effectiveTo || existingRule.effectiveTo || null,
            notes: fields.notes ?? null,
          });
        }
        if (resolvedStatus === 'Active') {
          await publishStatutoryRule.mutateAsync(existingRule.id);
        }
      };

      // Sync PT slabs + salaryBasis (EmployeeGross / SelectedComponents) to the linked Statutory Rule
      if (isIndiaPt) {
        const ptRuleCode =
          selectedRow?.formula?.mappedComponentCode ||
          selectedRow?.component?.formulaReference ||
          'PT-TN';
        const existingPtRule = (statutoryRulesQuery.data ?? []).find(
          (r) =>
            r.code.toUpperCase() === ptRuleCode.toUpperCase() ||
            r.ruleType.toUpperCase() === 'PT',
        );
        if (existingPtRule) {
          await syncLinkedStatutoryRule(existingPtRule, {
            slabsJson: serializePtSlabsJson(ptState.slabs),
            ratesJson: serializeIndiaPtRatesJson(ptState),
            notes: `linkedComponentCode:${activeComponentCode || 'PT'}`,
          });
        }
      }

      if (isUaeLeaveEncashment) {
        const leErrors = validateUaeLeaveEncashmentState(leState, effectiveFrom, effectiveTo);
        if (leErrors.length > 0) {
          setErrorMessage(leErrors.join(' '));
          return null;
        }
      }
      if (isUaeOvertime) {
        const otErrors = validateUaeOvertimeState(otState, effectiveFrom, effectiveTo);
        if (otErrors.length > 0) {
          setErrorMessage(otErrors.join(' '));
          return null;
        }
      }
      if (isUaeGuidedDeduction) {
        const dedErrors = validateUaeGuidedDeductionState(uaeDedState, effectiveFrom, effectiveTo);
        if (dedErrors.length > 0) {
          setErrorMessage(dedErrors.join(' '));
          return null;
        }
      }

      // Sync India ESI threshold, EE/ER rates, wage components & continuation rules to linked Statutory Rule
      if (isIndiaEsi) {
        const esiErrors = validateIndiaEsiConfig(esiState, effectiveFrom, effectiveTo);
        if (esiErrors.length > 0) {
          setErrorMessage(esiErrors.join(' '));
          return null;
        }
        const esiRuleCode =
          selectedRow?.formula?.mappedComponentCode ||
          selectedRow?.component?.formulaReference ||
          'ESI-IN';
        const existingEsiRule = (statutoryRulesQuery.data ?? []).find(
          (r) =>
            r.code.toUpperCase() === esiRuleCode.toUpperCase() ||
            r.ruleType.toUpperCase() === 'ESI',
        );
        if (existingEsiRule) {
          await syncLinkedStatutoryRule(existingEsiRule, {
            wageCeiling: esiState.wageThreshold,
            employeeRate: esiState.employeeRate,
            employerRate: esiState.employerRate,
            ratesJson: serializeIndiaEsiRatesJson(esiState),
            notes: `linkedComponentCode:${activeComponentCode || 'ESI'}`,
          });
        }
      }

      // Sync India TDS Old & New Regime slabs, standard deductions, rebates, marginal relief & cess to linked Statutory Rule
      if (isIndiaTds) {
        const tdsErrors = validateTdsConfig(tdsConfig, effectiveFrom, effectiveTo);
        if (tdsErrors.length > 0) {
          setErrorMessage(tdsErrors.join(' '));
          return null;
        }
        const tdsRuleCode =
          selectedRow?.formula?.mappedComponentCode ||
          selectedRow?.component?.formulaReference ||
          'TDS-IN';
        const existingTdsRule = (statutoryRulesQuery.data ?? []).find(
          (r) =>
            r.code.toUpperCase() === tdsRuleCode.toUpperCase() ||
            r.ruleType.toUpperCase() === 'TDS',
        );
        if (existingTdsRule) {
          await syncLinkedStatutoryRule(existingTdsRule, {
            slabsJson: serializeTdsConfigJson(tdsConfig),
            ratesJson: serializeTdsRatesJson(tdsConfig),
            notes: `linkedComponentCode:${activeComponentCode || 'TDS'}`,
          });
        }
      }

      setOverviewStatus(resolvedStatus);
      setIsDirty(false);
      setStatusMessage(
        resolvedStatus === 'Draft'
          ? `Saved ${saved.code} as Draft.`
          : `Saved ${saved.code} as ${resolvedStatus}.`,
      );
      onSaved?.(saved.id);
      return saved.id;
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
      let idToPublish = mode === 'existing' ? selectedRow?.formula?.id ?? null : null;
      if (!idToPublish || isDirty) {
        idToPublish = await handleSaveDraft();
      }
      if (!idToPublish) return;
      const published = await publishFormula.mutateAsync(idToPublish);
      setIsDirty(false);
      setStatusMessage(
        `Published ${published.code} (${published.currentVersion?.versionLabel ?? 'v1.0'}) — now immutable.`,
      );
      onSaved?.(published.id);
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    }
  }

  const HeaderIcon = componentIcon(activeComponentCode);
  const displayVersion =
    mode === 'create'
      ? 'v0.1'
      : formulaDetail.data?.currentVersion?.versionLabel || selectedRow?.versionLabel || 'v0.1';
  const displayStatus =
    mode === 'create'
      ? 'Draft'
      : formulaDetail.data?.status || selectedRow?.status || 'Draft';

  const legalEntityList = legalEntities.data ?? [];
  const drBreakdown = testResult?.breakdown?.damageRecoveryBreakdown ?? null;
  const varBreakdown = testResult?.breakdown?.variableEarningBreakdown ?? null;
  const activeCodeUpper = activeComponentCode.toUpperCase();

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
          data-testid="formula-catalogue-drawer"
        >
          {/* Fixed Drawer Header */}
          <div className="flex items-start justify-between gap-3 border-b border-border/80 bg-muted/20 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                <HeaderIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <SheetTitle className="truncate text-base font-semibold text-foreground">
                    {activeName}
                  </SheetTitle>
                  <Badge
                    variant="outline"
                    className={cn(
                      'h-5 px-2 text-[11px] font-medium',
                      overviewStatus === 'Active'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                        : overviewStatus === 'Draft'
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                          : 'border-muted-foreground/40 bg-muted/30 text-muted-foreground',
                    )}
                  >
                    {overviewStatus}
                  </Badge>
                  {mode === 'create' && (
                    <Badge
                      variant="outline"
                      className="h-5 border-indigo-500/40 bg-indigo-500/15 px-2 text-[10px] text-indigo-700 dark:text-indigo-300"
                    >
                      Create New Rule
                    </Badge>
                  )}
                </div>
                <SheetDescription className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                  {activeComponentCode || 'SELECT_COMPONENT'} · {activeFormulaCode || 'NEW_FORMULA'}{' '}
                  · {overviewCountryCurrency.replace('|', ' (')})
                </SheetDescription>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {mode === 'create' && selectedRow && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                  onClick={() => onModeChange('existing')}
                >
                  Edit Existing
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={onClose}
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

        {/* 4 Primary Drawer Tabs */}
        <div className="grid grid-cols-4 gap-1 border-b border-border/80 bg-muted/15 px-3 py-2">
          {(
            [
              { id: 'configuration', label: 'Configuration', icon: Settings2 },
              { id: 'formula', label: 'Formula Builder', icon: Code2 },
              { id: 'eligibility', label: 'Eligibility', icon: Users },
              { id: 'test', label: 'Test & Preview', icon: Play },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-all',
                  active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'border border-transparent text-muted-foreground hover:border-border/80 hover:bg-muted/40 hover:text-foreground',
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Feedback banners */}
        {(errorMessage || statusMessage || duplicateCheck.duplicateFormulaCode || duplicateCheck.duplicatePublishedMapping) && (
          <div className="px-4 pt-2.5">
            <div
              className={cn(
                'flex items-start gap-2 rounded-lg border px-3 py-2 text-xs',
                errorMessage ||
                  duplicateCheck.duplicateFormulaCode ||
                  duplicateCheck.duplicatePublishedMapping
                  ? 'border-destructive/40 bg-destructive/10 text-destructive'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
              )}
            >
              {errorMessage ||
              duplicateCheck.duplicateFormulaCode ||
              duplicateCheck.duplicatePublishedMapping ? (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {errorMessage ||
                  duplicateCheck.duplicateFormulaCode ||
                  duplicateCheck.duplicatePublishedMapping ||
                  statusMessage}
              </span>
            </div>
          </div>
        )}

        {/* Scrollable Tab Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {/* TAB 1: CONFIGURATION */}
          {activeTab === 'configuration' && (
            <div className="space-y-4">
              {mode === 'create' && (
                <section className="space-y-2.5 rounded-lg border border-primary/30 bg-primary/5 p-3">
                  <p className="text-xs font-semibold text-primary">
                    New Deduction / Formula Identity
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Select Component *</Label>
                      <Select
                        value={newCompCode || undefined}
                        onValueChange={(code) => {
                          const match = components.find((c) => c.code === code);
                          setNewCompCode(code);
                          setNewFormulaCode(
                            `${countryCode.toUpperCase() === 'AE' ? 'UAE' : countryCode.toUpperCase()}_${code.toUpperCase()}_CUSTOM`,
                          );
                          setNewFormulaName(match ? `${match.name} Rule` : `${code} Rule`);
                          setDedConfig(createDefaultUaeDeductionConfig(code));
                          setIsDirty(true);
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="Choose component…" />
                        </SelectTrigger>
                        <SelectContent>
                          {components.map((c) => (
                            <SelectItem key={c.id} value={c.code} className="text-xs">
                              {c.name} ({c.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Formula Code *</Label>
                      <Input
                        className="h-8 font-mono text-xs"
                        value={newFormulaCode}
                        onChange={(e) => {
                          setNewFormulaCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''));
                          setIsDirty(true);
                        }}
                        placeholder="e.g. UAE_CUSTOM_DEDUCTION"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Formula Name *</Label>
                      <Input
                        className="h-8 text-xs"
                        value={newFormulaName}
                        onChange={(e) => {
                          setNewFormulaName(e.target.value);
                          setIsDirty(true);
                        }}
                        placeholder="e.g. Damage Recovery Rule"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Calculation Type</Label>
                      <Select
                        value={newFormulaType}
                        onValueChange={(v) => {
                          setNewFormulaType(v);
                          setIsDirty(true);
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Formula">Formula</SelectItem>
                          <SelectItem value="DirectInput">Input</SelectItem>
                          <SelectItem value="Fixed">Fixed</SelectItem>
                          <SelectItem value="Percentage">Percentage</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </section>
              )}

              {/* Existing Configuration | Add New Configuration Switcher */}
              {mode === 'existing' && selectedRow && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2">
                  <div className="inline-flex rounded-md border border-border/80 bg-background/60 p-0.5">
                    <button
                      type="button"
                      className="rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground"
                    >
                      Existing Configuration
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onModeChange('create');
                        setNewCompCode(selectedRow.componentCode);
                        setNewFormulaCode(`${selectedRow.formulaCode}_V2`);
                        setNewFormulaName(`${selectedRow.name} (Additional)`);
                      }}
                      className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                    >
                      <Plus className="h-3 w-3" />
                      Add New Configuration
                    </button>
                  </div>

                  {componentFormulas.length > 1 && (
                    <Select
                      value={formulaId ?? undefined}
                      onValueChange={(id) => setSelectedConfigFormulaId(id)}
                    >
                      <SelectTrigger className="h-7 w-[220px] text-[11px]">
                        <SelectValue placeholder="Select configuration…" />
                      </SelectTrigger>
                      <SelectContent>
                        {componentFormulas.map((f) => (
                          <SelectItem key={f.id} value={f.id} className="text-xs">
                            {f.code} ({f.versionLabel ?? 'v0.1'} · {f.status})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}

              {/* Info Banner */}
              <div className="flex items-start gap-2.5 rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-xs text-sky-800/90 dark:text-sky-200/90">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>
                  {isFixedEarning
                    ? `Configure how ${activeName} (${activeComponentCode}) is calculated as a Fixed Earning in ${countryCode} (${currencyCode}) payroll.`
                    : isVariableEarning
                      ? `Configure how ${activeName} (${activeComponentCode}) is calculated as a Variable Earning in ${countryCode} (${currencyCode}) payroll.`
                      : isIndiaPf
                        ? `Configure Employee Provident Fund (${activeComponentCode}) wage base, contribution rate, and statutory wage ceiling in ${countryCode} (${currencyCode}) payroll.`
                        : isIndiaPt
                          ? `Configure Half-Yearly Professional Tax (${activeComponentCode}) wage components, slab bands, and installment strategy in ${countryCode} (${currencyCode}) payroll.`
                          : isIndiaEsi
                            ? `Configure India ESI (${activeComponentCode}) eligibility threshold, wage base component mapping, employee & employer rates, and contribution-period continuation.`
                            : isIndiaTds
                            ? `Configure India Salary TDS (${activeComponentCode}) Old & New Tax Regimes, progressive slabs, age categories, deductions, rebates, surcharge, cess and monthly distribution.`
                            : isGenericEarning
                        ? `Configure how ${activeName} (${activeComponentCode}) is calculated as an Earning in ${countryCode} (${currencyCode}) payroll.`
                    : `Configure how ${activeName} is recovered from the employee's salary, including limits, frequency and applicability.`}
                </span>
              </div>

              {/* Component & Formula Overview (configured form controls matching table columns) */}
              {mode === 'existing' && (
                <section className="space-y-2.5 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Component &amp; Formula Overview
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Formula / Component</Label>
                      <Input
                        className="h-9 text-xs"
                        value={`${activeName}${activeComponentCode ? ` (${activeComponentCode})` : ''}`}
                        readOnly
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Category</Label>
                      <Select
                        value={overviewCategory}
                        onValueChange={(v) => {
                          setOverviewCategory(v);
                          setIsDirty(true);
                        }}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(isAeCountry
                            ? [
                                'Fixed Earnings',
                                'Variable Earnings',
                                'Employee Deductions',
                                'Employer Contributions',
                                'Statutory',
                              ]
                            : [
                                'Earnings',
                                'Employee Deductions',
                                'Employer Contributions',
                                'Statutory',
                              ]
                          ).map((cat) => (
                            <SelectItem key={cat} value={cat} className="text-xs">
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Calculation Type</Label>
                      <Select
                        value={
                          isDamageRecovery
                            ? drConfig.calculationMethod
                            : isFixedEarning
                              ? fixedState.calcType
                              : isVariableEarning
                                ? varState.calcType
                                : genericTemplate
                        }
                        onValueChange={(v) => {
                          if (isDamageRecovery) {
                            patchDrConfig({ calculationMethod: v as DamageRecoveryCalcMethod });
                          } else if (isFixedEarning) {
                            patchFixedState({ calcType: v as UaeFixedEarningGuidedState['calcType'] });
                          } else if (isVariableEarning) {
                            patchVarState({ calcType: v as UaeVariableEarningGuidedState['calcType'] });
                          } else {
                            applyGenericGuidedTemplate(
                              v as 'Percentage' | 'Fixed' | 'DirectInput' | 'CapFloor' | 'Balance',
                            );
                          }
                        }}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {isDamageRecovery ? (
                            DAMAGE_RECOVERY_CALC_METHODS.map((m) => (
                              <SelectItem key={m.value} value={m.value} className="text-xs">
                                {m.label}
                              </SelectItem>
                            ))
                          ) : isFixedEarning ? (
                            <>
                              <SelectItem value="Fixed" className="text-xs">Fixed Amount</SelectItem>
                              <SelectItem value="Percentage" className="text-xs">Percentage</SelectItem>
                              <SelectItem value="Balance" className="text-xs">Balance</SelectItem>
                              <SelectItem value="FormulaBased" className="text-xs">Formula Based</SelectItem>
                            </>
                          ) : isVariableEarning ? (
                            <>
                              <SelectItem value="Commission" className="text-xs">Commission %</SelectItem>
                              <SelectItem value="DirectInput" className="text-xs">Direct Input</SelectItem>
                              <SelectItem value="Fixed" className="text-xs">Fixed Amount</SelectItem>
                              <SelectItem value="Percentage" className="text-xs">Percentage</SelectItem>
                              <SelectItem value="CapFloor" className="text-xs">Cap / Floor</SelectItem>
                              <SelectItem value="FormulaBased" className="text-xs">Formula Based</SelectItem>
                            </>
                          ) : (
                            <>
                              <SelectItem value="Fixed" className="text-xs">Fixed Amount</SelectItem>
                              <SelectItem value="Percentage" className="text-xs">Percentage</SelectItem>
                              <SelectItem value="Balance" className="text-xs">Balance (Gross − Components)</SelectItem>
                              <SelectItem value="DirectInput" className="text-xs">Formula Based</SelectItem>
                              <SelectItem value="CapFloor" className="text-xs">Cap / Floor</SelectItem>
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Formula Code</Label>
                      <Input
                        className="h-9 font-mono text-xs text-amber-400"
                        value={activeFormulaCode || '—'}
                        readOnly
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Status</Label>
                      <Select
                        value={overviewStatus}
                        onValueChange={(v) => {
                          setOverviewStatus(v as 'Active' | 'Inactive' | 'Draft');
                          setIsDirty(true);
                        }}
                      >
                        <SelectTrigger
                          className={cn(
                            'h-9 text-xs font-medium',
                            overviewStatus === 'Active'
                              ? 'text-emerald-400'
                              : overviewStatus === 'Draft'
                                ? 'text-amber-400'
                                : 'text-muted-foreground',
                          )}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Active" className="text-xs text-emerald-400">
                            Active
                          </SelectItem>
                          <SelectItem value="Draft" className="text-xs text-amber-400">
                            Draft
                          </SelectItem>
                          <SelectItem value="Inactive" className="text-xs text-muted-foreground">
                            Inactive
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Country / Currency</Label>
                      <Select
                        value={overviewCountryCurrency}
                        onValueChange={(v) => {
                          setOverviewCountryCurrency(v);
                          setIsDirty(true);
                        }}
                      >
                        <SelectTrigger className="h-9 font-mono text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from(
                            new Set([
                              `${countryCode}|${currencyCode}`,
                              'IN|INR',
                              'AE|AED',
                              'SA|SAR',
                              'GB|GBP',
                              'US|USD',
                              'SG|SGD',
                            ]),
                          ).map((pair) => {
                            const [cc, cur] = pair.split('|');
                            return (
                              <SelectItem key={pair} value={pair} className="font-mono text-xs">
                                {cc} ({cur})
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </section>
              )}

              {/* Calculation Details Card */}
              <section className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                <div className="flex items-center gap-2">
                  <Calculator className="h-4 w-4 text-primary" />
                  <h3 className="text-xs font-semibold text-foreground">Calculation Details</h3>
                </div>

                {isFixedEarning ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Calculation Type</Label>
                        <Input
                          className="h-9 bg-muted/30 text-xs font-medium"
                          value={fixedState.calcType}
                          readOnly
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Formula Code</Label>
                        <Input
                          className="h-9 bg-muted/30 font-mono text-xs text-primary"
                          value={activeFormulaCode}
                          readOnly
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
                        <Label className="text-xs">Rounding</Label>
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
                      <strong className="text-emerald-400">Active Rule:</strong> {plainExplanation}
                    </div>
                  </div>
                ) : isVariableEarning ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Calculation Type</Label>
                        <Input
                          className="h-9 text-xs"
                          value={
                            varState.calcType === 'Commission'
                              ? 'Commission %'
                              : varState.calcType === 'DirectInput'
                                ? 'Direct Input (Approved)'
                                : varState.calcType === 'CapFloor'
                                  ? 'Cap / Floor'
                                  : varState.calcType === 'FormulaBased'
                                    ? 'Formula Based'
                                    : varState.calcType
                          }
                          readOnly
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Payout Frequency</Label>
                        <Select
                          value={varState.payoutFrequency}
                          onValueChange={(v) =>
                            patchVarState({ payoutFrequency: v as VariablePayoutFrequency })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {VARIABLE_PAYOUT_FREQUENCIES.map((f) => (
                              <SelectItem key={f.value} value={f.value} className="text-xs">
                                {f.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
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
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-muted/15 px-3 py-2 text-xs">
                        <span>Requires Approval Before Payroll</span>
                        <Switch
                          checked={varState.requiresApproval}
                          onCheckedChange={(checked) =>
                            patchVarState({ requiresApproval: checked })
                          }
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-muted/15 px-3 py-2 text-xs">
                        <span>Prevent Duplicate Period Payout</span>
                        <Switch
                          checked={varState.preventDuplicates}
                          onCheckedChange={(checked) =>
                            patchVarState({ preventDuplicates: checked })
                          }
                        />
                      </label>
                    </div>
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-xs text-muted-foreground">
                      <strong className="text-emerald-400">Active Rule:</strong> {plainExplanation}
                    </div>
                  </div>
                ) : isDamageRecovery ? (
                  <div className="space-y-3">
                    <UaeDamageRecoveryConfigSection
                      cfg={drConfig}
                      onPatch={patchDrConfig}
                      currencyCode={currencyCode}
                    />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">
                        Calculation Method <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={drConfig.calculationMethod}
                        onValueChange={(v) =>
                          patchDrConfig({ calculationMethod: v as DamageRecoveryCalcMethod })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DAMAGE_RECOVERY_CALC_METHODS.map((m) => (
                            <SelectItem key={m.value} value={m.value} className="text-xs">
                              {m.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">
                        Deduction Basis <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={drConfig.deductionBasis}
                        onValueChange={(v) =>
                          patchDrConfig({ deductionBasis: v as DamageRecoveryDeductionBasis })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DAMAGE_RECOVERY_BASIS_OPTIONS.map((b) => (
                            <SelectItem key={b.value} value={b.value} className="text-xs">
                              {b.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">
                        Default Recovery Amount ({currencyCode}){' '}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="h-9 font-mono text-xs"
                        value={drConfig.defaultRecoveryAmount}
                        onChange={(e) =>
                          patchDrConfig({
                            defaultRecoveryAmount: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">
                        Maximum Deduction per Period ({currencyCode})
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="h-9 font-mono text-xs"
                        value={drConfig.maxDeductionPerPeriod}
                        onChange={(e) =>
                          patchDrConfig({
                            maxDeductionPerPeriod: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">
                        Recovery Period <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={drConfig.recoveryPeriod}
                        onValueChange={(v) =>
                          patchDrConfig({ recoveryPeriod: v as DamageRecoveryPeriod })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DAMAGE_RECOVERY_PERIOD_OPTIONS.map((p) => (
                            <SelectItem key={p.value} value={p.value} className="text-xs">
                              {p.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Rounding</Label>
                      <Select
                        value={drConfig.rounding}
                        onValueChange={(v) =>
                          patchDrConfig({ rounding: v as DamageRecoveryRounding })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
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
                ) : isIndiaPf ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">PF Wage Base</Label>
                        <Select
                          value={pfState.wageBaseMode}
                          onValueChange={(v) =>
                            patchPfState({ wageBaseMode: v as IndiaPfWageBaseOption })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {INDIA_PF_WAGE_BASE_OPTIONS.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value} className="text-xs">
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Employee PF Rate (%)</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          className="h-9 font-mono text-xs"
                          value={pfState.employeeRate}
                          onChange={(e) =>
                            patchPfState({ employeeRate: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">PF Wage Ceiling ({currencyCode})</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          disabled={!pfState.applyCeiling}
                          value={pfState.wageCeiling}
                          onChange={(e) =>
                            patchPfState({ wageCeiling: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Rounding</Label>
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

                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-muted/15 px-3 py-2 text-xs">
                      <span>Apply PF Wage Ceiling (Cap at {currencyCode} {pfState.wageCeiling.toLocaleString('en-IN')})</span>
                      <Switch
                        checked={pfState.applyCeiling}
                        onCheckedChange={(checked) => patchPfState({ applyCeiling: checked })}
                      />
                    </label>

                    {pfState.wageBaseMode === 'CustomComponents' && (
                      <div className="space-y-1.5">
                        <Label className="text-xs">Eligible Salary Components</Label>
                        <div className="flex flex-wrap gap-1.5">
                          {(balanceSelectableComponents.length > 0
                            ? balanceSelectableComponents
                            : [{ varName: 'Component.BASIC', code: 'BASIC', name: 'Basic Salary' }]
                          ).map((item) => {
                            const selected = pfState.selectedWageComponents.includes(item.varName);
                            return (
                              <button
                                key={item.varName}
                                type="button"
                                onClick={() => {
                                  const next = selected
                                    ? pfState.selectedWageComponents.filter((c) => c !== item.varName)
                                    : [...pfState.selectedWageComponents, item.varName];
                                  if (next.length === 0) return;
                                  patchPfState({ selectedWageComponents: next });
                                }}
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors',
                                  selected
                                    ? 'border-amber-400 bg-amber-400/15 font-medium text-amber-700 dark:text-amber-300'
                                    : 'border-border/70 bg-background/40 text-muted-foreground hover:text-foreground',
                                )}
                              >
                                <span>{item.name}</span>
                                <span className="font-mono text-[10px] opacity-75">{item.code}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-xs text-muted-foreground">
                      <strong className="text-emerald-400">Active PF Formula:</strong>{' '}
                      <span className="font-mono text-foreground">
                        {buildIndiaPfReadableFormula(pfState, currencyCode)}
                      </span>
                    </div>
                  </div>
                ) : isIndiaPt ? (
                  <div className="space-y-3">
                    {/* PT Wage Basis Selector: Employee Gross vs Selected Components */}
                    <div className="space-y-1">
                      <Label className="text-xs">PT Wage Basis</Label>
                      <Select
                        value={ptState.wageBasis}
                        onValueChange={(v) => patchPtState({ wageBasis: v as PtWageBasis })}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EmployeeGross" className="text-xs">
                            Employee Gross Salary (Salary.Gross — dynamic per employee)
                          </SelectItem>
                          <SelectItem value="SelectedComponents" className="text-xs">
                            Selected Salary Components (e.g., BASIC + HRA + SPECIAL)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* PT Wage Formula Components (when SelectedComponents is chosen) */}
                    {ptState.wageBasis === 'SelectedComponents' && (
                    <div className="space-y-1.5">
                      <Label className="text-xs">
                        PT Wage Components (Default: BASIC + HRA + SPECIAL)
                      </Label>
                      <div className="flex flex-wrap gap-1.5">
                        {(balanceSelectableComponents.length > 0
                          ? balanceSelectableComponents
                          : [
                              { varName: 'Component.BASIC', code: 'BASIC', name: 'Basic Salary' },
                              { varName: 'Component.HRA', code: 'HRA', name: 'House Rent Allowance' },
                              { varName: 'Component.SPECIAL', code: 'SPECIAL', name: 'Special Allowance' },
                            ]
                        ).map((item) => {
                          const selected = ptState.wageComponents.includes(item.varName);
                          return (
                            <button
                              key={item.varName}
                              type="button"
                              onClick={() => {
                                const next = selected
                                  ? ptState.wageComponents.filter((c) => c !== item.varName)
                                  : [...ptState.wageComponents, item.varName];
                                if (next.length === 0) return;
                                patchPtState({ wageComponents: next });
                              }}
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors',
                                selected
                                  ? 'border-amber-400 bg-amber-400/15 font-medium text-amber-700 dark:text-amber-300'
                                  : 'border-border/70 bg-background/40 text-muted-foreground hover:text-foreground',
                              )}
                            >
                              <span>{item.name}</span>
                              <span className="font-mono text-[10px] opacity-75">{item.code}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    )}

                    {/* Half-Year Periods & Deduction Strategy */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Half-Year Period 1</Label>
                        <Input
                          className="h-9 text-xs"
                          value={ptState.period1}
                          onChange={(e) => patchPtState({ period1: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Half-Year Period 2</Label>
                        <Input
                          className="h-9 text-xs"
                          value={ptState.period2}
                          onChange={(e) => patchPtState({ period2: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Installment Deduction Strategy</Label>
                        <Select
                          value={ptState.deductionStrategy}
                          onValueChange={(v) =>
                            patchPtState({ deductionStrategy: v as PtDeductionStrategy })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="FloorInstallments" className="text-xs">
                              Floor Installments (5 × Floor(L/6) + Month 6 Remainder)
                            </SelectItem>
                            <SelectItem value="FullInDesignatedMonth" className="text-xs">
                              Full Liability in Designated Month
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {ptState.deductionStrategy === 'FullInDesignatedMonth' ? (
                        <div className="space-y-1">
                          <Label className="text-xs">Designated Month (1–6)</Label>
                          <Input
                            type="number"
                            min={1}
                            max={6}
                            className="h-9 font-mono text-xs"
                            value={ptState.designatedMonth}
                            onChange={(e) =>
                              patchPtState({
                                designatedMonth: Math.max(1, Math.min(6, Number(e.target.value) || 6)),
                              })
                            }
                          />
                        </div>
                      ) : (
                        <div className="flex items-end">
                          <label className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                            <span>Prevent Duplicate in Half-Year</span>
                            <Switch
                              checked={ptState.preventDuplicateInHalfYear}
                              onCheckedChange={(checked) =>
                                patchPtState({ preventDuplicateInHalfYear: checked })
                              }
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Half-Yearly PT Slab Configuration Table */}
                    <PtSlabConfigurationEditor
                      rows={ptState.slabs}
                      onChange={(slabs) => patchPtState({ slabs })}
                      previewWage={String(
                        (Number(testInputs['Component.BASIC']) || 40000) +
                          (Number(testInputs['Component.HRA']) || 20000) +
                          (Number(testInputs['Component.SPECIAL']) || 20000),
                      )}
                    />

                    {(() => {
                      const slabErrors = validatePtSlabs(ptState.slabs);
                      return slabErrors.length > 0 ? (
                        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          {slabErrors.join(' ')}
                        </div>
                      ) : null;
                    })()}
                  </div>
                ) : isUaeLeaveEncashment ? (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-800 dark:text-sky-200">
                      UAE Federal Decree-Law No. 33 of 2021 (Article 29(9)) — Termination Leave Encashment is calculated strictly on <strong>Basic Salary</strong> (<code>Salary.Basic</code>) divided by the configured daily wage divisor (default <code>30</code>), multiplied by approved eligible unused leave days.
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Encashment Scenario</Label>
                        <Input className="h-9 bg-muted/30 text-xs font-medium" value="Termination Leave Encashment" readOnly />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Wage Basis &amp; Component Mapping</Label>
                        <Input className="h-9 bg-muted/30 font-mono text-xs" value="Basic Salary (Salary.Basic)" readOnly />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Daily Wage Divisor</Label>
                        <Input
                          type="number"
                          min={1}
                          max={366}
                          step="any"
                          className="h-9 font-mono text-xs"
                          value={leState.divisor}
                          onChange={(e) =>
                            patchLeState({ divisor: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                        <p className="text-[10px] text-muted-foreground">Default reference value: 30 days.</p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Eligible Leave Days Source</Label>
                        <Input
                          className="h-9 bg-muted/30 text-xs"
                          value="Approved Eligible Unused Leave Balance (Input.EligibleUnusedLeaveDays)"
                          readOnly
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-2 rounded-lg border border-border/60 bg-background/40 p-2.5">
                        <label className="flex cursor-pointer items-center justify-between text-xs font-medium">
                          <span>Maximum Encashable Days</span>
                          <Switch
                            checked={leState.maxDaysEnabled}
                            onCheckedChange={(checked) => patchLeState({ maxDaysEnabled: checked })}
                          />
                        </label>
                        {leState.maxDaysEnabled && (
                          <Input
                            type="number"
                            min={1}
                            step="any"
                            className="h-8 font-mono text-xs"
                            value={leState.maxDays}
                            onChange={(e) =>
                              patchLeState({ maxDays: Math.max(0, Number(e.target.value) || 0) })
                            }
                            placeholder="e.g. 30"
                          />
                        )}
                        <p className="text-[10px] text-muted-foreground">
                          {leState.maxDaysEnabled
                            ? `Caps eligible leave days at ${leState.maxDays} days before payout.`
                            : 'Disabled by default — full approved eligible balance is encashed.'}
                        </p>
                      </div>

                      <div className="space-y-2 rounded-lg border border-border/60 bg-background/40 p-2.5">
                        <label className="flex cursor-pointer items-center justify-between text-xs font-medium">
                          <span>Maximum Payout Amount ({currencyCode})</span>
                          <Switch
                            checked={leState.maxPayoutEnabled}
                            onCheckedChange={(checked) => patchLeState({ maxPayoutEnabled: checked })}
                          />
                        </label>
                        {leState.maxPayoutEnabled && (
                          <Input
                            type="number"
                            min={1}
                            step="any"
                            className="h-8 font-mono text-xs"
                            value={leState.maxPayout}
                            onChange={(e) =>
                              patchLeState({ maxPayout: Math.max(0, Number(e.target.value) || 0) })
                            }
                            placeholder="e.g. 50000"
                          />
                        )}
                        <p className="text-[10px] text-muted-foreground">
                          {leState.maxPayoutEnabled
                            ? `Caps final payout at ${currencyCode} ${leState.maxPayout.toLocaleString('en-US')}.`
                            : 'Disabled by default — no monetary payout ceiling.'}
                        </p>
                      </div>
                    </div>

                    {(() => {
                      const leErrors = validateUaeLeaveEncashmentState(leState, effectiveFrom, effectiveTo);
                      return leErrors.length > 0 ? (
                        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          {leErrors.join(' ')}
                        </div>
                      ) : null;
                    })()}
                  </div>
                ) : isUaeOvertime ? (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                      <strong>Legal Provenance:</strong> {otState.legalProvenance}
                      {!otState.legallyVerified && (
                        <span className="mt-1 block text-amber-700 dark:text-amber-300">
                          Verification Status: Illustrative statutory reference defaults — verify applicability for your legal entity and employee categories before publishing.
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Wage Base &amp; Mapping</Label>
                        <Input className="h-9 bg-muted/30 font-mono text-xs" value="Basic Salary (Salary.Basic)" readOnly />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Daily Wage Divisor</Label>
                        <Input
                          type="number"
                          min={1}
                          max={366}
                          className="h-9 font-mono text-xs"
                          value={otState.dailyDivisor}
                          onChange={(e) =>
                            patchOtState({ dailyDivisor: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Normal Working Hours / Day</Label>
                        <Input
                          type="number"
                          min={1}
                          max={24}
                          className="h-9 font-mono text-xs"
                          value={otState.normalHoursPerDay}
                          onChange={(e) =>
                            patchOtState({ normalHoursPerDay: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
                      <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Rule A · Normal OT</span>
                        <p className="mt-0.5 font-mono font-semibold text-foreground">
                          +{otState.normalPremiumPct}% ({otState.normalMultiplier}×)
                        </p>
                        <p className="text-[10px] text-muted-foreground">UAE min +25% (1.25×)</p>
                      </div>
                      <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Rule B · Night OT</span>
                        <p className="mt-0.5 font-mono font-semibold text-foreground">
                          +{otState.nightPremiumPct}% ({otState.nightMultiplier}×)
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {otState.nightWindowStart}–{otState.nightWindowEnd} · {otState.excludeShiftWorkers ? 'Non-shift only' : 'Shift override'}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Rule C · Weekly Rest Day</span>
                        <p className="mt-0.5 font-mono font-semibold text-foreground">
                          {otState.restDayCompensationMethod === 'Paid'
                            ? `Paid +${otState.restDayPremiumPct}% (${otState.restDayMultiplier}×)`
                            : 'Substitute Rest Day'}
                        </p>
                        <p className="text-[10px] text-muted-foreground">UAE min +50% (1.50×) paid alt.</p>
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                      <span>Mark Configuration Legally Verified for Target Entity</span>
                      <Switch
                        checked={otState.legallyVerified}
                        onCheckedChange={(checked) => patchOtState({ legallyVerified: checked })}
                      />
                    </label>

                    {(() => {
                      const otErrors = validateUaeOvertimeState(otState, effectiveFrom, effectiveTo);
                      return otErrors.length > 0 ? (
                        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          {otErrors.join(' ')}
                        </div>
                      ) : null;
                    })()}
                  </div>
                ) : isIndiaEsi ? (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                      {INDIA_ESI_DISCLAIMER}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Eligibility Wage Threshold (₹)</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          value={esiState.wageThreshold}
                          onChange={(e) =>
                            patchEsiState({ wageThreshold: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Employee ESI Rate (%)</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          step="0.05"
                          className="h-9 font-mono text-xs"
                          value={esiState.employeeRate}
                          onChange={(e) =>
                            patchEsiState({ employeeRate: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Employer ESI Rate (%)</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          step="0.05"
                          className="h-9 font-mono text-xs"
                          value={esiState.employerRate}
                          onChange={(e) =>
                            patchEsiState({ employerRate: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Contribution Period 1</Label>
                        <Input
                          className="h-9 text-xs"
                          value={esiState.period1}
                          onChange={(e) => patchEsiState({ period1: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Contribution Period 2</Label>
                        <Input
                          className="h-9 text-xs"
                          value={esiState.period2}
                          onChange={(e) => patchEsiState({ period2: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Rounding Method</Label>
                        <Select
                          value={esiState.rounding}
                          onValueChange={(v) =>
                            patchEsiState({ rounding: v as EsiRoundingOption })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="HalfUp" className="text-xs">Half-Up (Standard)</SelectItem>
                            <SelectItem value="Ceil" className="text-xs">Round Up (Ceiling)</SelectItem>
                            <SelectItem value="Floor" className="text-xs">Round Down (Floor)</SelectItem>
                            <SelectItem value="None" className="text-xs">No Rounding</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-end">
                        <label className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                          <span>Continue Coverage Through Period</span>
                          <Switch
                            checked={esiState.continueContributionPeriod}
                            onCheckedChange={(checked) =>
                              patchEsiState({ continueContributionPeriod: checked })
                            }
                          />
                        </label>
                      </div>
                    </div>

                    {/* ESI Wage Base Component Mapping Grid */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">
                          ESI Wage Base Component Mapping
                        </Label>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          Selected: {esiState.wageComponents.join(' + ') || 'None'}
                        </Badge>
                      </div>
                      <div className="overflow-x-auto rounded-lg border border-border/70">
                        <table className="w-full text-[11px]">
                          <thead className="bg-muted/40 text-muted-foreground">
                            <tr>
                              <th className="px-2.5 py-1.5 text-left font-medium">Component</th>
                              <th className="px-2 py-1.5 text-left font-medium">Category</th>
                              <th className="px-2 py-1.5 text-left font-medium">Status</th>
                              <th className="px-2.5 py-1.5 text-right font-medium">Included in ESI</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/50">
                            {DEFAULT_ESI_CATALOG_COMPONENTS.map((comp) => {
                              const included = esiState.wageComponents.includes(comp.code);
                              return (
                                <tr key={comp.code}>
                                  <td className="px-2.5 py-1.5">
                                    <span className="font-mono font-medium text-foreground">
                                      {comp.code}
                                    </span>{' '}
                                    <span className="text-muted-foreground">· {comp.name}</span>
                                  </td>
                                  <td className="px-2 py-1.5 text-muted-foreground">{comp.category}</td>
                                  <td className="px-2 py-1.5">
                                    <Badge variant="outline" className="text-[9px]">Active</Badge>
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right">
                                    <Switch
                                      checked={included}
                                      onCheckedChange={(checked) => {
                                        const next = checked
                                          ? Array.from(new Set([...esiState.wageComponents, comp.code]))
                                          : esiState.wageComponents.filter((c) => c !== comp.code);
                                        if (next.length > 0) patchEsiState({ wageComponents: next });
                                      }}
                                    />
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {(() => {
                      const esiErrors = validateIndiaEsiConfig(esiState, effectiveFrom, effectiveTo);
                      return esiErrors.length > 0 ? (
                        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          {esiErrors.join(' ')}
                        </div>
                      ) : null;
                    })()}
                  </div>
                ) : isIndiaTds ? (
                  <div className="space-y-3">
                    <TdsSlabConfigurationEditor
                      value={tdsConfig}
                      onChange={(next) => {
                        setTdsConfig(next);
                        setIsDirty(true);
                      }}
                      effectiveFrom={effectiveFrom}
                      effectiveTo={effectiveTo}
                      onEffectiveFromChange={(val) => {
                        setEffectiveFrom(val);
                        setIsDirty(true);
                      }}
                      onEffectiveToChange={(val) => {
                        setEffectiveTo(val);
                        setIsDirty(true);
                      }}
                      versionLabel={linkedTdsRuleDetail.data?.currentVersion?.versionLabel ?? null}
                    />
                  </div>
                ) : isGenericEarning ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {genericTemplate === 'Balance' ? (
                        <>
                          <div className="space-y-1">
                            <Label className="text-xs">Base Salary</Label>
                            <Select
                              value={genericBalanceBase}
                              onValueChange={(v) =>
                                applyGenericGuidedTemplate('Balance', { balanceBase: v })
                              }
                            >
                              <SelectTrigger className="h-9 font-mono text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Salary.Gross" className="font-mono text-xs">
                                  Gross (Salary.Gross)
                                </SelectItem>
                                <SelectItem value="Salary.Base" className="font-mono text-xs">
                                  Base (Salary.Base)
                                </SelectItem>
                                <SelectItem value="Salary.MonthlyGross" className="font-mono text-xs">
                                  Monthly Gross (Salary.MonthlyGross)
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Subtracted Components</Label>
                            <Input
                              className="h-9 font-mono text-xs"
                              value={genericBalanceParts.map((p) => p.replace(/^Component\./, '')).join(' + ')}
                              readOnly
                            />
                          </div>
                        </>
                      ) : genericTemplate === 'Fixed' ? (
                        <div className="space-y-1">
                          <Label className="text-xs">Fixed Amount ({currencyCode})</Label>
                          <Input
                            type="number"
                            min={0}
                            className="h-9 font-mono text-xs"
                            value={genericFixed}
                            onChange={(e) => {
                              setGenericFixed(e.target.value);
                              applyGenericGuidedTemplate('Fixed', { fixed: e.target.value });
                            }}
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <Label className="text-xs">Salary Base / Source</Label>
                          <Input
                            className="h-9 font-mono text-xs"
                            value={genericBaseVar || genericDirectVar || 'Salary.Basic'}
                            readOnly
                          />
                        </div>
                      )}
                      {genericTemplate === 'Percentage' && (
                        <div className="space-y-1">
                          <Label className="text-xs">Configured Rate (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            className="h-9 font-mono text-xs"
                            value={genericPct}
                            onChange={(e) => {
                              setGenericPct(e.target.value);
                              applyGenericGuidedTemplate('Percentage', { pct: e.target.value });
                            }}
                          />
                        </div>
                      )}
                      <div className="space-y-1">
                        <Label className="text-xs">Rounding</Label>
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
                      <strong className="text-emerald-400">Active Formula:</strong>{' '}
                      <span className="font-mono text-foreground">{expressionPreview || '—'}</span>
                    </div>
                  </div>
                ) : (
                  /* Dynamic Component-Specific Configuration for LOP, Fine, Loan EMI, Salary Advance, Health Co-Pay, Notice Recovery, etc. */
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Calculation Basis</Label>
                      <Select
                        value={dedConfig.calculationBasis}
                        onValueChange={(v) =>
                          patchDedConfig({
                            calculationBasis: v as UaeDeductionConfig['calculationBasis'],
                          })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ApprovedTransaction">Approved Transaction</SelectItem>
                          <SelectItem value="Gross">Monthly Gross Salary</SelectItem>
                          <SelectItem value="Basic">Basic Salary</SelectItem>
                          <SelectItem value="DailyWage">Daily Wage</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Recovery Type</Label>
                      <Select
                        value={dedConfig.recoveryType}
                        onValueChange={(v) =>
                          patchDedConfig({
                            recoveryType: v as UaeDeductionConfig['recoveryType'],
                          })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Full">Full (Single Occurrence)</SelectItem>
                          <SelectItem value="Instalment">Installment-Based</SelectItem>
                          <SelectItem value="Percentage">Percentage</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">
                        Maximum Monthly Recovery ({currencyCode})
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-9 font-mono text-xs"
                        value={dedConfig.maxMonthlyRecovery ?? ''}
                        placeholder="No monthly cap"
                        onChange={(e) =>
                          patchDedConfig({
                            maxMonthlyRecovery: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Rounding</Label>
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

                    {/* Component-specific fields */}
                    {(activeCodeUpper === 'LOP' || activeCodeUpper === 'NOTICE_PERIOD_RECOVERY') && (
                      <div className="space-y-1">
                        <Label className="text-xs">Payroll Divisor (Days)</Label>
                        <Input
                          type="number"
                          min={1}
                          max={31}
                          className="h-9 font-mono text-xs"
                          value={dedConfig.payrollDivisor ?? 30}
                          onChange={(e) =>
                            patchDedConfig({ payrollDivisor: Number(e.target.value) || 30 })
                          }
                        />
                      </div>
                    )}

                    {activeCodeUpper === 'NOTICE_PERIOD_RECOVERY' && (
                      <div className="space-y-1">
                        <Label className="text-xs">Contractual Notice Days</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          value={dedConfig.noticeDays ?? 30}
                          onChange={(e) =>
                            patchDedConfig({ noticeDays: Number(e.target.value) || 0 })
                          }
                        />
                      </div>
                    )}

                    {activeCodeUpper === 'FINE' && (
                      <div className="space-y-1">
                        <Label className="text-xs">Max Monthly Wage Limit (%)</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          className="h-9 font-mono text-xs"
                          value={dedConfig.maxMonthlyWagePercent ?? 5}
                          onChange={(e) =>
                            patchDedConfig({ maxMonthlyWagePercent: Number(e.target.value) || 0 })
                          }
                        />
                      </div>
                    )}

                    {activeCodeUpper === 'HEALTH_COPAY' && (
                      <>
                        <div className="space-y-1">
                          <Label className="text-xs">Co-Pay Percentage (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            className="h-9 font-mono text-xs"
                            value={dedConfig.copayPercentage ?? 20}
                            onChange={(e) =>
                              patchDedConfig({ copayPercentage: Number(e.target.value) || 0 })
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Plan Claim Limit ({currencyCode})</Label>
                          <Input
                            type="number"
                            min={0}
                            className="h-9 font-mono text-xs"
                            value={dedConfig.claimLimit ?? 1000}
                            onChange={(e) =>
                              patchDedConfig({ claimLimit: Number(e.target.value) || 0 })
                            }
                          />
                        </div>
                      </>
                    )}

                    {activeCodeUpper === 'SALARY_ADVANCE' && (
                      <div className="space-y-1">
                        <Label className="text-xs">Default Installment Count</Label>
                        <Input
                          type="number"
                          min={1}
                          className="h-9 font-mono text-xs"
                          value={dedConfig.instalmentCount ?? 5}
                          onChange={(e) =>
                            patchDedConfig({ instalmentCount: Number(e.target.value) || 1 })
                          }
                        />
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Recovery Policy Card (Deductions only) */}
              {!isFixedEarning && !isVariableEarning && !isGenericEarning && !isUaeLeaveEncashment && !isUaeOvertime && !isIndiaPf && !isIndiaPt && !isIndiaEsi && !isIndiaTds && (
              <section className="space-y-2.5 rounded-xl border border-border/70 bg-muted/15 p-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <h3 className="text-xs font-semibold text-foreground">Recovery Policy</h3>
                </div>

                <div className="space-y-2">
                  <label className="flex cursor-pointer items-center gap-3 text-xs text-foreground">
                    <Switch
                      checked={isDamageRecovery ? drConfig.requiresApproval : dedConfig.approvalRequired}
                      onCheckedChange={(checked) => {
                        if (isDamageRecovery) {
                          patchDrConfig({ requiresApproval: checked });
                        } else {
                          patchDedConfig({ approvalRequired: checked });
                        }
                      }}
                    />
                    <span>Requires approval for recovery</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-3 text-xs text-foreground">
                    <Switch
                      checked={
                        isDamageRecovery
                          ? drConfig.allowPartialRecovery
                          : dedConfig.recoveryType === 'Instalment'
                      }
                      onCheckedChange={(checked) => {
                        if (isDamageRecovery) {
                          patchDrConfig({ allowPartialRecovery: checked });
                        } else {
                          patchDedConfig({ recoveryType: checked ? 'Instalment' : 'Full' });
                        }
                      }}
                    />
                    <span>Allow partial recovery (installments)</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-3 text-xs text-foreground">
                    <Switch
                      checked={applyOnlyActiveEmployees}
                      onCheckedChange={(checked) => {
                        setApplyOnlyActiveEmployees(checked);
                        setIsDirty(true);
                      }}
                    />
                    <span>Apply only to active employees</span>
                  </label>
                </div>
              </section>
              )}

              {/* Applicability Card */}
              <section className="space-y-2.5 rounded-xl border border-border/70 bg-muted/15 p-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  <h3 className="text-xs font-semibold text-foreground">Applicability</h3>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label className="text-[11px]">
                      Applicable Legal Entity <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={drConfig.applicableLegalEntity}
                      onValueChange={(v) => patchDrConfig({ applicableLegalEntity: v })}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All Legal Entities">All Legal Entities</SelectItem>
                        {legalEntityList.map((le) => (
                          <SelectItem key={le.id} value={le.name} className="text-xs">
                            {le.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px]">
                      Employee Category <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={drConfig.employeeCategory}
                      onValueChange={(v) => patchDrConfig({ employeeCategory: v })}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All Employees">All Employees</SelectItem>
                        <SelectItem value="UAE Nationals">UAE Nationals</SelectItem>
                        <SelectItem value="Expatriates">Expatriates</SelectItem>
                        <SelectItem value="GCC Nationals">GCC Nationals</SelectItem>
                        <SelectItem value="Full-Time Permanent">Full-Time Permanent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px]">Employment Type</Label>
                    <Select
                      value={employmentType}
                      onValueChange={(v) => {
                        setEmploymentType(v);
                        setIsDirty(true);
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All Types">All Employment Types</SelectItem>
                        <SelectItem value="Full-Time">Full-Time</SelectItem>
                        <SelectItem value="Part-Time">Part-Time</SelectItem>
                        <SelectItem value="Contract">Fixed-Term Contract</SelectItem>
                        <SelectItem value="Intern">Intern</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </section>

              {/* Effective Dates Card */}
              <section className="space-y-2.5 rounded-xl border border-border/70 bg-muted/15 p-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <h3 className="text-xs font-semibold text-foreground">Effective Dates</h3>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label className="text-[11px]">
                      Effective From <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      type="date"
                      className="h-8 text-xs"
                      value={effectiveFrom}
                      onChange={(e) => {
                        setEffectiveFrom(e.target.value);
                        setIsDirty(true);
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Effective To</Label>
                    <Input
                      type="date"
                      className="h-8 text-xs"
                      value={effectiveTo}
                      onChange={(e) => {
                        setEffectiveTo(e.target.value);
                        setIsDirty(true);
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">
                      Status <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={displayStatus === 'Active' || displayStatus === 'Published' ? 'Active' : 'Draft'}
                      disabled
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="Draft">Draft</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: FORMULA BUILDER */}
          {activeTab === 'formula' && (
            <div className="space-y-3.5">
              {/* Top Guided Mode / Advanced (AST) Pill Switcher */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleFormulaModeSwitch('guided')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all',
                    formulaEditMode === 'guided'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'border border-border/80 bg-muted/20 text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Guided Mode
                </button>
                <button
                  type="button"
                  onClick={() => handleFormulaModeSwitch('advanced')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all',
                    formulaEditMode === 'advanced'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'border border-border/80 bg-muted/20 text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  Advanced (AST)
                </button>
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
                          isFixedEarning
                            ? buildFixedEarningAst(fixedState)
                            : isVariableEarning
                              ? buildVariableEarningAst(activeComponentCode, varState)
                              : buildUaeDamageRecoveryFormulaAst(drConfig),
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

              {formulaEditMode === 'guided' && isFixedEarning ? (
                <UaeFixedEarningGuidedPanel
                  componentCode={activeComponentCode}
                  componentName={activeName}
                  currencyCode={currencyCode}
                  state={fixedState}
                  ast={ast}
                  precision={precision}
                  rounding={rounding}
                  onChangeState={patchFixedState}
                  onSwitchToAdvanced={() => setFormulaEditMode('advanced')}
                />
              ) : formulaEditMode === 'guided' && isVariableEarning ? (
                <UaeVariableEarningGuidedPanel
                  componentCode={activeComponentCode}
                  componentName={activeName}
                  currencyCode={currencyCode}
                  state={varState}
                  ast={ast}
                  precision={precision}
                  rounding={rounding}
                  onChangeState={patchVarState}
                  onSwitchToAdvanced={() => setFormulaEditMode('advanced')}
                />
              ) : formulaEditMode === 'guided' && isIndiaPf ? (
                <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Employee PF Guided Formula Builder
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      PF Contribution Base = Apply Ceiling ? Min(Eligible PF Wage, PF Wage Ceiling) : Eligible PF Wage
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">PF Wage Base</Label>
                      <Select
                        value={pfState.wageBaseMode}
                        onValueChange={(v) =>
                          patchPfState({ wageBaseMode: v as IndiaPfWageBaseOption })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {INDIA_PF_WAGE_BASE_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} className="text-xs">
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Employee PF Rate (%)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        className="h-9 font-mono text-xs"
                        value={pfState.employeeRate}
                        onChange={(e) =>
                          patchPfState({ employeeRate: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">PF Wage Ceiling ({currencyCode})</Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-9 font-mono text-xs"
                        disabled={!pfState.applyCeiling}
                        value={pfState.wageCeiling}
                        onChange={(e) =>
                          patchPfState({ wageCeiling: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </div>
                    <div className="flex items-end">
                      <label className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                        <span>Apply Wage Ceiling</span>
                        <Switch
                          checked={pfState.applyCeiling}
                          onCheckedChange={(checked) => patchPfState({ applyCeiling: checked })}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ) : formulaEditMode === 'guided' && isIndiaPt ? (
                <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Professional Tax Guided Formula Builder
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Configure how employee wages map to half-yearly PT slabs and monthly installments.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">PT Wage Basis</Label>
                      <Select
                        value={ptState.wageBasis}
                        onValueChange={(v) => patchPtState({ wageBasis: v as PtWageBasis })}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EmployeeGross" className="text-xs">
                            Employee Gross Salary (Dynamic per Employee)
                          </SelectItem>
                          <SelectItem value="SelectedComponents" className="text-xs">
                            Selected Salary Components
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Installment Deduction Strategy</Label>
                      <Select
                        value={ptState.deductionStrategy}
                        onValueChange={(v) =>
                          patchPtState({ deductionStrategy: v as PtDeductionStrategy })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="FloorInstallments" className="text-xs">
                            Monthly Floor Installments (5 × Floor(L/6) + Mo 6 Balance)
                          </SelectItem>
                          <SelectItem value="FullInDesignatedMonth" className="text-xs">
                            Full Half-Year Liability in Designated Month
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {ptState.wageBasis === 'SelectedComponents' && (
                    <div className="space-y-1.5">
                      <Label className="text-xs">Included Wage Components</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { code: 'Component.BASIC', label: 'Basic' },
                          { code: 'Component.HRA', label: 'HRA' },
                          { code: 'Component.SPECIAL', label: 'Special Allowance' },
                        ].map((item) => {
                          const active = ptState.wageComponents.includes(item.code);
                          return (
                            <button
                              key={item.code}
                              type="button"
                              onClick={() => {
                                const next = active
                                  ? ptState.wageComponents.filter((c) => c !== item.code)
                                  : [...ptState.wageComponents, item.code];
                                if (next.length > 0) patchPtState({ wageComponents: next });
                              }}
                              className={cn(
                                'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                                active
                                  ? 'border-primary bg-primary/15 text-primary'
                                  : 'border-border/70 bg-background/50 text-muted-foreground hover:text-foreground',
                              )}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {ptState.deductionStrategy === 'FullInDesignatedMonth' ? (
                      <div className="space-y-1">
                        <Label className="text-xs">Designated Deduction Month (1–6)</Label>
                        <Input
                          type="number"
                          min={1}
                          max={6}
                          className="h-9 font-mono text-xs"
                          value={ptState.designatedMonth}
                          onChange={(e) =>
                            patchPtState({
                              designatedMonth: Math.max(1, Math.min(6, Number(e.target.value) || 6)),
                            })
                          }
                        />
                      </div>
                    ) : (
                      <div className="rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs text-muted-foreground">
                        Configured Slabs: <strong className="text-foreground">{ptState.slabs.length} bands</strong>{' '}
                        ({ptState.period1} / {ptState.period2})
                      </div>
                    )}
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                      <span>Prevent Duplicate in Half-Year</span>
                      <Switch
                        checked={ptState.preventDuplicateInHalfYear}
                        onCheckedChange={(checked) =>
                          patchPtState({ preventDuplicateInHalfYear: checked })
                        }
                      />
                    </label>
                  </div>
                </div>
              ) : formulaEditMode === 'guided' && isUaeLeaveEncashment ? (
                <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      UAE Termination Leave Encashment — Guided Builder
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Adjust daily wage divisor and optional caps without editing raw AST nodes. Switching to Advanced (AST) preserves your formula.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Wage Basis</Label>
                      <Input className="h-9 bg-muted/30 font-mono text-xs" value="Salary.Basic" readOnly />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Daily Wage Divisor</Label>
                      <Input
                        type="number"
                        min={1}
                        max={366}
                        step="any"
                        className="h-9 font-mono text-xs"
                        value={leState.divisor}
                        onChange={(e) =>
                          patchLeState({ divisor: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Eligible Leave Days Input</Label>
                      <Input
                        className="h-9 bg-muted/30 font-mono text-xs"
                        value="Input.EligibleUnusedLeaveDays"
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-2 rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <label className="flex cursor-pointer items-center justify-between text-xs font-medium">
                        <span>Enable Maximum Encashable Days</span>
                        <Switch
                          checked={leState.maxDaysEnabled}
                          onCheckedChange={(checked) => patchLeState({ maxDaysEnabled: checked })}
                        />
                      </label>
                      {leState.maxDaysEnabled && (
                        <Input
                          type="number"
                          min={1}
                          step="any"
                          className="h-8 font-mono text-xs"
                          value={leState.maxDays}
                          onChange={(e) =>
                            patchLeState({ maxDays: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      )}
                    </div>

                    <div className="space-y-2 rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <label className="flex cursor-pointer items-center justify-between text-xs font-medium">
                        <span>Enable Maximum Payout Cap ({currencyCode})</span>
                        <Switch
                          checked={leState.maxPayoutEnabled}
                          onCheckedChange={(checked) => patchLeState({ maxPayoutEnabled: checked })}
                        />
                      </label>
                      {leState.maxPayoutEnabled && (
                        <Input
                          type="number"
                          min={1}
                          step="any"
                          className="h-8 font-mono text-xs"
                          value={leState.maxPayout}
                          onChange={(e) =>
                            patchLeState({ maxPayout: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Rounding Mode</Label>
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
                  </div>
                </div>
              ) : formulaEditMode === 'guided' && isUaeOvertime ? (
                <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        UAE Overtime Rules — Guided Builder
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Configure Normal OT, Night OT (10 PM–4 AM), and Weekly Rest Day OT independently. Switching to Advanced (AST) preserves your formula.
                      </p>
                    </div>
                  </div>

                  {/* Three Guided Rule Sub-Tabs */}
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border/70 bg-background/50 p-1">
                    {(
                      [
                        { id: 'normal', label: 'Normal OT (+25%)' },
                        { id: 'night', label: 'Night OT (+50%)' },
                        { id: 'restDay', label: 'Weekly Rest Day' },
                      ] as const
                    ).map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setOtRuleTab(sub.id)}
                        className={cn(
                          'rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                          otRuleTab === sub.id
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground',
                        )}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>

                  {/* Shared Wage Base Controls */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Wage Base</Label>
                      <Input className="h-9 bg-muted/30 font-mono text-xs" value="Salary.Basic" readOnly />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Daily Divisor</Label>
                      <Input
                        type="number"
                        min={1}
                        max={366}
                        className="h-9 font-mono text-xs"
                        value={otState.dailyDivisor}
                        onChange={(e) =>
                          patchOtState({ dailyDivisor: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Normal Hours / Day</Label>
                      <Input
                        type="number"
                        min={1}
                        max={24}
                        className="h-9 font-mono text-xs"
                        value={otState.normalHoursPerDay}
                        onChange={(e) =>
                          patchOtState({ normalHoursPerDay: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </div>
                  </div>

                  {/* Rule A: Normal OT */}
                  {otRuleTab === 'normal' && (
                    <div className="space-y-3 rounded-lg border border-border/60 bg-background/40 p-3">
                      <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
                        <span>Enable Normal Overtime Rule</span>
                        <Switch
                          checked={otState.normalOtEnabled}
                          onCheckedChange={(checked) => patchOtState({ normalOtEnabled: checked })}
                        />
                      </label>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Premium Percentage (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            step="1"
                            className="h-9 font-mono text-xs"
                            value={otState.normalPremiumPct}
                            onChange={(e) => {
                              const pct = Math.max(0, Number(e.target.value) || 0);
                              patchOtState({
                                normalPremiumPct: pct,
                                normalMultiplier: premiumToMultiplier(pct),
                              });
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Multiplier</Label>
                          <Input
                            type="number"
                            min={1}
                            step="0.05"
                            className="h-9 font-mono text-xs"
                            value={otState.normalMultiplier}
                            onChange={(e) => {
                              const mult = Math.max(0, Number(e.target.value) || 0);
                              patchOtState({
                                normalMultiplier: mult,
                                normalPremiumPct: multiplierToPremium(mult),
                              });
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Approved Hours Source</Label>
                          <Input
                            className="h-9 bg-muted/30 font-mono text-xs"
                            value="Input.NormalOvertimeHours"
                            readOnly
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/50 bg-muted/15 px-3 py-2">
                        <label className="flex cursor-pointer items-center gap-2 text-xs">
                          <Switch
                            checked={otState.normalMaxHoursEnabled}
                            onCheckedChange={(checked) => patchOtState({ normalMaxHoursEnabled: checked })}
                          />
                          <span>Optional Maximum Normal OT Hours Cap</span>
                        </label>
                        {otState.normalMaxHoursEnabled && (
                          <Input
                            type="number"
                            min={0.5}
                            step="0.5"
                            className="h-8 w-24 font-mono text-xs"
                            value={otState.normalMaxHours}
                            onChange={(e) =>
                              patchOtState({ normalMaxHours: Math.max(0, Number(e.target.value) || 0) })
                            }
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {/* Rule B: Night OT */}
                  {otRuleTab === 'night' && (
                    <div className="space-y-3 rounded-lg border border-border/60 bg-background/40 p-3">
                      <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
                        <span>Enable Night Overtime Rule (UAE Article 19)</span>
                        <Switch
                          checked={otState.nightOtEnabled}
                          onCheckedChange={(checked) => patchOtState({ nightOtEnabled: checked })}
                        />
                      </label>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label className="text-xs">Night Premium (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            step="1"
                            className="h-9 font-mono text-xs"
                            value={otState.nightPremiumPct}
                            onChange={(e) => {
                              const pct = Math.max(0, Number(e.target.value) || 0);
                              patchOtState({
                                nightPremiumPct: pct,
                                nightMultiplier: premiumToMultiplier(pct),
                              });
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Night Multiplier</Label>
                          <Input
                            type="number"
                            min={1}
                            step="0.05"
                            className="h-9 font-mono text-xs"
                            value={otState.nightMultiplier}
                            onChange={(e) => {
                              const mult = Math.max(0, Number(e.target.value) || 0);
                              patchOtState({
                                nightMultiplier: mult,
                                nightPremiumPct: multiplierToPremium(mult),
                              });
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Night Window Start</Label>
                          <Input
                            type="time"
                            className="h-9 font-mono text-xs"
                            value={otState.nightWindowStart}
                            onChange={(e) => patchOtState({ nightWindowStart: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Night Window End</Label>
                          <Input
                            type="time"
                            className="h-9 font-mono text-xs"
                            value={otState.nightWindowEnd}
                            onChange={(e) => patchOtState({ nightWindowEnd: e.target.value })}
                          />
                        </div>
                      </div>
                      <label className="flex cursor-pointer items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                        <div>
                          <span className="font-medium">Exclude Shift Workers (UAE Article 19 Default)</span>
                          <p className="text-[10px] text-amber-800/80 dark:text-amber-200/80">
                            Shift workers do not automatically receive the special 50% night overtime premium under Article 19.
                          </p>
                        </div>
                        <Switch
                          checked={otState.excludeShiftWorkers}
                          onCheckedChange={(checked) => patchOtState({ excludeShiftWorkers: checked })}
                        />
                      </label>
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/50 bg-muted/15 px-3 py-2">
                        <label className="flex cursor-pointer items-center gap-2 text-xs">
                          <Switch
                            checked={otState.nightMaxHoursEnabled}
                            onCheckedChange={(checked) => patchOtState({ nightMaxHoursEnabled: checked })}
                          />
                          <span>Optional Maximum Night OT Hours Cap</span>
                        </label>
                        {otState.nightMaxHoursEnabled && (
                          <Input
                            type="number"
                            min={0.5}
                            step="0.5"
                            className="h-8 w-24 font-mono text-xs"
                            value={otState.nightMaxHours}
                            onChange={(e) =>
                              patchOtState({ nightMaxHours: Math.max(0, Number(e.target.value) || 0) })
                            }
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {/* Rule C: Weekly Rest Day OT */}
                  {otRuleTab === 'restDay' && (
                    <div className="space-y-3 rounded-lg border border-border/60 bg-background/40 p-3">
                      <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
                        <span>Enable Weekly Rest Day Overtime Rule</span>
                        <Switch
                          checked={otState.restDayOtEnabled}
                          onCheckedChange={(checked) => patchOtState({ restDayOtEnabled: checked })}
                        />
                      </label>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Compensation Method</Label>
                          <Select
                            value={otState.restDayCompensationMethod}
                            onValueChange={(v) =>
                              patchOtState({ restDayCompensationMethod: v as RestDayCompensationMethod })
                            }
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Paid" className="text-xs">
                                Paid Compensation
                              </SelectItem>
                              <SelectItem value="SubstituteRestDay" className="text-xs">
                                Substitute Rest Day
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Paid Premium (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            step="1"
                            disabled={otState.restDayCompensationMethod !== 'Paid'}
                            className="h-9 font-mono text-xs"
                            value={otState.restDayPremiumPct}
                            onChange={(e) => {
                              const pct = Math.max(0, Number(e.target.value) || 0);
                              patchOtState({
                                restDayPremiumPct: pct,
                                restDayMultiplier: premiumToMultiplier(pct),
                              });
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Paid Multiplier</Label>
                          <Input
                            type="number"
                            min={1}
                            step="0.05"
                            disabled={otState.restDayCompensationMethod !== 'Paid'}
                            className="h-9 font-mono text-xs"
                            value={otState.restDayMultiplier}
                            onChange={(e) => {
                              const mult = Math.max(0, Number(e.target.value) || 0);
                              patchOtState({
                                restDayMultiplier: mult,
                                restDayPremiumPct: multiplierToPremium(mult),
                              });
                            }}
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        When an approved Substitute Rest Day is granted, cash rest-day overtime is automatically suppressed to prevent duplicate compensation.
                      </p>
                    </div>
                  )}

                  {/* Rounding & Precision */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Rounding Mode</Label>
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
                  </div>
                </div>
              ) : formulaEditMode === 'guided' && isUaeGuidedDeduction ? (
                <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      UAE Employee Deduction — Guided Formula Builder ({uaeDedState.deductionType})
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Configure calculation method, salary base, limits, and rounding without manually editing AST. Switching to Advanced (AST) preserves your formula.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Calculation Method</Label>
                      <Select
                        value={uaeDedState.method}
                        onValueChange={(v) =>
                          patchUaeDedState({ method: v as UaeDeductionCalcMethod })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {UAE_DEDUCTION_METHOD_OPTIONS[uaeDedState.deductionType].map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} className="text-xs">
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {(uaeDedState.method === 'percentage' ||
                      uaeDedState.method === 'conditional' ||
                      uaeDedState.maxRecoverySalaryPctEnabled ||
                      uaeDedState.deductionType === 'Lop' ||
                      uaeDedState.deductionType === 'NoticePeriodRecovery') && (
                      <div className="space-y-1">
                        <Label className="text-xs">Eligible Salary Base</Label>
                        <Select
                          value={uaeDedState.salaryBaseVar}
                          onValueChange={(v) =>
                            patchUaeDedState({
                              salaryBaseVar: v as UaeGuidedDeductionState['salaryBaseVar'],
                            })
                          }
                        >
                          <SelectTrigger className="h-9 font-mono text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Salary.MonthlyGross" className="font-mono text-xs">
                              Monthly Gross (Salary.MonthlyGross)
                            </SelectItem>
                            <SelectItem value="Salary.Basic" className="font-mono text-xs">
                              Basic Salary (Salary.Basic)
                            </SelectItem>
                            <SelectItem value="Salary.SelectedComponents" className="font-mono text-xs">
                              Selected Components (Salary.SelectedComponents)
                            </SelectItem>
                            <SelectItem value="Salary.LastMonthlyWage" className="font-mono text-xs">
                              Last Monthly Wage (Salary.LastMonthlyWage)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  {(uaeDedState.deductionType === 'SalaryAdvance' ||
                    uaeDedState.deductionType === 'LoanEmi') && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {uaeDedState.deductionType === 'LoanEmi' && (
                        <div className="space-y-1">
                          <Label className="text-xs">Loan Type</Label>
                          <Select
                            value={uaeDedState.loanType ?? 'PersonalLoan'}
                            onValueChange={(v) => patchUaeDedState({ loanType: v })}
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {UAE_LOAN_TYPE_OPTIONS.map((lt) => (
                                <SelectItem key={lt.value} value={lt.value} className="text-xs">
                                  {lt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      <div className="space-y-1">
                        <Label className="text-xs">Recovery Frequency</Label>
                        <Select
                          value={uaeDedState.recoveryFrequency ?? 'Monthly'}
                          onValueChange={(v) =>
                            patchUaeDedState({ recoveryFrequency: v as UaeRecoveryFrequency })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {UAE_RECOVERY_FREQUENCY_OPTIONS.map((freq) => (
                              <SelectItem key={freq.value} value={freq.value} className="text-xs">
                                {freq.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {uaeDedState.method === 'fixed' && (
                        <div className="space-y-1">
                          <Label className="text-xs">
                            {uaeDedState.deductionType === 'LoanEmi'
                              ? `Fixed Instalment (${currencyCode})`
                              : `Fixed Monthly Recovery (${currencyCode})`}
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            className="h-9 font-mono text-xs"
                            value={uaeDedState.fixedAmount}
                            onChange={(e) =>
                              patchUaeDedState({
                                fixedAmount: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                          />
                        </div>
                      )}

                      <div className="space-y-1">
                        <Label className="text-xs">Min Recovery / Period ({currencyCode})</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          value={uaeDedState.minRecoveryAmount ?? 0}
                          onChange={(e) =>
                            patchUaeDedState({
                              minRecoveryAmount: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                        />
                      </div>
                    </div>
                  )}

                  {(uaeDedState.deductionType === 'SalaryAdvance' ||
                    uaeDedState.deductionType === 'LoanEmi') && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-2 rounded-lg border border-border/60 bg-background/40 p-2.5">
                        <label className="flex cursor-pointer items-center justify-between text-xs font-medium">
                          <span>Max Recovery % of Salary</span>
                          <Switch
                            checked={Boolean(uaeDedState.maxRecoverySalaryPctEnabled)}
                            onCheckedChange={(checked) =>
                              patchUaeDedState({ maxRecoverySalaryPctEnabled: checked })
                            }
                          />
                        </label>
                        {uaeDedState.maxRecoverySalaryPctEnabled && (
                          <Input
                            type="number"
                            min={1}
                            max={100}
                            className="h-8 font-mono text-xs"
                            value={uaeDedState.maxRecoverySalaryPct ?? 25}
                            onChange={(e) =>
                              patchUaeDedState({
                                maxRecoverySalaryPct: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                          />
                        )}
                      </div>

                      {uaeDedState.method === 'fullbalance' ? (
                        <div className="space-y-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5">
                          <label className="flex cursor-pointer items-center justify-between text-xs font-medium text-amber-800 dark:text-amber-200">
                            <span>Repayment Policy Allows Full Balance</span>
                            <Switch
                              checked={Boolean(uaeDedState.fullBalancePolicyAllowed)}
                              onCheckedChange={(checked) =>
                                patchUaeDedState({ fullBalancePolicyAllowed: checked })
                              }
                            />
                          </label>
                          <p className="text-[10px] text-amber-800/80 dark:text-amber-200/80">
                            Explicitly required before full remaining balance recovery can execute.
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5 text-[11px] text-emerald-800 dark:text-emerald-200">
                          <p className="font-medium">Hard Repayment Safeguards Active</p>
                          <p className="mt-0.5 text-[10px] text-muted-foreground">
                            Never exceeds outstanding balance; blocks cancelled/rejected records, pre-start-date periods, and duplicate reruns server-side.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(uaeDedState.deductionType === 'Lop' ||
                      uaeDedState.deductionType === 'NoticePeriodRecovery') && (
                      <div className="space-y-1">
                        <Label className="text-xs">Daily Wage Divisor</Label>
                        <Input
                          type="number"
                          min={1}
                          max={366}
                          className="h-9 font-mono text-xs"
                          value={uaeDedState.divisor}
                          onChange={(e) =>
                            patchUaeDedState({ divisor: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>
                    )}

                    {(uaeDedState.method === 'percentage' ||
                      uaeDedState.method === 'percentagebalance') && (
                      <div className="space-y-1">
                        <Label className="text-xs">
                          {uaeDedState.method === 'percentagebalance'
                            ? 'Percentage of Outstanding Balance (%)'
                            : 'Recovery Percentage (%)'}
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          className="h-9 font-mono text-xs"
                          value={uaeDedState.percentage}
                          onChange={(e) =>
                            patchUaeDedState({ percentage: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>
                    )}

                    {uaeDedState.method === 'peroccurrence' && (
                      <div className="space-y-1">
                        <Label className="text-xs">Amount Per Occurrence ({currencyCode})</Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-9 font-mono text-xs"
                          value={uaeDedState.amountPerOccurrence}
                          onChange={(e) =>
                            patchUaeDedState({
                              amountPerOccurrence: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      <Label className="text-xs">Aggregate Statutory Cap (%)</Label>
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        className="h-9 font-mono text-xs"
                        value={uaeDedState.aggregateLimitPct}
                        onChange={(e) =>
                          patchUaeDedState({
                            aggregateLimitPct: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-2 rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <label className="flex cursor-pointer items-center justify-between text-xs font-medium">
                        <span>Maximum Monthly Deduction Cap ({currencyCode})</span>
                        <Switch
                          checked={uaeDedState.maxCapEnabled}
                          onCheckedChange={(checked) => patchUaeDedState({ maxCapEnabled: checked })}
                        />
                      </label>
                      {uaeDedState.maxCapEnabled && (
                        <Input
                          type="number"
                          min={1}
                          className="h-8 font-mono text-xs"
                          value={uaeDedState.maxCapAmount}
                          onChange={(e) =>
                            patchUaeDedState({ maxCapAmount: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      )}
                    </div>

                    {uaeDedState.deductionType === 'Lop' ? (
                      <div className="space-y-2 rounded-lg border border-border/60 bg-background/40 p-2.5">
                        <label className="flex cursor-pointer items-center justify-between text-xs font-medium">
                          <span>Maximum LOP Days per Payroll</span>
                          <Switch
                            checked={uaeDedState.maxLopDaysEnabled}
                            onCheckedChange={(checked) =>
                              patchUaeDedState({ maxLopDaysEnabled: checked })
                            }
                          />
                        </label>
                        {uaeDedState.maxLopDaysEnabled && (
                          <Input
                            type="number"
                            min={1}
                            max={31}
                            className="h-8 font-mono text-xs"
                            value={uaeDedState.maxLopDays}
                            onChange={(e) =>
                              patchUaeDedState({ maxLopDays: Math.max(0, Number(e.target.value) || 0) })
                            }
                          />
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2 rounded-lg border border-border/60 bg-background/40 p-2.5">
                        <label className="flex cursor-pointer items-center justify-between text-xs font-medium">
                          <span>Legally Verified for Target Entity</span>
                          <Switch
                            checked={uaeDedState.legallyVerified}
                            onCheckedChange={(checked) =>
                              patchUaeDedState({ legallyVerified: checked })
                            }
                          />
                        </label>
                        <p className="text-[10px] text-muted-foreground">
                          Approval &amp; duplicate recovery guards enforced server-side.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Rounding Mode</Label>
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
                  </div>
                </div>
              ) : formulaEditMode === 'guided' && isIndiaEsi ? (
                <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      India ESI Guided Formula Builder
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Configure ESI wage base components, eligibility threshold, contribution-period continuation, and separate Employee &amp; Employer rates.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Eligibility Threshold (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-9 font-mono text-xs"
                        value={esiState.wageThreshold}
                        onChange={(e) =>
                          patchEsiState({ wageThreshold: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Employee Rate (%)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step="0.05"
                        className="h-9 font-mono text-xs"
                        value={esiState.employeeRate}
                        onChange={(e) =>
                          patchEsiState({ employeeRate: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Employer Rate (%)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step="0.05"
                        className="h-9 font-mono text-xs"
                        value={esiState.employerRate}
                        onChange={(e) =>
                          patchEsiState({ employerRate: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Included ESI Wage Base Components</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {DEFAULT_ESI_CATALOG_COMPONENTS.map((comp) => {
                        const active = esiState.wageComponents.includes(comp.code);
                        return (
                          <button
                            key={comp.code}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? esiState.wageComponents.filter((c) => c !== comp.code)
                                : [...esiState.wageComponents, comp.code];
                              if (next.length > 0) patchEsiState({ wageComponents: next });
                            }}
                            className={cn(
                              'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                              active
                                ? 'border-primary bg-primary/15 text-primary'
                                : 'border-border/70 bg-background/50 text-muted-foreground hover:text-foreground',
                            )}
                          >
                            {comp.code}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                    <span>Contribution-Period Continuation ({esiState.period1} / {esiState.period2})</span>
                    <Switch
                      checked={esiState.continueContributionPeriod}
                      onCheckedChange={(checked) =>
                        patchEsiState({ continueContributionPeriod: checked })
                      }
                    />
                  </label>
                </div>
              ) : formulaEditMode === 'guided' && isIndiaTds ? (
                <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      India TDS Guided Formula Builder
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Configure tax year, default regime, standard deductions, and cess. Edit individual slab brackets in the Configuration tab.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Financial Year</Label>
                      <Select
                        value={tdsConfig.financialYear}
                        onValueChange={(fy) => {
                          setTdsConfig((prev) => ({ ...prev, financialYear: fy }));
                          setIsDirty(true);
                        }}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TDS_FINANCIAL_YEARS.map((fy) => (
                            <SelectItem key={fy} value={fy} className="text-xs">
                              {fy}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Default Employee Tax Regime</Label>
                      <Select
                        value={tdsConfig.defaultRegime}
                        onValueChange={(reg) => {
                          setTdsConfig((prev) => ({ ...prev, defaultRegime: reg as TdsRegimeKey }));
                          setIsDirty(true);
                        }}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="New" className="text-xs">
                            New Tax Regime ({tdsConfig.newRegime.slabs.length} slabs)
                          </SelectItem>
                          <SelectItem value="Old" className="text-xs">
                            Old Tax Regime (Age-based slabs)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">New Regime Standard Deduction (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-9 font-mono text-xs"
                        value={tdsConfig.newRegime.standardDeduction}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTdsConfig((prev) => ({
                            ...prev,
                            newRegime: { ...prev.newRegime, standardDeduction: val },
                          }));
                          setIsDirty(true);
                        }}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Old Regime Standard Deduction (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-9 font-mono text-xs"
                        value={tdsConfig.oldRegime.standardDeduction}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTdsConfig((prev) => ({
                            ...prev,
                            oldRegime: { ...prev.oldRegime, standardDeduction: val },
                          }));
                          setIsDirty(true);
                        }}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Health &amp; Education Cess (%)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={25}
                        step="0.5"
                        className="h-9 font-mono text-xs"
                        value={tdsConfig.newRegime.cessPercent}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTdsConfig((prev) => ({
                            ...prev,
                            newRegime: { ...prev.newRegime, cessPercent: val },
                            oldRegime: { ...prev.oldRegime, cessPercent: val },
                          }));
                          setIsDirty(true);
                        }}
                      />
                    </div>

                    <div className="flex items-end">
                      <div className="w-full rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs text-muted-foreground">
                        Monthly Rule:{' '}
                        <strong className="text-foreground">Remaining Tax ÷ Remaining Months</strong>
                      </div>
                    </div>
                  </div>
                </div>
              ) : isDamageRecovery && formulaEditMode === 'guided' ? (
                <UaeDamageRecoveryGuidedFormulaCards
                  cfg={drConfig}
                  onPatch={patchDrConfig}
                  currencyCode={currencyCode}
                />
              ) : formulaEditMode === 'guided' ? (
                <div className="space-y-3.5">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Build Calculation Formula
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {isGenericEarning
                        ? 'Create the earning formula using a simple and guided approach.'
                        : 'Create the deduction formula using a simple and guided approach.'}
                    </p>
                  </div>

                  {/* 5-Tile Calculation Type Selector */}
                  <div className="space-y-1.5">
                    <Label className="text-xs">
                      Calculation Type <span className="text-destructive">*</span>
                    </Label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {(
                        [
                          {
                            id: 'Fixed',
                            label: 'Fixed Amount',
                            icon: Coins,
                            active: isDamageRecovery
                              ? drConfig.calculationMethod === 'Fixed'
                              : genericTemplate === 'Fixed',
                          },
                          {
                            id: 'Percentage',
                            label: 'Percentage',
                            icon: Percent,
                            active: isDamageRecovery
                              ? drConfig.calculationMethod === 'Percentage'
                              : genericTemplate === 'Percentage',
                          },
                          {
                            id: 'FormulaBased',
                            label: 'Formula Based',
                            icon: Calculator,
                            active: isDamageRecovery
                              ? drConfig.calculationMethod === 'DirectInput'
                              : genericTemplate === 'DirectInput' || genericTemplate === 'CapFloor',
                          },
                          {
                            id: 'Installment',
                            label: isGenericEarning ? 'Balance' : 'Installment',
                            icon: CalendarClock,
                            active: isDamageRecovery
                              ? drConfig.calculationMethod === 'Installment'
                              : isGenericEarning
                                ? genericTemplate === 'Balance'
                              : false,
                          },
                          {
                            id: 'Conditional',
                            label: 'Conditional',
                            icon: SlidersHorizontal,
                            active: false,
                          },
                        ] as const
                      ).map((tile) => {
                        const TileIcon = tile.icon;
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            onClick={() => {
                              if (tile.id === 'Conditional') {
                                setAst(createEmptyConditional());
                                setFormulaEditMode('advanced');
                                setIsDirty(true);
                                return;
                              }
                              if (isDamageRecovery) {
                                const methodMap: Record<string, DamageRecoveryCalcMethod> = {
                                  Fixed: 'Fixed',
                                  Percentage: 'Percentage',
                                  FormulaBased: 'DirectInput',
                                  Installment: 'Installment',
                                };
                                patchDrConfig({ calculationMethod: methodMap[tile.id] });
                              } else {
                                if (tile.id === 'Fixed') applyGenericGuidedTemplate('Fixed');
                                else if (tile.id === 'Percentage')
                                  applyGenericGuidedTemplate('Percentage');
                                else if (tile.id === 'Installment')
                                  applyGenericGuidedTemplate(
                                    isGenericEarning ? 'Balance' : 'CapFloor',
                                  );
                                else
                                  applyGenericGuidedTemplate(
                                    applyMaxLimit ? 'CapFloor' : 'DirectInput',
                                  );
                              }
                            }}
                            className={cn(
                              'flex flex-col items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2.5 text-center transition-all',
                              tile.active
                                ? 'border-primary bg-primary/12 text-primary shadow-xs'
                                : 'border-border/70 bg-muted/15 text-muted-foreground hover:border-border hover:text-foreground',
                            )}
                          >
                            <TileIcon
                              className={cn(
                                'h-4 w-4',
                                tile.active ? 'text-primary' : 'text-muted-foreground',
                              )}
                            />
                            <span className="text-[11px] font-medium leading-tight">
                              {tile.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Guided Inputs Row (Balance Builder OR Source + Value) */}
                  {!isDamageRecovery && genericTemplate === 'Balance' ? (
                    <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label className="text-xs">
                            Base Salary <span className="text-destructive">*</span>
                          </Label>
                          <Select
                            value={genericBalanceBase}
                            onValueChange={(v) =>
                              applyGenericGuidedTemplate('Balance', { balanceBase: v })
                            }
                          >
                            <SelectTrigger className="h-9 font-mono text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Salary.Gross" className="font-mono text-xs">
                                Gross (Salary.Gross)
                              </SelectItem>
                              <SelectItem value="Salary.Base" className="font-mono text-xs">
                                Base (Salary.Base)
                              </SelectItem>
                              <SelectItem value="Salary.MonthlyGross" className="font-mono text-xs">
                                Monthly Gross (Salary.MonthlyGross)
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex items-end">
                          <label className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
                            <span>Prevent Negative (Floor at 0)</span>
                            <Switch
                              checked={genericBalanceFloorZero}
                              onCheckedChange={(checked) =>
                                applyGenericGuidedTemplate('Balance', { floorZero: checked })
                              }
                            />
                          </label>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs">
                          Subtract Components <span className="text-destructive">*</span>
                        </Label>
                        <div className="flex flex-wrap gap-1.5">
                          {(balanceSelectableComponents.length > 0
                            ? balanceSelectableComponents
                            : [
                                { varName: 'Component.BASIC', code: 'BASIC', name: 'Basic Salary' },
                                { varName: 'Component.HRA', code: 'HRA', name: 'House Rent Allowance' },
                                { varName: 'Component.LTA', code: 'LTA', name: 'LTA' },
                              ]
                          ).map((item) => {
                            const selected = genericBalanceParts.includes(item.varName);
                            return (
                              <button
                                key={item.varName}
                                type="button"
                                onClick={() => {
                                  const next = selected
                                    ? genericBalanceParts.filter((p) => p !== item.varName)
                                    : [...genericBalanceParts, item.varName];
                                  if (next.length === 0) return;
                                  applyGenericGuidedTemplate('Balance', { balanceParts: next });
                                }}
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
                                  selected
                                    ? 'border-amber-400 bg-amber-400/15 font-medium text-amber-700 dark:text-amber-300'
                                    : 'border-border/70 bg-background/40 text-muted-foreground hover:text-foreground',
                                )}
                              >
                                <span>{item.name}</span>
                                <span className="font-mono text-[10px] opacity-75">{item.code}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <div className="space-y-1">
                        <Label className="text-xs">
                          {isGenericEarning ? 'Salary Base / Source' : 'Recovery Amount Source'}{' '}
                          <span className="text-destructive">*</span>
                        </Label>
                        {isDamageRecovery ? (
                          <Select
                            value={recoverySource}
                            onValueChange={(v) => {
                              setRecoverySource(v);
                              if (v === 'Salary.Basic') {
                                patchDrConfig({ calculationMethod: 'Percentage' });
                              } else if (v === 'FixedDefault') {
                                patchDrConfig({ calculationMethod: 'Fixed' });
                              } else if (drConfig.calculationMethod === 'Fixed') {
                                patchDrConfig({
                                  calculationMethod: applyMaxLimit ? 'Installment' : 'DirectInput',
                                });
                              }
                            }}
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Input.ApprovedDamageRecovery" className="text-xs">
                                Approved Recovery Amount
                              </SelectItem>
                              <SelectItem value="FixedDefault" className="text-xs">
                                Fixed Default Amount
                              </SelectItem>
                              <SelectItem value="Salary.Basic" className="text-xs">
                                Basic Salary (Percentage)
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Select
                            value={genericDirectVar}
                            onValueChange={(v) => {
                              setGenericDirectVar(v);
                              setGenericBaseVar(v);
                              applyGenericGuidedTemplate(
                                genericTemplate === 'Percentage'
                                  ? 'Percentage'
                                  : applyMaxLimit
                                    ? 'CapFloor'
                                    : 'DirectInput',
                                { directVar: v, baseVar: v },
                              );
                            }}
                          >
                            <SelectTrigger className="h-9 font-mono text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(variables.length > 0
                                ? variables.slice(0, 40)
                                : [
                                    { code: 'Input.ApprovedFineAmount', label: 'Approved Fine' },
                                    { code: 'Input.ApprovedEMI', label: 'Approved EMI' },
                                    { code: 'Salary.Basic', label: 'Basic Salary' },
                                  ]
                              ).map((v) => (
                                <SelectItem key={v.code} value={v.code} className="font-mono text-xs">
                                  {v.label} ({v.code})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>

                      <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-muted/15 px-2.5 py-1.5 text-xs">
                        <span className="text-muted-foreground">Apply Maximum Limit</span>
                        <Switch
                          checked={applyMaxLimit}
                          onCheckedChange={(checked) => {
                            setApplyMaxLimit(checked);
                            if (isDamageRecovery) {
                              patchDrConfig({
                                maxDeductionPerPeriod: checked
                                  ? drConfig.maxDeductionPerPeriod || 5000
                                  : 0,
                              });
                            } else {
                              applyGenericGuidedTemplate(checked ? 'CapFloor' : 'DirectInput');
                            }
                          }}
                        />
                      </label>
                    </div>

                    <div className="space-y-2">
                      {isDamageRecovery && drConfig.calculationMethod === 'Fixed' ? (
                        <div className="space-y-1">
                          <Label className="text-xs">
                            Fixed Recovery Amount ({currencyCode}){' '}
                            <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            className="h-9 font-mono text-xs"
                            value={drConfig.defaultRecoveryAmount}
                            onChange={(e) =>
                              patchDrConfig({
                                defaultRecoveryAmount: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                          />
                        </div>
                      ) : isDamageRecovery && drConfig.calculationMethod === 'Percentage' ? (
                        <div className="space-y-1">
                          <Label className="text-xs">
                            Percentage of Basic (%) <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step="0.5"
                            className="h-9 font-mono text-xs"
                            value={drConfig.percentageOfBasic}
                            onChange={(e) =>
                              patchDrConfig({
                                percentageOfBasic: Math.max(
                                  0,
                                  Math.min(100, Number(e.target.value) || 0),
                                ),
                              })
                            }
                          />
                        </div>
                      ) : !isDamageRecovery && genericTemplate === 'Percentage' ? (
                        <div className="space-y-1">
                          <Label className="text-xs">
                            Percentage (%) <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            className="h-9 font-mono text-xs"
                            value={genericPct}
                            onChange={(e) => {
                              setGenericPct(e.target.value);
                              applyGenericGuidedTemplate('Percentage', { pct: e.target.value });
                            }}
                          />
                        </div>
                      ) : !isDamageRecovery && genericTemplate === 'Fixed' ? (
                        <div className="space-y-1">
                          <Label className="text-xs">
                            Fixed Amount ({currencyCode}) <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            className="h-9 font-mono text-xs"
                            value={genericFixed}
                            onChange={(e) => {
                              setGenericFixed(e.target.value);
                              applyGenericGuidedTemplate('Fixed', { fixed: e.target.value });
                            }}
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <Label className="text-xs">
                            Maximum Per Period ({currencyCode}){' '}
                            <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            disabled={!applyMaxLimit}
                            className="h-9 font-mono text-xs"
                            value={
                              isDamageRecovery ? drConfig.maxDeductionPerPeriod : genericCapMax
                            }
                            onChange={(e) => {
                              if (isDamageRecovery) {
                                patchDrConfig({
                                  maxDeductionPerPeriod: Math.max(0, Number(e.target.value) || 0),
                                });
                              } else {
                                setGenericCapMax(e.target.value);
                                applyGenericGuidedTemplate('CapFloor', { capMax: e.target.value });
                              }
                            }}
                          />
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span>Precision: {precision} decimals</span>
                        <span>Rounding: {rounding}</span>
                      </div>
                    </div>
                  </div>
                  )}
                </div>
              ) : (
                /* Advanced AST Editor reusing existing AstNodeEditor + backend variable catalog */
                <div className="space-y-3">
                  <AstNodeEditor
                    label="Formula AST Expression"
                    node={ast}
                    onChange={(next) => {
                      setAst(next);
                      setIsDirty(true);
                    }}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Decimal Precision</Label>
                      <Input
                        type="number"
                        min={0}
                        max={4}
                        className="h-8 font-mono text-xs"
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
                        <SelectTrigger className="h-8 text-xs">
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
                </div>
              )}

              {/* Formula Preview Card (with Copy + Plain-English Description) */}
              {!(formulaEditMode === 'guided' && (isFixedEarning || isVariableEarning)) && (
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
                  {formulaEditMode === 'guided' && isUaeLeaveEncashment
                    ? buildUaeLeaveEncashmentReadableFormula(leState, currencyCode)
                    : formulaEditMode === 'guided' && isUaeOvertime
                      ? buildUaeOvertimeReadableFormula(otState, otRuleTab)
                      : formulaEditMode === 'guided' && isUaeGuidedDeduction
                        ? buildUaeGuidedDeductionReadableFormula(uaeDedState, currencyCode)
                        : formulaEditMode === 'guided' && isIndiaPf
                    ? buildIndiaPfReadableFormula(pfState, currencyCode)
                    : formulaEditMode === 'guided' && isIndiaPt
                      ? buildIndiaPtReadableFormula(ptState)
                      : formulaEditMode === 'guided' && isIndiaEsi
                        ? buildIndiaEsiReadableFormula(esiState)
                        : formulaEditMode === 'guided' && isIndiaTds
                        ? buildIndiaTdsReadableFormula(tdsConfig)
                        : expressionPreview || '—'}
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">{plainExplanation}</p>
              </div>
              )}

              {/* 4-Button Quick-Access Bar: Variables, Functions, Operators, Validate */}
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setHelperPanel((p) => (p === 'variables' ? null : 'variables'))
                  }
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors',
                    helperPanel === 'variables'
                      ? 'border-primary/60 bg-primary/10 text-primary'
                      : 'border-border/80 bg-muted/20 text-foreground hover:bg-muted/40',
                  )}
                >
                  <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="truncate">Variables ({usedVars.length || variables.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setHelperPanel((p) => (p === 'functions' ? null : 'functions'))
                  }
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors',
                    helperPanel === 'functions'
                      ? 'border-primary/60 bg-primary/10 text-primary'
                      : 'border-border/80 bg-muted/20 text-foreground hover:bg-muted/40',
                  )}
                >
                  <span className="font-mono text-xs italic text-muted-foreground">fx</span>
                  <span>Functions</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setHelperPanel((p) => (p === 'operators' ? null : 'operators'))
                  }
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors',
                    helperPanel === 'operators'
                      ? 'border-primary/60 bg-primary/10 text-primary'
                      : 'border-border/80 bg-muted/20 text-foreground hover:bg-muted/40',
                  )}
                >
                  <Plus className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Operators</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleValidate()}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2 py-2 text-xs font-semibold text-emerald-400 transition-colors hover:bg-emerald-500/25 disabled:opacity-50"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{validateFormula.isPending ? 'Checking…' : 'Validate'}</span>
                </button>
              </div>

              {/* Inline Collapsible Helper Panel (Variables / Functions / Operators) */}
              {helperPanel === 'variables' && (
                <div className="space-y-1.5 rounded-lg border border-border/80 bg-muted/15 p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Backend Variable Catalog ({variables.length} available · click to use)
                  </p>
                  <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                    {variables.slice(0, 36).map((v) => (
                      <button
                        key={v.code}
                        type="button"
                        title={v.description ?? v.label}
                        onClick={() => {
                          if (!isDamageRecovery && formulaEditMode === 'guided') {
                            setGenericDirectVar(v.code);
                            applyGenericGuidedTemplate(
                              applyMaxLimit ? 'CapFloor' : 'DirectInput',
                              { directVar: v.code },
                            );
                          } else {
                            setFormulaEditMode('advanced');
                          }
                        }}
                        className="rounded-md border border-border/80 bg-background/70 px-2 py-1 font-mono text-[10px] text-foreground hover:border-primary/60 hover:text-primary"
                      >
                        {v.code}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {helperPanel === 'functions' && (
                <div className="space-y-1.5 rounded-lg border border-border/80 bg-muted/15 p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Supported Engine Functions (click to switch to Advanced AST)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {functions.map((fn) => (
                      <button
                        key={fn.name}
                        type="button"
                        title={fn.description}
                        onClick={() => {
                          setAst({
                            kind: 'function',
                            name: fn.name,
                            arguments: [ast, { kind: 'literal', number: 0 }],
                          });
                          setFormulaEditMode('advanced');
                          setIsDirty(true);
                        }}
                        className="rounded-md border border-border/80 bg-background/70 px-2 py-1 font-mono text-[10px] text-primary hover:border-primary"
                      >
                        {fn.signature}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {helperPanel === 'operators' && (
                <div className="space-y-1.5 rounded-lg border border-border/80 bg-muted/15 p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Supported Arithmetic & Comparison Operators
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {OPERATOR_TOOLBAR.map((op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => {
                          setAst({
                            kind: 'binary',
                            operator: op,
                            left: ast,
                            right: { kind: 'literal', number: 1 },
                          });
                          setFormulaEditMode('advanced');
                          setIsDirty(true);
                        }}
                        className="min-w-8 rounded-md border border-border/80 bg-background/70 px-2 py-1 font-mono text-xs text-foreground hover:border-primary"
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {validationResult && (
                <div
                  className={cn(
                    'rounded-lg border px-3 py-2 text-xs',
                    validationResult.isValid
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                      : 'border-destructive/40 bg-destructive/10 text-destructive',
                  )}
                >
                  {validationResult.isValid
                    ? `Valid AST · Depth ${validationResult.depth} · Variables: ${validationResult.variables.join(', ') || 'None'}`
                    : validationResult.errors.join(' ')}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ELIGIBILITY */}
          {activeTab === 'eligibility' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold">Eligibility & Scope</h3>
                <p className="text-xs text-muted-foreground">
                  Persisted directly to the Global Payroll Component version eligibility rules.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Country Scope</Label>
                  <Input className="h-9 bg-muted/30 text-xs" value={`${countryCode} (${currencyCode})`} readOnly />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Legal Entity</Label>
                  <Select
                    value={drConfig.applicableLegalEntity || 'All Legal Entities'}
                    onValueChange={(v) => patchDrConfig({ applicableLegalEntity: v })}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All Legal Entities">All Legal Entities</SelectItem>
                      {legalEntityList.map((le) => (
                        <SelectItem key={le.id} value={le.name} className="text-xs">
                          {le.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Employee Category</Label>
                  {(() => {
                    const options =
                      countryCode.toUpperCase() === 'IN'
                        ? [
                            'All Employees',
                            'Regular / Permanent',
                            'Probation',
                            'Fixed-Term / Contract',
                            'Part-Time',
                            'Intern / Trainee',
                            'Consultant',
                          ]
                        : [
                            'All Employees',
                            'UAE Nationals',
                            'Expatriates',
                            'GCC Nationals',
                            'Full-Time Permanent',
                            'Consultant',
                          ];
                    const rawCategory = (drConfig.employeeCategory || 'All Employees').trim();
                    const normalizedCategory =
                      rawCategory === 'AllEmployees' ? 'All Employees' : rawCategory;
                    const selected = normalizedCategory
                      .split(',')
                      .map((s) => {
                        const trimmed = s.trim();
                        return trimmed === 'AllEmployees' ? 'All Employees' : trimmed;
                      })
                      .filter(Boolean);
                    const toggle = (val: string) => {
                      if (val === 'All Employees') {
                        patchDrConfig({ employeeCategory: 'All Employees' });
                        return;
                      }
                      const withoutAll = selected.filter((s) => s !== 'All Employees');
                      const next = withoutAll.includes(val)
                        ? withoutAll.filter((s) => s !== val)
                        : [...withoutAll, val];
                      patchDrConfig({
                        employeeCategory: next.length > 0 ? next.join(', ') : 'All Employees',
                      });
                    };
                    return (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-9 w-full justify-between px-3 text-xs font-normal"
                          >
                            <span className="truncate">
                              {selected.length > 0 ? selected.join(', ') : 'All Employees'}
                            </span>
                            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-64 p-2" align="start">
                          <div className="max-h-56 space-y-1 overflow-y-auto">
                            {options.map((opt) => {
                              const checked = selected.includes(opt);
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-muted"
                                  onClick={() => toggle(opt)}
                                >
                                  <span
                                    className={cn(
                                      'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                                      checked
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border',
                                    )}
                                  >
                                    {checked ? <Check className="h-3 w-3" /> : null}
                                  </span>
                                  <span>{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                        </PopoverContent>
                      </Popover>
                    );
                  })()}
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Employment Type</Label>
                  {(() => {
                    const options: Array<{ value: string; label: string }> = [
                      { value: 'All Types', label: 'All Employment Types' },
                      { value: 'Full-Time', label: 'Full-Time' },
                      { value: 'Part-Time', label: 'Part-Time' },
                      { value: 'Contract', label: 'Fixed-Term Contract' },
                      { value: 'Intern', label: 'Intern' },
                    ];
                    const selected = (employmentType || 'All Types')
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    const toggle = (val: string) => {
                      if (val === 'All Types') {
                        setEmploymentType('All Types');
                      setIsDirty(true);
                        return;
                      }
                      const withoutAll = selected.filter((s) => s !== 'All Types');
                      const next = withoutAll.includes(val)
                        ? withoutAll.filter((s) => s !== val)
                        : [...withoutAll, val];
                      setEmploymentType(next.length > 0 ? next.join(', ') : 'All Types');
                      setIsDirty(true);
                    };
                    const displayLabel =
                      selected.length === 0 || selected.includes('All Types')
                        ? 'All Employment Types'
                        : selected
                            .map((v) => options.find((o) => o.value === v)?.label ?? v)
                            .join(', ');
                    return (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-9 w-full justify-between px-3 text-xs font-normal"
                          >
                            <span className="truncate">{displayLabel}</span>
                            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-64 p-2" align="start">
                          <div className="max-h-56 space-y-1 overflow-y-auto">
                            {options.map((opt) => {
                              const checked = selected.includes(opt.value);
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-muted"
                                  onClick={() => toggle(opt.value)}
                                >
                                  <span
                                    className={cn(
                                      'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                                      checked
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border',
                                    )}
                                  >
                                    {checked ? <Check className="h-3 w-3" /> : null}
                                  </span>
                                  <span>{opt.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </PopoverContent>
                      </Popover>
                    );
                  })()}
                  </div>
                </div>

              {!isFixedEarning && !isVariableEarning && !isGenericEarning && (
              <>
                {!isIndiaTds && (
                <div className="space-y-1">
                  <Label className="text-xs">Probation Applicability</Label>
                  <Select
                    value={probationPolicy}
                    onValueChange={(v) => {
                      setProbationPolicy(v);
                      setIsDirty(true);
                    }}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All Employees">Include Probation &amp; Confirmed</SelectItem>
                      <SelectItem value="Confirmed Only">Confirmed Only (Post-Probation)</SelectItem>
                      <SelectItem value="Probation Only">Probation Period Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                )}

              {isIndiaPt && (
                <div className="space-y-3 pt-1">
                  <div className="rounded-lg border border-border/80 bg-muted/15 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        Professional Tax (PT) Statutory Eligibility
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        Mandatory Statutory Deduction
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2">
                      <div className="rounded border border-border/60 bg-background/50 p-2">
                        <span className="text-muted-foreground">Jurisdiction / State:</span>{' '}
                        <strong className="text-foreground">Tamil Nadu (Greater Chennai · PT-TN)</strong>
                      </div>
                      <div className="rounded border border-border/60 bg-background/50 p-2">
                        <span className="text-muted-foreground">Assessment Windows:</span>{' '}
                        <strong className="text-foreground">
                          {ptState.period1} &amp; {ptState.period2}
                        </strong>
                      </div>
                      <div className="rounded border border-border/60 bg-background/50 p-2">
                        <span className="text-muted-foreground">Half-Yearly Exempt Threshold:</span>{' '}
                        <strong className="font-mono text-foreground">
                          ≤ ₹{getPtExemptThreshold(ptState.slabs).toLocaleString('en-IN')} (₹0 PT)
                        </strong>
                      </div>
                      <div className="rounded border border-border/60 bg-background/50 p-2">
                        <span className="text-muted-foreground">Deduction Policy:</span>{' '}
                        <strong className="text-foreground">Auto-applied (No manual approval)</strong>
                      </div>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Applies to all salaried employees working in the configured state whose
                      cumulative half-yearly PT wage exceeds the exempt slab threshold. Duplicate
                      deductions within the same payroll month are automatically prevented.
                    </p>
                  </div>
                </div>
              )}

              {isIndiaEsi && (
                <div className="space-y-3 pt-1">
                  <div className="rounded-lg border border-border/80 bg-muted/15 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        Employees&apos; State Insurance (ESI) Statutory Eligibility
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        Mandatory Statutory Deduction
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2">
                      <div className="rounded border border-border/60 bg-background/50 p-2">
                        <span className="text-muted-foreground">Eligibility Threshold:</span>{' '}
                        <strong className="font-mono text-foreground">
                          ≤ ₹{esiState.wageThreshold.toLocaleString('en-IN')} / month
                        </strong>
                      </div>
                      <div className="rounded border border-border/60 bg-background/50 p-2">
                        <span className="text-muted-foreground">Contribution Periods:</span>{' '}
                        <strong className="text-foreground">
                          {esiState.period1} &amp; {esiState.period2}
                        </strong>
                      </div>
                      <div className="rounded border border-border/60 bg-background/50 p-2">
                        <span className="text-muted-foreground">ESI Wage Base:</span>{' '}
                        <strong className="font-mono text-foreground">
                          {esiState.wageComponents.join(' + ')}
                        </strong>
                      </div>
                      <div className="rounded border border-border/60 bg-background/50 p-2">
                        <span className="text-muted-foreground">Continuation Rule:</span>{' '}
                        <strong className="text-foreground">
                          {esiState.continueContributionPeriod
                            ? 'Enabled (Covers mid-period wage increases)'
                            : 'Disabled (Threshold evaluated monthly)'}
                        </strong>
                      </div>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Employee ESI ({esiState.employeeRate}%) is deducted from employee net pay;
                      Employer ESI ({esiState.employerRate}%) is tracked separately as employer cost.
                      No employee category is automatically exempt by label.
                    </p>
                    <div className="overflow-x-auto rounded border border-border/70">
                      <table className="w-full text-[11px]">
                        <thead className="bg-muted/40 text-muted-foreground">
                          <tr>
                            <th className="px-2 py-1 text-left font-medium">Category</th>
                            <th className="px-2 py-1 text-left font-medium">ESI Eligibility Rule</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {INDIA_ESI_EMPLOYEE_CATEGORIES.map((cat) => (
                            <tr key={cat.code}>
                              <td className="px-2 py-1 font-medium text-foreground">{cat.label}</td>
                              <td className="px-2 py-1 text-muted-foreground">{cat.ruleSummary}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {isUaeLeaveEncashment && (
                <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <div>
                    <h4 className="text-xs font-semibold text-foreground">
                      UAE Termination Leave Encashment Eligibility &amp; Data Source
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Applies strictly to employee termination / final settlement. Unused leave days are sourced from the approved leave balance integration — never manually fabricated.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                    <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Encashment Scenario</span>
                      <p className="mt-0.5 font-medium text-foreground">Termination Leave Encashment</p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Approved Leave Source</span>
                      <p className="mt-0.5 font-mono text-[11px] text-foreground">Input.EligibleUnusedLeaveDays</p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Payroll Classification</span>
                      <p className="mt-0.5 font-medium text-emerald-400">Additional Earning (Never Deduction)</p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Maximum Encashable Days</span>
                      <p className="mt-0.5 font-medium text-foreground">
                        {leState.maxDaysEnabled ? `${leState.maxDays} days cap` : 'Disabled (Full eligible balance)'}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                    Duplicate encashment guard active: payroll reruns for the same employee and period will not double-pay leave encashment. Released payroll runs remain immutable.
                  </div>
                </div>
              )}

              {isUaeOvertime && (
                <div className="space-y-3 rounded-xl border border-border/70 bg-muted/15 p-3">
                  <div>
                    <h4 className="text-xs font-semibold text-foreground">
                      UAE Overtime Eligibility, Shift Worker Rules &amp; Attendance Integration
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Evaluated server-side by the Global Payroll engine using approved attendance &amp; overtime records.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                    <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Normal Overtime</span>
                      <p className="mt-0.5 font-medium text-foreground">
                        {otState.normalOtEnabled ? `Enabled (+${otState.normalPremiumPct}% / ${otState.normalMultiplier}×)` : 'Disabled'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Night Overtime ({otState.nightWindowStart}–{otState.nightWindowEnd})</span>
                      <p className="mt-0.5 font-medium text-foreground">
                        {otState.excludeShiftWorkers ? 'Non-Shift Workers Only (UAE Art. 19)' : 'Policy Override (Shift Workers Included)'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Weekly Rest Day</span>
                      <p className="mt-0.5 font-medium text-foreground">
                        {otState.restDayCompensationMethod === 'Paid' ? `Paid Alternative (+${otState.restDayPremiumPct}%)` : 'Substitute Rest Day'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Attendance &amp; Approval Source</span>
                      <p className="mt-0.5 font-mono text-[11px] text-foreground">Approved Time Masters / OT Snapshot</p>
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                    Duplicate compensation prevention &amp; approval enforcement are active: unapproved overtime and duplicate approved records evaluate to AED 0.00.
                  </div>
                </div>
              )}

              {!isIndiaPf && !isIndiaPt && !isIndiaEsi && !isIndiaTds && !isUaeLeaveEncashment && !isUaeOvertime && (
              <>
              <div className="space-y-1">
                <Label className="text-xs">Applicable Employee Groups / Condition Summary</Label>
                <Input
                  className="h-9 text-xs"
                  value={dedConfig.employeeEligibility}
                  onChange={(e) => patchDedConfig({ employeeEligibility: e.target.value })}
                  placeholder="e.g. All eligible employees with approved transaction"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Maximum Total Deduction ({currencyCode})</Label>
                  <Input
                    type="number"
                    min={0}
                    className="h-9 font-mono text-xs"
                    value={dedConfig.maxDeductionAmount ?? ''}
                    placeholder="No overall cap"
                    onChange={(e) =>
                      patchDedConfig({
                        maxDeductionAmount: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Maximum Monthly Recovery ({currencyCode})</Label>
                  <Input
                    type="number"
                    min={0}
                    className="h-9 font-mono text-xs"
                    value={dedConfig.maxMonthlyRecovery ?? drConfig.maxDeductionPerPeriod ?? ''}
                    placeholder="e.g. 5000"
                    onChange={(e) =>
                      patchDedConfig({
                        maxMonthlyRecovery: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/20 px-3 py-2">
                  <div>
                    <p className="text-xs font-medium">Mandatory Deduction</p>
                    <p className="text-[11px] text-muted-foreground">
                      Auto-apply to all eligible employees
                    </p>
                  </div>
                  <Switch
                    checked={dedConfig.mandatory}
                    onCheckedChange={(checked) => patchDedConfig({ mandatory: checked })}
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/20 px-3 py-2">
                  <div>
                    <p className="text-xs font-medium">Requires Approval</p>
                    <p className="text-[11px] text-muted-foreground">
                      Block unapproved transactions
                    </p>
                  </div>
                  <Switch
                    checked={dedConfig.approvalRequired}
                    onCheckedChange={(checked) => patchDedConfig({ approvalRequired: checked })}
                  />
                </div>
              </div>
              </>
              )}

              {!isIndiaTds && (
              <div className="rounded-lg border border-border/70 bg-muted/15 px-3 py-2 text-[11px] text-muted-foreground">
                <FileCheck2 className="mr-1.5 inline h-3.5 w-3.5 text-primary" />
                {!isFixedEarning && !isVariableEarning && !isGenericEarning
                  ? 'Employer liabilities are strictly excluded from employee deduction calculations. '
                  : ''}
                Effective window: <strong className="text-foreground">{effectiveFrom || 'Immediate'}</strong>
                {effectiveTo ? ` to ${effectiveTo}` : ' (Open-ended)'}.
              </div>
              )}
              </>
              )}
            </div>
          )}

          {/* TAB 4: TEST & PREVIEW */}
          {activeTab === 'test' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Test & Preview (Backend Evaluator)</h3>
                  <p className="text-xs text-muted-foreground">
                    Sample test values — executed live via <code className="font-mono">POST /formulas/test-run</code>.
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  Test Values Only
                </Badge>
              </div>

              {usesDamageRecoveryVars ? (
                <UaeDamageRecoveryTestBreakdownPanel
                  employeeName={drTestEmployee}
                  onEmployeeNameChange={setDrTestEmployee}
                  wageBaseLabel={
                    drConfig.wageBase === 'Salary.Gross'
                      ? 'Gross Salary'
                      : drConfig.wageBase === 'Salary.SelectedComponents'
                        ? 'Selected Components Total'
                        : 'Basic Salary'
                  }
                  wageAmount={testInputs[drConfig.wageBase] ?? testInputs['Salary.Basic'] ?? '6000'}
                  onWageAmountChange={(v) =>
                          setTestInputs((prev) => ({
                            ...prev,
                      [drConfig.wageBase]: v,
                      ...(drConfig.wageBase === 'Salary.Basic' ? { 'Salary.Basic': v } : {}),
                    }))
                  }
                  approvedAmount={testInputs['Input.ApprovedDamageRecovery'] ?? '2500'}
                  onApprovedAmountChange={(v) =>
                          setTestInputs((prev) => ({
                            ...prev,
                      'Input.ApprovedDamageRecovery': v,
                      'Input.DamageOutstandingBalance': v,
                    }))
                  }
                  approvedFlag={testApprovedFlag}
                  onApprovedFlagChange={setTestApprovedFlag}
                  duplicateFlag={testDuplicateFlag}
                  onDuplicateFlagChange={setTestDuplicateFlag}
                  breakdown={testResult?.breakdown?.damageRecoveryBreakdown ?? null}
                  currencyCode={currencyCode}
                />
              ) : isVariableEarning ? (
                <div className="space-y-3 rounded-lg border border-border/80 bg-muted/15 p-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {isSalesIncentive ? (
                      <>
                        <div className="space-y-1">
                          <Label className="text-[11px]">
                            Approved Sales Amount ({currencyCode})
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            className="h-8 font-mono text-xs"
                            value={testInputs['Input.ApprovedSalesAmount'] ?? '100000'}
                            onChange={(e) =>
                              setTestInputs((prev) => ({
                                ...prev,
                                'Input.ApprovedSalesAmount': e.target.value,
                              }))
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">Commission Rate (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step="0.25"
                            className="h-8 font-mono text-xs"
                            value={
                              testInputs['Config.CommissionRate'] ??
                              String(varState.commissionRate || 5)
                            }
                            onChange={(e) =>
                              setTestInputs((prev) => ({
                                ...prev,
                                'Config.CommissionRate': e.target.value,
                              }))
                            }
                          />
                        </div>
                      </>
                    ) : (
                      <div className="space-y-1 sm:col-span-2">
                        <Label className="text-[11px]">
                          Approved Variable Pay Amount ({currencyCode})
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          className="h-8 font-mono text-xs"
                          value={testInputs['Input.ApprovedVariablePay'] ?? '8000'}
                          onChange={(e) =>
                            setTestInputs((prev) => ({
                              ...prev,
                              'Input.ApprovedVariablePay': e.target.value,
                            }))
                          }
                        />
                      </div>
                    )}
                    {usedVars
                      .filter(
                        (v) =>
                          v !== 'Input.ApprovedSalesAmount' &&
                          v !== 'Config.CommissionRate' &&
                          v !== 'Input.ApprovedVariablePay',
                      )
                      .map((v) => (
                        <div key={v} className="space-y-1">
                          <Label className="font-mono text-[11px]">{v}</Label>
                          <Input
                            type="number"
                            className="h-8 font-mono text-xs"
                            value={testInputs[v] ?? '0'}
                            onChange={(e) =>
                              setTestInputs((prev) => ({ ...prev, [v]: e.target.value }))
                            }
                          />
                        </div>
                      ))}
                  </div>
                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs">
                      <Switch checked={testApprovedFlag} onCheckedChange={setTestApprovedFlag} />
                      <span>Approved Transaction</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs">
                      <Switch checked={testDuplicateFlag} onCheckedChange={setTestDuplicateFlag} />
                      <span>Simulate Duplicate Period Flag</span>
                    </label>
                  </div>
                </div>
              ) : isIndiaPf ? (
                <div className="space-y-3 rounded-lg border border-border/80 bg-muted/15 p-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Gross Salary ({currencyCode})</Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-8 font-mono text-xs"
                        value={testInputs['Salary.Gross'] ?? '80000'}
                        onChange={(e) =>
                          setTestInputs((prev) => ({ ...prev, 'Salary.Gross': e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">
                        Basic Salary / Selected PF Wage Base ({currencyCode})
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-8 font-mono text-xs"
                        value={testInputs['Salary.Basic'] ?? '40000'}
                        onChange={(e) =>
                          setTestInputs((prev) => ({ ...prev, 'Salary.Basic': e.target.value }))
                        }
                      />
                    </div>
                  </div>
                </div>
              ) : isIndiaPt ? (
                <div className="space-y-3 rounded-lg border border-border/80 bg-muted/15 p-3">
                  {ptState.wageBasis === 'EmployeeGross' ? (
                    <div className="space-y-1">
                      <Label className="text-[11px]">
                        Employee Gross Salary ({currencyCode}) — Dynamic per Employee
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-8 font-mono text-xs"
                        value={testInputs['Salary.Gross'] ?? '80000'}
                        onChange={(e) =>
                          setTestInputs((prev) => ({ ...prev, 'Salary.Gross': e.target.value }))
                        }
                      />
                </div>
              ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Basic Salary ({currencyCode})</Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-8 font-mono text-xs"
                        value={testInputs['Component.BASIC'] ?? '40000'}
                        onChange={(e) =>
                          setTestInputs((prev) => ({ ...prev, 'Component.BASIC': e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">HRA ({currencyCode})</Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-8 font-mono text-xs"
                        value={testInputs['Component.HRA'] ?? '20000'}
                        onChange={(e) =>
                          setTestInputs((prev) => ({ ...prev, 'Component.HRA': e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Special ({currencyCode})</Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-8 font-mono text-xs"
                        value={testInputs['Component.SPECIAL'] ?? '20000'}
                        onChange={(e) =>
                          setTestInputs((prev) => ({ ...prev, 'Component.SPECIAL': e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  )}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Payroll Deduction Month (1–6 in Half-Year)</Label>
                      <Select
                        value={String(ptTestMonth)}
                        onValueChange={(v) => setPtTestMonth(Number(v) || 1)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5, 6].map((m) => (
                            <SelectItem key={m} value={String(m)} className="text-xs">
                              Month {m} {m === 6 ? '(Final Reconciliation)' : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Already Paid in Half-Year ({currencyCode})</Label>
                      <Input
                        type="number"
                        min={0}
                        className="h-8 font-mono text-xs"
                        value={ptAlreadyPaid}
                        onChange={(e) => setPtAlreadyPaid(e.target.value)}
                      />
                    </div>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <Switch checked={testDuplicateFlag} onCheckedChange={setTestDuplicateFlag} />
                    <span>Simulate Duplicate Deduction in Same Month</span>
                  </label>
                </div>
              ) : isUaeLeaveEncashment ? (
                <UaeLeaveEncashmentTestInputsForm
                  value={leTestState}
                  onChange={setLeTestState}
                  config={leState}
                  currencyCode={currencyCode}
                />
              ) : isUaeOvertime ? (
                <UaeOvertimeTestInputsForm
                  value={otTestState}
                  onChange={setOtTestState}
                  config={otState}
                  currencyCode={currencyCode}
                />
              ) : isUaeGuidedDeduction ? (
                <UaeDeductionTestInputsForm
                  value={uaeDedTestState}
                  onChange={setUaeDedTestState}
                  config={uaeDedState}
                  currencyCode={currencyCode}
                />
              ) : isIndiaEsi ? (
                <IndiaEsiTestInputsForm
                  value={esiTestState}
                  onChange={setEsiTestState}
                  esiState={esiState}
                />
              ) : isIndiaTds ? (
                <IndiaTdsTestInputsForm
                  value={tdsTestState}
                  onChange={setTdsTestState}
                  financialYear={tdsConfig.financialYear}
                />
              ) : (usedVars.length > 0 ? usedVars : Object.keys(testInputs)).length > 0 ? (
                <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-border/80 bg-muted/15 p-3 sm:grid-cols-2">
                  {(usedVars.length > 0 ? usedVars : Object.keys(testInputs)).map((v) => (
                    <div key={v} className="space-y-1">
                      <Label className="font-mono text-[11px]">{v}</Label>
                      <Input
                        type="number"
                        className="h-8 font-mono text-xs"
                        value={testInputs[v] ?? '0'}
                        onChange={(e) =>
                          setTestInputs((prev) => ({ ...prev, [v]: e.target.value }))
                        }
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2 rounded-lg border border-border/80 bg-muted/15 p-3">
                  <div className="space-y-1">
                    <Label className="text-[11px]">
                      Fixed Amount ({currencyCode}) — No Variable Inputs Required
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      className="h-8 font-mono text-xs"
                      value={ast.kind === 'literal' ? String(ast.number ?? 0) : genericFixed}
                      onChange={(e) => {
                        setGenericFixed(e.target.value);
                        if (ast.kind === 'literal') {
                          applyGenericGuidedTemplate('Fixed', { fixed: e.target.value });
                        }
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    This formula evaluates to a constant amount ({expressionPreview || '0'}). Click{' '}
                    <strong>Calculate</strong> to verify via the backend evaluator.
                  </p>
                </div>
              )}

              <Button
                type="button"
                className="w-full bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
                disabled={busy}
                onClick={() => void handleTestRun()}
              >
                <Calculator className="mr-2 h-4 w-4" />
                {testRunFormula.isPending ? 'Evaluating on Server…' : 'Calculate'}
              </Button>

              {isIndiaEsi && !testResult && (
                <IndiaEsiCalculationVisibilityPanel
                  esiState={esiState}
                  testState={esiTestState}
                  serverBreakdown={null}
                />
              )}

              {isIndiaTds && !testResult && (
                <IndiaTdsCalculationVisibilityPanel
                  tdsConfig={tdsConfig}
                  testState={tdsTestState}
                  serverBreakdown={null}
                />
              )}

              {testResult && (
                <div className="space-y-3">
                  {/* Result Card */}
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
                          {isFixedEarning
                            ? `${activeName} · Fixed Earning · Increases Gross Pay (${displayVersion})`
                            : isVariableEarning
                              ? `${activeName} · Variable Earning · Increases Gross Pay (${displayVersion})`
                              : isUaeLeaveEncashment
                                ? `${activeName} · Termination Leave Encashment · Additional Earning (${displayVersion})`
                                : isUaeOvertime
                                  ? `${activeName} · UAE Configurable Overtime · Additional Earning (${displayVersion})`
                                  : isIndiaPf
                                  ? `${activeName} · Statutory Deduction · Reduces Net Pay`
                                  : isGenericEarning
                                  ? `${activeName} · Earning · Increases Gross Pay (${displayVersion})`
                              : `${activeName} Deduction · Reduces Net Pay (${displayVersion})`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xl font-bold text-emerald-400">
                          {formatMoney(testResult.result, currencyCode)}
                        </p>
                        {drBreakdown && (
                          <p className="text-[11px] text-muted-foreground">
                            Remaining: {formatMoney(drBreakdown.remainingBalance, currencyCode)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Mandatory UAE Termination Leave Encashment Visibility */}
                  {isUaeLeaveEncashment && testResult.breakdown?.leaveEncashmentBreakdown && (
                    <UaeLeaveEncashmentVisibilityPanel
                      breakdown={testResult.breakdown.leaveEncashmentBreakdown}
                      employeeLabel={leTestState.employeeLabel}
                      currencyCode={currencyCode}
                    />
                  )}

                  {/* Mandatory UAE Configurable Overtime Visibility */}
                  {isUaeOvertime && testResult.breakdown?.uaeOvertimeBreakdown && (
                    <UaeOvertimeVisibilityPanel
                      breakdown={testResult.breakdown.uaeOvertimeBreakdown}
                      employeeLabel={otTestState.employeeLabel}
                      currencyCode={currencyCode}
                    />
                  )}

                  {/* Mandatory UAE Configurable Employee Deduction Visibility */}
                  {isUaeGuidedDeduction && testResult.breakdown?.uaeDeductionBreakdown && (
                    <UaeDeductionVisibilityPanel
                      breakdown={testResult.breakdown.uaeDeductionBreakdown}
                      employeeLabel={uaeDedTestState.employeeLabel}
                      recordReference={uaeDedTestState.recordReference}
                      currencyCode={currencyCode}
                    />
                  )}

                  {/* Mandatory India ESI Visibility (A–F) */}
                  {isIndiaEsi && (
                    <IndiaEsiCalculationVisibilityPanel
                      esiState={esiState}
                      testState={esiTestState}
                      serverBreakdown={testResult.breakdown?.esiBreakdown ?? null}
                    />
                  )}

                  {/* Mandatory 7-Section India TDS Visibility & Old vs New Regime Comparison */}
                  {isIndiaTds && (
                    <IndiaTdsCalculationVisibilityPanel
                      tdsConfig={tdsConfig}
                      testState={tdsTestState}
                      serverBreakdown={testResult.breakdown?.tdsBreakdown ?? null}
                    />
                  )}

                  {/* Mandatory 7-Step India PF Calculation Visibility Table */}
                  {isIndiaPf && (() => {
                    const pfSteps = computeIndiaPfBreakdown(
                      pfState,
                      Number(testInputs['Salary.Gross']) || 0,
                      Number(testInputs['Salary.Basic']) || 0,
                    );
                    const rows = [
                      { label: 'Gross Salary', value: formatMoney(pfSteps.grossSalary, currencyCode) },
                      {
                        label: 'Basic Salary / Selected PF Wage Base',
                        value: formatMoney(pfSteps.eligiblePfWage, currencyCode),
                      },
                      {
                        label: 'Configured PF Wage Ceiling',
                        value: pfState.applyCeiling
                          ? formatMoney(pfSteps.wageCeiling, currencyCode)
                          : 'Disabled',
                      },
                      {
                        label: 'Ceiling Applied',
                        value: pfSteps.ceilingApplied ? 'Yes' : 'No',
                      },
                      {
                        label: 'Final PF Contribution Base',
                        value: formatMoney(pfSteps.finalContributionBase, currencyCode),
                      },
                      {
                        label: 'Employee PF Rate',
                        value: `${pfSteps.employeeRate}%`,
                      },
                      {
                        label: 'Employee PF Deduction',
                        value: formatMoney(testResult.result, currencyCode),
                        highlight: true,
                      },
                    ];
                    return (
                      <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/15">
                        <table className="w-full border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-border/70 bg-muted/30 text-[11px] text-muted-foreground">
                              <th className="px-3 py-2 text-left font-medium">Calculation Step</th>
                              <th className="px-3 py-2 text-right font-medium">Value</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/60">
                            {rows.map((r) => (
                              <tr key={r.label} className={r.highlight ? 'bg-emerald-500/10' : undefined}>
                                <td className="px-3 py-2 text-muted-foreground">{r.label}</td>
                                <td
                                  className={cn(
                                    'px-3 py-2 text-right font-mono',
                                    r.highlight
                                      ? 'font-bold text-emerald-400'
                                      : 'font-medium text-foreground',
                                  )}
                                >
                                  {r.value}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}

                  {/* Mandatory 13-Step India PT Slab Calculation Visibility Table */}
                  {isIndiaPt && (() => {
                    const ptSteps = computeIndiaPtBreakdown(ptState, {
                      gross:
                        ptState.wageBasis === 'EmployeeGross'
                          ? Number(testInputs['Salary.Gross']) || 0
                          : undefined,
                      basic: Number(testInputs['Component.BASIC']) || 0,
                      hra: Number(testInputs['Component.HRA']) || 0,
                      special: Number(testInputs['Component.SPECIAL']) || 0,
                      monthIndex: ptTestMonth,
                      alreadyPaid: Number(ptAlreadyPaid) || 0,
                      isDuplicateMonth: testDuplicateFlag,
                    });
                    const deductedDisplay = ptSteps.duplicateBlocked
                      ? 0
                      : Math.min(testResult.result, Math.max(0, ptSteps.halfYearLiability - ptSteps.alreadyPaidBefore));
                    const rows = [
                      { label: 'Basic Salary', value: formatMoney(ptSteps.basic, currencyCode) },
                      { label: 'HRA', value: formatMoney(ptSteps.hra, currencyCode) },
                      { label: 'Special', value: formatMoney(ptSteps.special, currencyCode) },
                      { label: 'Total PT Wage', value: formatMoney(ptSteps.totalPtWage, currencyCode) },
                      { label: 'Matched PT Slab (Min–Max)', value: ptSteps.matchedSlabLabel },
                      {
                        label: 'Half-year PT Liability',
                        value: formatMoney(ptSteps.halfYearLiability, currencyCode),
                      },
                      {
                        label: 'Monthly Accrual (Liability ÷ 6)',
                        value: formatMoney(ptSteps.monthlyAccrual, currencyCode),
                      },
                      { label: 'Deduction Strategy', value: ptSteps.deductionStrategyLabel },
                      { label: 'Payroll Deduction Month', value: `Month ${ptSteps.payrollMonthIndex} of 6` },
                      { label: 'Installment Calculation', value: ptSteps.installmentSummary },
                      {
                        label: 'Amount Deducted',
                        value: ptSteps.duplicateBlocked
                          ? `${formatMoney(0, currencyCode)} (Duplicate blocked)`
                          : formatMoney(deductedDisplay, currencyCode),
                        highlight: true,
                      },
                      {
                        label: 'Half-year PT Paid / Remaining Balance',
                        value: `${formatMoney(ptSteps.paidAfter, currencyCode)} / ${formatMoney(ptSteps.remainingBalance, currencyCode)}`,
                      },
                      { label: 'Status', value: ptSteps.status },
                    ];
                    return (
                      <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/15">
                        <table className="w-full border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-border/70 bg-muted/30 text-[11px] text-muted-foreground">
                              <th className="px-3 py-2 text-left font-medium">PT Calculation Step</th>
                              <th className="px-3 py-2 text-right font-medium">Value</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/60">
                            {rows.map((r) => (
                              <tr key={r.label} className={r.highlight ? 'bg-emerald-500/10' : undefined}>
                                <td className="px-3 py-2 text-muted-foreground">{r.label}</td>
                                <td
                                  className={cn(
                                    'px-3 py-2 text-right font-mono',
                                    r.highlight
                                      ? 'font-bold text-emerald-400'
                                      : 'font-medium text-foreground',
                                  )}
                                >
                                  {r.value}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}

                  {/* Expandable Calculation Breakdown */}
                  <div className="rounded-xl border border-border/80 bg-muted/15">
                    <button
                      type="button"
                      onClick={() => setBreakdownOpen((v) => !v)}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold"
                    >
                      <span>Calculation Breakdown & Trace</span>
                      {breakdownOpen ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>

                    {breakdownOpen && (
                      <div className="space-y-2.5 border-t border-border/70 px-3.5 py-3 text-xs">
                        <div className="flex items-start gap-2.5">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                            1
                          </span>
                          <div>
                            <p className="font-semibold">Input</p>
                            <p className="text-muted-foreground">
                              {drBreakdown
                                ? `Approved Recovery: ${formatMoney(drBreakdown.approvedRecoveryAmount, currencyCode)} · Outstanding: ${formatMoney(drBreakdown.outstandingBalance, currencyCode)}`
                                : Object.entries(testInputs)
                                    .map(([k, v]) => `${k} = ${v}`)
                                    .join(' · ') || 'No inputs'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                            2
                          </span>
                          <div>
                            <p className="font-semibold">Formula Evaluation</p>
                            <p className="font-mono text-[11px] text-muted-foreground">
                              {testResult.expressionPreview || expressionPreview}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              Steps: {testResult.steps} · AST Depth: {testResult.depth}
                              {drBreakdown?.configuredPeriodLimit
                                ? ` · Period Cap: ${formatMoney(drBreakdown.configuredPeriodLimit, currencyCode)}`
                                : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                            3
                          </span>
                          <div>
                            <p className="font-semibold">Result</p>
                            <p className="text-muted-foreground">
                              {isFixedEarning || isVariableEarning || isGenericEarning
                                ? 'Calculated Earning: '
                                : 'Applied Deduction: '}
                              <strong className="text-foreground">
                                {formatMoney(testResult.result, currencyCode)}
                              </strong>
                              {drBreakdown ? (
                                <>
                                  {' · '}Remaining Balance:{' '}
                                  <strong className="text-foreground">
                                    {formatMoney(drBreakdown.remainingBalance, currencyCode)}
                                  </strong>
                                  {' · '}Status: {drBreakdown.validationStatus}
                                </>
                              ) : varBreakdown ? (
                                <>
                                  {' · '}Status:{' '}
                                  <strong className="text-foreground">
                                    {varBreakdown.validationStatus}
                                  </strong>
                                </>
                              ) : null}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Fixed Drawer Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-muted/20 px-4 py-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={onClose}
            disabled={busy}
          >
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
              onClick={() => void handleTestRun()}
            >
              <Play className="mr-1.5 h-3.5 w-3.5" />
              Test Run
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
              disabled={
                busy ||
                Boolean(duplicateCheck.duplicateFormulaCode) ||
                Boolean(duplicateCheck.duplicatePublishedMapping)
              }
              onClick={() =>
                void handleSaveDraft(overviewStatus === 'Inactive' ? 'Inactive' : 'Active')
              }
            >
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Save
            </Button>
          </div>
        </div>
        </SheetContent>
      </Sheet>

      {/* Publish Confirmation Modal */}
      <AlertDialog open={publishConfirmOpen} onOpenChange={setPublishConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish {activeName}?</AlertDialogTitle>
            <AlertDialogDescription>
              Publishing <strong className="font-mono">{activeFormulaCode}</strong> marks this
              formula version as immutable and makes it eligible for {countryCode} payroll runs.
              Future edits will create a new Draft version without altering historic published
              versions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleConfirmPublish()}>
              Confirm Publish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
