import { useQuery } from '@tanstack/react-query';
import { Check, Info, Plus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  payrollSetupApi,
  payrollSetupKeys,
  type PayrollComponentRow,
  type SaveStatutorySetup,
} from '@/services/hrms/payrollSetup';
import { notify } from '@/services/notification/toast.service';

import { EmployeeCategoryPicker } from './EmployeeCategoryPicker';
import {
  categoryOptions,
  isAllEmployeeCategories,
  percentToFraction,
} from '../utils/payrollConfiguration';

const RULE_TYPES = ['PF', 'ESI', 'PT', 'TDS', 'LWF'] as const;
const ORG_SCOPE = [
  { value: 'All', label: 'Entire Company' },
  { value: 'Departments', label: 'Selected Departments' },
  { value: 'Structures', label: 'Selected Salary Structures' },
  { value: 'Groups', label: 'Selected Employee Groups' },
  { value: 'Employees', label: 'Selected Employees' },
] as const;

const PROJECTION_METHODS = [
  { value: 'YtdPlusProjectedRemaining', label: 'YTD Actual + Projected Remaining Income' },
] as const;

const RECOVERY_METHODS = [
  { value: 'DistributeOverRemaining', label: 'Distribute over Remaining Salary Payments' },
] as const;

const TAX_REGIMES = [
  { value: 'New', label: 'New Regime (u/s 115BAC)' },
  { value: 'Old', label: 'Old Regime' },
] as const;

/** Stored FY format must match pay.TaxSlab / engine: YYYY-YY (no "FY " prefix). */
const FINANCIAL_YEARS = [
  { value: '2026-27', label: 'FY 2026-27 (Apr 2026 - Mar 2027)' },
  { value: '2025-26', label: 'FY 2025-26 (Apr 2025 - Mar 2026)' },
  { value: '2024-25', label: 'FY 2024-25 (Apr 2024 - Mar 2025)' },
] as const;

export type StatutoryForm = SaveStatutorySetup & {
  id?: string;
  percent: string;
  employerPercent: string;
  createdDate?: string;
  modifiedDate?: string | null;
};

type BandRow = { from: string; to: string; amount: string };

function slabsToBands(
  rows: Array<{ slabFrom: number; slabTo?: number | null; taxRate: number }>,
): BandRow[] {
  if (rows.length === 0) return [{ from: '', to: '', amount: '' }];
  return rows.map((row) => ({
    from: String(row.slabFrom),
    to: row.slabTo == null ? '' : String(row.slabTo),
    amount: String(row.taxRate),
  }));
}

export type RuleConditions = {
  useAnnualSlabs?: boolean;
  considerDeclarations?: boolean;
  includePreviousEmployer?: boolean;
  applyRebate87A?: boolean;
  healthEducationCess?: boolean;
  healthEducationCessPercent?: number | null;
  considerSurcharge?: boolean;
  applyConfiguredStatesOnly?: boolean;
  excludeExempt?: boolean;
  useNotificationAmount?: boolean;
  continueContributionPeriod?: boolean;
  calculationMode?: 'Monthly' | 'Yearly';
  monthlyCalculationType?: 'Percentage' | 'Fixed';
  projectionMethod?: string;
  recoveryMethod?: string;
  standardDeduction?: number | null;
  minAnnualTaxableIncome?: number | null;
  maxAnnualTaxableIncome?: number | null;
  noMaxAnnualTaxable?: boolean;
  minMonthlyTds?: number | null;
  maxMonthlyTds?: number | null;
  previousEmployerIncome?: number | null;
  autoRecalculate?: boolean;
  declaration80C?: boolean;
  declaration80D?: boolean;
  declaration80Ccd1B?: boolean;
  declaration24B?: boolean;
  declarationOther?: boolean;
  /** PT half-yearly company policy */
  calculationMethod?: 'HalfYearlyCumulative' | 'FixedOrBands';
  assessmentPeriod1?: string;
  assessmentPeriod2?: string;
  monthlyAdvanceAmount?: number | null;
  advanceDeductionMonths?: string;
  finalAdjustmentMonths?: string;
  salaryBasis?: 'CumulativeEarnedGross' | 'MonthlyWage';
  adjustmentMethod?: 'FinalReconciliation' | 'None';
  enableNewJoinerProration?: boolean;
  enableSalaryChangeRecalculation?: boolean;
  allowOverpaymentAdjustment?: boolean;
};

function parseBands(csv?: string | null): BandRow[] {
  if (!csv?.trim()) return [{ from: '', to: '', amount: '' }];
  return csv.split('|').map((part) => {
    const [from = '', to = '', amount = ''] = part.split(':');
    return { from, to, amount };
  });
}

function joinBands(rows: BandRow[]): string | null {
  const parts = rows
    .filter((row) => row.from.trim() !== '' && row.amount.trim() !== '')
    .map((row) => `${row.from.trim()}:${row.to.trim()}:${row.amount.trim()}`);
  return parts.length === 0 ? null : parts.join('|');
}

function parseConditions(json?: string | null): RuleConditions {
  if (!json?.trim()) return {};
  try {
    return JSON.parse(json) as RuleConditions;
  } catch {
    return {};
  }
}

function serializeConditions(conditions: RuleConditions): string | null {
  const entries = Object.entries(conditions).filter(([, value]) => value !== undefined);
  if (entries.length === 0) return null;
  return JSON.stringify(Object.fromEntries(entries));
}

function defaultWageBase(ruleType: string): string {
  switch (ruleType.toUpperCase()) {
    case 'PF':
      return 'PfEligible';
    case 'ESI':
      return 'EsiEligible';
    case 'PT':
      return 'PtEligible';
    case 'LWF':
      return 'LwfEligible';
    case 'TDS':
      return 'Taxable';
    default:
      return 'Master';
  }
}

function wageBaseOptions(ruleType: string): Array<{ value: string; label: string; hint: string }> {
  switch (ruleType.toUpperCase()) {
    case 'PF':
      return [
        { value: 'PfEligible', label: 'PF eligible earnings (Recommended)', hint: 'Uses components marked PF Eligible in Salary Components.' },
        { value: 'Basic', label: 'Basic only', hint: 'Uses Basic Salary only.' },
        { value: 'Selected', label: 'Selected salary components', hint: 'Manually include specific earnings.' },
      ];
    case 'ESI':
      return [
        { value: 'EsiEligible', label: 'ESI eligible earnings (Recommended)', hint: 'Uses components marked ESI Eligible.' },
        { value: 'Gross', label: 'Master / Gross salary', hint: 'Uses total gross earnings.' },
        { value: 'Selected', label: 'Selected salary components', hint: 'Manually include specific earnings.' },
      ];
    case 'PT':
      return [
        { value: 'PtEligible', label: 'PT eligible salary (Recommended)', hint: 'Uses components marked PT Eligible.' },
        { value: 'Master', label: 'Master / Gross salary', hint: 'Uses total gross earnings where legally appropriate.' },
        { value: 'Selected', label: 'Selected salary components', hint: 'Manually include specific earnings.' },
      ];
    case 'TDS':
      return [
        { value: 'Taxable', label: 'Annual taxable income (Recommended)', hint: 'Uses projected annual income after exemptions, deductions and declarations.' },
        { value: 'Selected', label: 'Selected salary components', hint: 'Manually include taxable earnings.' },
        { value: 'Gross', label: 'Master / Gross salary', hint: 'Uses gross salary as an initial calculation input.' },
      ];
    case 'LWF':
      return [
        { value: 'LwfEligible', label: 'LWF salary (Recommended)', hint: 'Use earnings configured as LWF Eligible in Salary Components.' },
        { value: 'Master', label: 'Master / Gross salary', hint: 'Use total gross earnings for LWF.' },
        { value: 'Selected', label: 'Selected salary components', hint: 'Manually include specific earnings for LWF.' },
      ];
    default:
      return [{ value: 'Master', label: 'Master salary', hint: 'Uses master salary.' }];
  }
}

function eligibilityColumnLabel(ruleType: string, wageBaseType?: string | null): string {
  const mode = (wageBaseType || defaultWageBase(ruleType)).toLowerCase();
  if (mode === 'taxable') return 'Taxable';
  if (mode === 'pfeligible') return 'PF Eligible';
  if (mode === 'esieligible') return 'ESI Eligible';
  if (mode === 'pteligible') return 'PT Eligible';
  if (mode === 'lwfeligible') return 'LWF Eligible';
  return 'Eligible';
}

function Field({
  label,
  required,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`min-w-0 space-y-1.5 ${className ?? ''}`}>
      <Label className="text-sm font-medium leading-none">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-semibold">{children}</p>;
}

function ConditionRow({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <Checkbox checked={checked} disabled={disabled} onCheckedChange={(value) => onChange(value === true)} className="mt-0.5" />
      <span>{label}</span>
    </label>
  );
}

function typeTone(type: string): 'info' | 'success' | 'warning' | 'neutral' {
  switch (type.toUpperCase()) {
    case 'PF':
      return 'info';
    case 'ESI':
      return 'success';
    case 'PT':
      return 'warning';
    case 'TDS':
      return 'warning';
    case 'LWF':
      return 'neutral';
    default:
      return 'neutral';
  }
}

function defaultConditionsFor(ruleType: string): RuleConditions {
  if (ruleType === 'TDS') {
    return {
      useAnnualSlabs: true,
      considerDeclarations: true,
      includePreviousEmployer: true,
      applyRebate87A: true,
      healthEducationCess: true,
      considerSurcharge: false,
      calculationMode: 'Yearly',
      monthlyCalculationType: 'Percentage',
      projectionMethod: 'YtdPlusProjectedRemaining',
      recoveryMethod: 'DistributeOverRemaining',
      standardDeduction: null,
      noMaxAnnualTaxable: true,
      autoRecalculate: true,
      declaration80C: true,
      declaration80D: true,
      declaration80Ccd1B: true,
      declaration24B: true,
      declarationOther: false,
    };
  }
  if (ruleType === 'LWF') {
    return {
      applyConfiguredStatesOnly: true,
      excludeExempt: false,
      useNotificationAmount: true,
    };
  }
  if (ruleType === 'ESI') {
    return { continueContributionPeriod: true, excludeExempt: true };
  }
  if (ruleType === 'PF') {
    return { excludeExempt: false };
  }
  if (ruleType === 'PT') {
    return {
      applyConfiguredStatesOnly: true,
      excludeExempt: false,
      calculationMethod: 'HalfYearlyCumulative',
      assessmentPeriod1: '4-9',
      assessmentPeriod2: '10-3',
      monthlyAdvanceAmount: 208,
      advanceDeductionMonths: '4,5,6,7,8,10,11,12,1,2',
      finalAdjustmentMonths: '9,3',
      salaryBasis: 'CumulativeEarnedGross',
      adjustmentMethod: 'FinalReconciliation',
      enableNewJoinerProration: true,
      enableSalaryChangeRecalculation: true,
      allowOverpaymentAdjustment: true,
    };
  }
  return {};
}

export function blankStatutoryForm(): StatutoryForm {
  return {
    ruleCode: '',
    name: '',
    ruleType: 'PF',
    employeeRate: null,
    employerRate: null,
    minSalary: null,
    maxSalary: null,
    fixedAmount: null,
    state: '',
    notes: null,
    deductionMonths: null,
    bandsCsv: null,
    sourceReference: null,
    configStatus: 'Approved',
    effectiveFrom: new Date().toISOString().slice(0, 10),
    effectiveTo: null,
    isActive: true,
    applicability: 'All',
    targetIds: [],
    categoryKeys: [],
    structureIds: [],
    wageBaseType: 'PfEligible',
    wageComponentCodes: [],
    contributionType: 'Percent',
    employerFixedAmount: null,
    taxRegime: null,
    financialYear: null,
    conditionsJson: serializeConditions(defaultConditionsFor('PF')),
    percent: '',
    employerPercent: '',
  };
}

export function toStatutoryForm(row: import('@/services/hrms/payrollSetup').StatutorySetupRow): StatutoryForm {
  const percent = row.employeeRate == null ? '' : String(Math.round(row.employeeRate * 1000000) / 10000);
  const employerPercent = row.employerRate == null ? '' : String(Math.round(row.employerRate * 1000000) / 10000);
  const conditions = parseConditions(row.conditionsJson);
  const defaults = defaultConditionsFor(row.ruleType);
  return {
    id: row.id,
    ruleCode: row.ruleCode,
    name: row.name,
    ruleType: row.ruleType,
    employeeRate: row.employeeRate ?? null,
    employerRate: row.employerRate ?? null,
    minSalary: row.minSalary ?? null,
    maxSalary: row.maxSalary ?? null,
    fixedAmount: row.fixedAmount ?? null,
    state: row.state ?? null,
    notes: row.notes ?? null,
    deductionMonths: row.deductionMonths ?? null,
    bandsCsv: row.bandsCsv ?? null,
    sourceReference: row.sourceReference ?? null,
    configStatus: row.configStatus || 'Approved',
    effectiveFrom: row.effectiveFrom?.slice(0, 10) ?? '',
    effectiveTo: row.effectiveTo?.slice(0, 10) ?? null,
    isActive: row.isActive,
    applicability: row.applicability || 'All',
    targetIds: row.targetIds ?? [],
    categoryKeys: row.categoryKeys ?? [],
    structureIds: row.structureIds ?? [],
    wageBaseType: row.wageBaseType || defaultWageBase(row.ruleType),
    wageComponentCodes: row.wageComponentCodes ?? [],
    contributionType: row.contributionType ?? (row.ruleType === 'LWF' ? 'Fixed' : null),
    employerFixedAmount: row.employerFixedAmount ?? null,
    taxRegime: row.taxRegime ?? (row.ruleType === 'TDS' ? 'New' : null),
    financialYear: row.financialYear ?? null,
    conditionsJson: serializeConditions({ ...defaults, ...conditions }),
    percent,
    employerPercent,
    createdDate: row.createdDate,
    modifiedDate: row.modifiedDate,
  };
}

export function StatutoryRuleDrawer({
  form,
  pending,
  readOnly = false,
  onChange,
  onClose,
  onSave,
}: {
  form: StatutoryForm | null;
  pending: boolean;
  readOnly?: boolean;
  onChange: (form: StatutoryForm) => void;
  onClose: () => void;
  onSave: (body: SaveStatutorySetup & { id?: string }) => void;
}) {
  const [tab, setTab] = useState('details');
  const [targetSearch, setTargetSearch] = useState('');
  const [bands, setBands] = useState<BandRow[]>(() => parseBands(form?.bandsCsv));
  const conditions = parseConditions(form?.conditionsJson);

  useEffect(() => {
    if (!form) return;
    const tdsTabs = new Set(['details', 'applicability', 'calculation', 'slabs', 'declarations', 'audit']);
    const otherTabs = new Set(['details', 'applicability', 'wage', 'bands', 'audit']);
    const allowed = form.ruleType === 'TDS' ? tdsTabs : otherTabs;
    if (!allowed.has(tab)) setTab('details');
  }, [form?.ruleType, tab, form]);

  const lookups = useQuery({
    queryKey: payrollSetupKeys.lookups,
    queryFn: payrollSetupApi.lookups,
    enabled: form != null,
  });
  const components = useQuery({
    queryKey: payrollSetupKeys.components,
    queryFn: payrollSetupApi.components,
    enabled: form != null,
  });
  const groups = useQuery({
    queryKey: payrollSetupKeys.groups,
    queryFn: payrollSetupApi.employeeGroups,
    enabled: form != null && form.applicability === 'Groups',
  });
  const taxSlabs = useQuery({
    queryKey: payrollSetupKeys.taxSlabs,
    queryFn: payrollSetupApi.taxSlabs,
    enabled: form != null,
  });

  const dbTdsBands = useMemo(() => {
    const fy = (form?.financialYear || '2026-27').replace(/^FY\s+/i, '');
    const regime = form?.taxRegime || 'New';
    const rows = (taxSlabs.data ?? [])
      .filter(
        (row) =>
          row.isActive &&
          row.financialYear === fy &&
          row.regimeType.toLowerCase() === regime.toLowerCase(),
      )
      .sort((a, b) => a.slabFrom - b.slabFrom);
    return slabsToBands(rows);
  }, [taxSlabs.data, form?.financialYear, form?.taxRegime]);

  useEffect(() => {
    if (!form) return;
    const parsed = parseBands(form.bandsCsv);
    if (form.ruleType === 'TDS' && (!form.bandsCsv?.trim() || parsed.every((row) => !row.from && !row.amount))) {
      setBands(dbTdsBands);
    } else {
      setBands(parsed);
    }
    setTab('details');
  }, [form?.id, form?.ruleCode, form?.bandsCsv, form?.ruleType, dbTdsBands]);

  const employeeCategories = categoryOptions(lookups.data?.employeeCategories);
  const percentBased = form?.ruleType === 'PF' || form?.ruleType === 'ESI';
  const earningComponents = useMemo(
    () => (components.data ?? []).filter((row) => row.componentType === 'Earning' || row.componentType === 'Reimbursement'),
    [components.data],
  );

  const orgOptions =
    form?.applicability === 'Employees'
      ? (lookups.data?.employees ?? [])
      : form?.applicability === 'Departments'
        ? (lookups.data?.departments ?? [])
        : form?.applicability === 'Structures'
          ? (lookups.data?.structures ?? [])
          : form?.applicability === 'Groups'
            ? (groups.data ?? []).map((group) => ({ id: group.id, name: group.name, extra: `${group.employeeIds.length} employees` }))
            : [];

  const visibleOrg = orgOptions.filter((option) => {
    const term = targetSearch.trim().toLowerCase();
    if (!term) return true;
    return option.name.toLowerCase().includes(term) || ((option as { extra?: string }).extra ?? '').toLowerCase().includes(term);
  });

  function patchConditions(patch: Partial<RuleConditions>) {
    if (!form) return;
    onChange({ ...form, conditionsJson: serializeConditions({ ...conditions, ...patch }) });
  }

  function eligibilityFlag(row: PayrollComponentRow): boolean {
    if (!form) return false;
    switch ((form.wageBaseType || defaultWageBase(form.ruleType)).toLowerCase()) {
      case 'pfeligible':
        return row.isPfEligible;
      case 'esieligible':
        return row.isEsiEligible;
      case 'pteligible':
        return Boolean(row.isPtEligible);
      case 'lwfeligible':
        return Boolean(row.isLwfEligible);
      case 'taxable':
        return row.isTaxable;
      case 'selected':
        return (form.wageComponentCodes ?? []).some((code) => code.toLowerCase() === row.code.toLowerCase());
      case 'basic':
        return row.code.toUpperCase() === 'BASIC';
      default:
        return row.includeInGross;
    }
  }

  function changeRuleType(value: string) {
    if (!form) return;
    const next: StatutoryForm = {
      ...form,
      ruleType: value,
      wageBaseType: defaultWageBase(value),
      conditionsJson: serializeConditions(defaultConditionsFor(value)),
      percent: value === 'ESI' ? '0.75' : value === 'PF' ? '12' : value === 'TDS' ? '' : form.percent,
      employerPercent: value === 'ESI' ? '3.25' : value === 'PF' ? '12' : value === 'TDS' ? '' : form.employerPercent,
      employeeRate: value === 'TDS' ? null : form.employeeRate,
      employerRate: value === 'TDS' ? null : form.employerRate,
      maxSalary: value === 'ESI' ? 21000 : value === 'PF' ? 15000 : value === 'LWF' || value === 'TDS' ? null : form.maxSalary,
      contributionType:
        value === 'LWF'
          ? 'Fixed'
          : value === 'PF' || value === 'ESI'
            ? 'Percent'
            : value === 'TDS'
              ? 'Slab'
              : form.contributionType,
      fixedAmount:
        value === 'PT' ? form.fixedAmount ?? 208
          : value === 'LWF' ? form.fixedAmount ?? 20
            : value === 'TDS' ? null
              : form.fixedAmount,
      employerFixedAmount: value === 'LWF' ? form.employerFixedAmount ?? 20 : value === 'TDS' ? null : form.employerFixedAmount,
      taxRegime: value === 'TDS' ? form.taxRegime || 'New' : form.taxRegime,
      financialYear: value === 'TDS' ? form.financialYear || '2026-27' : form.financialYear,
      notes:
        value === 'TDS'
          ? form.notes || 'TDS on annual taxable income as per Income-tax Act.'
          : value === 'LWF'
            ? form.notes || 'LWF fixed contribution ₹20 (employee) and ₹20 (employer) as per applicable rule.'
            : form.notes,
      state: value === 'PT' ? form.state || 'TN' : form.state,
    };
    onChange(next);
    if (value === 'TDS') setBands(dbTdsBands);
    if (value === 'PT') {
      setBands(parseBands('0:21000:0|21001:30000:180|30001:45000:425|45001:60000:930|60001:75000:1025|75001::1250'));
    }
  }

  function save() {
    if (!form || readOnly) return;
    if (form.applicability !== 'All' && form.targetIds.length === 0) {
      notify.warning('Select at least one organizational target');
      return;
    }
    if ((form.wageBaseType || '').toLowerCase() === 'selected' && (form.wageComponentCodes ?? []).length === 0) {
      notify.warning('Select at least one wage-base component');
      return;
    }
    const percent = form.percent.trim() === '' ? null : percentToFraction(Number(form.percent));
    const employer = form.employerPercent.trim() === '' ? null : percentToFraction(Number(form.employerPercent));
    const { percent: _p, employerPercent: _e, ...dto } = form;
    const usesBands = form.ruleType === 'PT' || form.ruleType === 'LWF' || form.ruleType === 'TDS';
    const tdsMode = (conditions.calculationMode || 'Yearly').toLowerCase();
    const tdsYearly = form.ruleType === 'TDS' && tdsMode !== 'monthly';
    const tdsMonthlyFixed = form.ruleType === 'TDS' && !tdsYearly && (conditions.monthlyCalculationType || 'Percentage') === 'Fixed';
    const lwfMode = (form.contributionType || 'Fixed').toLowerCase();
    const lwfNonPercent = form.ruleType === 'LWF' && lwfMode !== 'percent';
    if (form.ruleType === 'TDS' && tdsYearly && joinBands(bands) == null) {
      notify.warning('Add at least one annual tax slab for yearly TDS');
      return;
    }
    onSave({
      ...dto,
      employeeRate: tdsYearly || lwfNonPercent ? null : percentBased || (form.ruleType === 'TDS' && !tdsMonthlyFixed) ? percent : form.employeeRate,
      employerRate: tdsYearly || lwfNonPercent || form.ruleType === 'TDS' ? null : percentBased ? employer : form.employerRate,
      fixedAmount: percentBased || tdsYearly ? null : form.fixedAmount,
      employerFixedAmount: tdsYearly || form.ruleType === 'TDS' ? null : form.employerFixedAmount,
      maxSalary: tdsYearly ? null : form.maxSalary,
      bandsCsv: usesBands ? joinBands(bands) : form.bandsCsv,
      categoryKeys: isAllEmployeeCategories(form.categoryKeys, employeeCategories.length) ? [] : form.categoryKeys,
      structureIds: form.structureIds ?? [],
      wageBaseType: form.wageBaseType || defaultWageBase(form.ruleType),
      wageComponentCodes: form.wageComponentCodes ?? [],
      targetIds: form.applicability === 'All' ? [] : form.targetIds,
      contributionType:
        form.ruleType === 'LWF'
          ? form.contributionType || 'Fixed'
          : form.ruleType === 'TDS'
            ? tdsYearly
              ? 'Slab'
              : tdsMonthlyFixed
                ? 'Fixed'
                : 'Percent'
            : form.contributionType,
      conditionsJson: serializeConditions({
        ...conditions,
        useAnnualSlabs: tdsYearly,
        calculationMode: tdsYearly ? 'Yearly' : 'Monthly',
        healthEducationCessPercent: conditions.healthEducationCess ? conditions.healthEducationCessPercent ?? null : null,
      }),
    });
  }

  if (!form) return null;

  const eligibilityLabel = eligibilityColumnLabel(form.ruleType, form.wageBaseType);

  const drawerTabs =
    form.ruleType === 'TDS'
      ? [
          { value: 'details', label: 'Rule Details' },
          { value: 'applicability', label: 'Applicability' },
          { value: 'calculation', label: 'Calculation' },
          { value: 'slabs', label: 'Tax Slabs' },
          { value: 'declarations', label: 'Declarations' },
          { value: 'audit', label: 'Audit' },
        ]
      : [
          { value: 'details', label: 'Rule Details' },
          { value: 'applicability', label: 'Applicability' },
          { value: 'wage', label: 'Wage Base' },
          { value: 'bands', label: 'Bands & Conditions' },
          { value: 'audit', label: 'Audit' },
        ];

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <SheetHeader className="shrink-0 space-y-0 border-b px-6 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                {form.ruleType}
              </div>
              <div className="min-w-0">
                <SheetTitle className="truncate">
                  {form.ruleType === 'TDS'
                    ? `TDS Rule – ${form.name || 'Income Tax (TDS)'}`
                    : form.id
                      ? 'Edit Statutory Rule'
                      : 'New Statutory Rule'}
                </SheetTitle>
                <p className="truncate text-sm text-muted-foreground">
                  {form.ruleCode || 'CODE'} · {form.name || 'Untitled rule'}
                </p>
              </div>
            </div>
            <StatusBadge
              label={form.isActive ? 'Active' : form.configStatus || 'Draft'}
              tone={form.isActive || form.configStatus === 'Approved' || form.configStatus === 'Active' ? 'success' : 'neutral'}
            />
          </div>
        </SheetHeader>

        <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col gap-0">
          <div className="shrink-0 border-b bg-card px-4 pt-2">
            <TabsList className="mb-0 flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto rounded-none border-0 bg-transparent p-0 pb-2">
              {drawerTabs.map((item) => (
                <TabsTrigger
                  key={item.value}
                  value={item.value}
                  className="h-8 shrink-0 flex-none px-2.5 text-xs sm:px-3 sm:text-sm"
                >
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
            <TabsContent value="details" className="mt-0 space-y-5">
              <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                <Field label="Code" required>
                  <Input disabled={readOnly || Boolean(form.id)} value={form.ruleCode} onChange={(e) => onChange({ ...form, ruleCode: e.target.value })} />
                </Field>
                <Field label="Name" required>
                  <Input disabled={readOnly} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} />
                </Field>
                <Field label="Rule Type" required>
                  <Select disabled={readOnly} value={form.ruleType} onValueChange={changeRuleType}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {RULE_TYPES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Config Status">
                  <Select disabled={readOnly} value={form.configStatus || 'Approved'} onValueChange={(value) => onChange({ ...form, configStatus: value })}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['Draft', 'PendingApproval', 'Approved', 'Active', 'Withdrawn'].map((status) => (
                        <SelectItem key={status} value={status}>{status}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Effective From" required>
                  <Input disabled={readOnly} type="date" value={form.effectiveFrom?.slice(0, 10) ?? ''} onChange={(e) => onChange({ ...form, effectiveFrom: e.target.value || null })} />
                </Field>
                <Field label="Effective To">
                  <Input disabled={readOnly} type="date" value={form.effectiveTo?.slice(0, 10) ?? ''} onChange={(e) => onChange({ ...form, effectiveTo: e.target.value || null })} />
                </Field>
              </div>

              {percentBased && (
                <div className="space-y-3">
                  <SectionTitle>Contribution & Limits</SectionTitle>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Employee Rate (%)" required>
                      <Input disabled={readOnly} value={form.percent} onChange={(e) => onChange({ ...form, percent: e.target.value })} />
                    </Field>
                    <Field label="Employer Rate (%)" required>
                      <Input disabled={readOnly} value={form.employerPercent} onChange={(e) => onChange({ ...form, employerPercent: e.target.value })} />
                    </Field>
                    <Field label="Wage Ceiling / Limit (₹)">
                      <Input disabled={readOnly} type="number" value={form.maxSalary ?? ''} onChange={(e) => onChange({ ...form, maxSalary: e.target.value === '' ? null : Number(e.target.value) })} />
                    </Field>
                    <Field label="Minimum Salary (₹)">
                      <Input disabled={readOnly} type="number" value={form.minSalary ?? ''} onChange={(e) => onChange({ ...form, minSalary: e.target.value === '' ? null : Number(e.target.value) })} />
                    </Field>
                    <Field label="State / Jurisdiction">
                      <Input disabled={readOnly} value={form.state ?? ''} onChange={(e) => onChange({ ...form, state: e.target.value || null })} placeholder="e.g. IN" />
                    </Field>
                    <Field label="Deduction Months">
                      <Input disabled={readOnly} value={form.deductionMonths ?? ''} onChange={(e) => onChange({ ...form, deductionMonths: e.target.value || null })} placeholder="Blank = all months" />
                    </Field>
                  </div>
                </div>
              )}

              {form.ruleType === 'LWF' && (
                <div className="space-y-4">
                  <div className="space-y-3">
                    <SectionTitle>Contribution & Limits</SectionTitle>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Contribution Type" required>
                        <Select disabled={readOnly} value={form.contributionType || 'Fixed'} onValueChange={(value) => onChange({ ...form, contributionType: value })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Fixed">Fixed Amount</SelectItem>
                            <SelectItem value="Slab">Slab-based</SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Employee Amount (₹)" required>
                        <Input disabled={readOnly} type="number" value={form.fixedAmount ?? ''} onChange={(e) => onChange({ ...form, fixedAmount: e.target.value === '' ? null : Number(e.target.value) })} />
                      </Field>
                      <Field label="Employer Amount (₹)" required>
                        <Input disabled={readOnly} type="number" value={form.employerFixedAmount ?? ''} onChange={(e) => onChange({ ...form, employerFixedAmount: e.target.value === '' ? null : Number(e.target.value) })} />
                      </Field>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <SectionTitle>Jurisdiction & Frequency</SectionTitle>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="State / Jurisdiction" required>
                        <Select disabled={readOnly} value={form.state || 'IN'} onValueChange={(value) => onChange({ ...form, state: value })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="IN">India</SelectItem>
                            <SelectItem value="TN">Tamil Nadu</SelectItem>
                            <SelectItem value="KA">Karnataka</SelectItem>
                            <SelectItem value="MH">Maharashtra</SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Deduction Months">
                        <Input disabled={readOnly} value={form.deductionMonths ?? ''} onChange={(e) => onChange({ ...form, deductionMonths: e.target.value || null })} placeholder="All (Monthly) — leave blank" />
                      </Field>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <SectionTitle>Eligibility & Conditions</SectionTitle>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Minimum Salary (₹)">
                        <Input disabled={readOnly} type="number" value={form.minSalary ?? ''} onChange={(e) => onChange({ ...form, minSalary: e.target.value === '' ? null : Number(e.target.value) })} placeholder="e.g. 0 or 10,000" />
                      </Field>
                      <Field label="Wage Ceiling / Limit (₹)">
                        <Input disabled={readOnly} type="number" value={form.maxSalary ?? ''} onChange={(e) => onChange({ ...form, maxSalary: e.target.value === '' ? null : Number(e.target.value) })} placeholder="e.g. 50,000 or leave blank" />
                      </Field>
                    </div>
                    <div className="space-y-2">
                      <ConditionRow label="Apply only for employees working in the configured state(s)" checked={Boolean(conditions.applyConfiguredStatesOnly)} disabled={readOnly} onChange={(value) => patchConditions({ applyConfiguredStatesOnly: value })} />
                      <ConditionRow label="Exclude employees marked as LWF exempt" checked={Boolean(conditions.excludeExempt)} disabled={readOnly} onChange={(value) => patchConditions({ excludeExempt: value })} />
                    </div>
                  </div>
                </div>
              )}

              {form.ruleType === 'TDS' && (
                <div className="space-y-5 border-t pt-5">
                  <Field label="TDS Calculation Mode" required>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Monthly', 'Yearly'] as const).map((mode) => {
                        const selected = (conditions.calculationMode || 'Yearly') === mode;
                        return (
                          <label
                            key={mode}
                            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${selected ? 'border-primary bg-primary/5 font-medium' : 'hover:bg-muted/40'}`}
                          >
                            <input
                              type="radio"
                              name="tds-mode-details"
                              className="accent-primary"
                              disabled={readOnly}
                              checked={selected}
                              onChange={() =>
                                patchConditions({
                                  calculationMode: mode,
                                  useAnnualSlabs: mode === 'Yearly',
                                })
                              }
                            />
                            {mode}
                          </label>
                        );
                      })}
                    </div>
                  </Field>

                  {(conditions.calculationMode || 'Yearly') === 'Yearly' ? (
                    <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                      <Field label="Tax Regime" required>
                        <Select disabled={readOnly} value={form.taxRegime || 'New'} onValueChange={(value) => onChange({ ...form, taxRegime: value })}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {TAX_REGIMES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Financial Year" required>
                        <Select disabled={readOnly} value={(form.financialYear || '2026-27').replace(/^FY\s+/i, '')} onValueChange={(value) => onChange({ ...form, financialYear: value })}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {FINANCIAL_YEARS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Annual Projection Method" className="sm:col-span-2">
                        <Select
                          disabled={readOnly}
                          value={conditions.projectionMethod || 'YtdPlusProjectedRemaining'}
                          onValueChange={(value) => patchConditions({ projectionMethod: value })}
                        >
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {PROJECTION_METHODS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
                      Monthly mode is a configurable withholding method. Annual Form-16 reconciliation still applies.
                    </div>
                  )}

                  <div className="space-y-2">
                    <SectionTitle>Configuration</SectionTitle>
                    <div className="divide-y rounded-xl border">
                      {[
                        { key: 'considerDeclarations' as const, label: 'Consider Declarations (80C, 80D etc.)' },
                        { key: 'includePreviousEmployer' as const, label: 'Consider Previous Employer Income' },
                        { key: 'healthEducationCess' as const, label: 'Health & Education Cess' },
                        { key: 'considerSurcharge' as const, label: 'Apply Surcharge (if applicable)' },
                        { key: 'applyRebate87A' as const, label: 'Apply 87A Rebate' },
                      ].map((row) => (
                        <div key={row.key} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                          <span>{row.label}</span>
                          <Switch
                            disabled={readOnly}
                            checked={Boolean(conditions[row.key])}
                            onCheckedChange={(value) => patchConditions({ [row.key]: value })}
                          />
                        </div>
                      ))}
                    </div>
                    {(conditions.applyRebate87A || conditions.considerSurcharge) && (
                      <p className="text-xs text-amber-700 dark:text-amber-300">
                        Rebate 87A / surcharge flags are saved, but full Finance-Act limits are marked unsupported in calculation until configured.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {form.ruleType === 'PT' && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="State / Jurisdiction" required>
                      <Input disabled={readOnly} value={form.state ?? ''} onChange={(e) => onChange({ ...form, state: e.target.value || null })} placeholder="e.g. TN" />
                    </Field>
                    <Field label="Calculation Method">
                      <Select
                        disabled={readOnly}
                        value={(conditions.calculationMethod as string) || 'HalfYearlyCumulative'}
                        onValueChange={(value) => patchConditions({ calculationMethod: value as RuleConditions['calculationMethod'] })}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="HalfYearlyCumulative">Half-Yearly Cumulative</SelectItem>
                          <SelectItem value="FixedOrBands">Fixed / Ordinary Bands</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Assessment Period 1">
                      <Input
                        disabled={readOnly}
                        value={conditions.assessmentPeriod1 ?? '4-9'}
                        onChange={(e) => patchConditions({ assessmentPeriod1: e.target.value || '4-9' })}
                        placeholder="4-9 (Apr–Sep)"
                      />
                    </Field>
                    <Field label="Assessment Period 2">
                      <Input
                        disabled={readOnly}
                        value={conditions.assessmentPeriod2 ?? '10-3'}
                        onChange={(e) => patchConditions({ assessmentPeriod2: e.target.value || '10-3' })}
                        placeholder="10-3 (Oct–Mar)"
                      />
                    </Field>
                    <Field label="Monthly Advance Amount">
                      <Input
                        disabled={readOnly}
                        type="number"
                        value={conditions.monthlyAdvanceAmount ?? ''}
                        onChange={(e) => patchConditions({ monthlyAdvanceAmount: e.target.value === '' ? null : Number(e.target.value) })}
                        placeholder="208"
                      />
                    </Field>
                    <Field label="Advance Deduction Months">
                      <Input
                        disabled={readOnly}
                        value={conditions.advanceDeductionMonths ?? ''}
                        onChange={(e) => patchConditions({ advanceDeductionMonths: e.target.value })}
                        placeholder="4,5,6,7,8,10,11,12,1,2"
                      />
                    </Field>
                    <Field label="Final Adjustment Months">
                      <Input
                        disabled={readOnly}
                        value={conditions.finalAdjustmentMonths ?? ''}
                        onChange={(e) => patchConditions({ finalAdjustmentMonths: e.target.value })}
                        placeholder="9,3"
                      />
                    </Field>
                    <Field label="Salary Basis">
                      <Select
                        disabled={readOnly}
                        value={(conditions.salaryBasis as string) || 'CumulativeEarnedGross'}
                        onValueChange={(value) => patchConditions({ salaryBasis: value as RuleConditions['salaryBasis'] })}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CumulativeEarnedGross">Cumulative Earned Gross</SelectItem>
                          <SelectItem value="MonthlyWage">Monthly Wage</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Adjustment Method">
                      <Select
                        disabled={readOnly}
                        value={(conditions.adjustmentMethod as string) || 'FinalReconciliation'}
                        onValueChange={(value) => patchConditions({ adjustmentMethod: value as RuleConditions['adjustmentMethod'] })}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="FinalReconciliation">Final Reconciliation</SelectItem>
                          <SelectItem value="None">None</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Fixed amount (legacy / fallback)">
                      <Input disabled={readOnly} type="number" value={form.fixedAmount ?? ''} onChange={(e) => onChange({ ...form, fixedAmount: e.target.value === '' ? null : Number(e.target.value) })} />
                    </Field>
                    <Field label="Min Salary (optional)">
                      <Input disabled={readOnly} type="number" value={form.minSalary ?? ''} onChange={(e) => onChange({ ...form, minSalary: e.target.value === '' ? null : Number(e.target.value) })} />
                    </Field>
                    <Field label="Max Salary (optional)">
                      <Input disabled={readOnly} type="number" value={form.maxSalary ?? ''} onChange={(e) => onChange({ ...form, maxSalary: e.target.value === '' ? null : Number(e.target.value) })} />
                    </Field>
                    <Field label="Legacy Deduction Months (fixed/bands only)">
                      <Input disabled={readOnly} value={form.deductionMonths ?? ''} onChange={(e) => onChange({ ...form, deductionMonths: e.target.value || null })} placeholder="Blank when using half-yearly advances" />
                    </Field>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <ConditionRow
                      label="Enable New Joiner Proration"
                      checked={conditions.enableNewJoinerProration !== false}
                      disabled={readOnly}
                      onChange={(value) => patchConditions({ enableNewJoinerProration: value })}
                    />
                    <ConditionRow
                      label="Enable Salary Change Recalculation"
                      checked={conditions.enableSalaryChangeRecalculation !== false}
                      disabled={readOnly}
                      onChange={(value) => patchConditions({ enableSalaryChangeRecalculation: value })}
                    />
                    <ConditionRow
                      label="Allow Overpayment Adjustment"
                      checked={conditions.allowOverpaymentAdjustment !== false}
                      disabled={readOnly}
                      onChange={(value) => patchConditions({ allowOverpaymentAdjustment: value })}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Half-yearly PT uses configurable advance months and final reconciliation months. Cumulative earned gross for the assessment period selects the slab — not a single month&apos;s PT wage alone.
                  </p>
                </div>
              )}

              <div className="space-y-4 border-t pt-5">
                {form.ruleType !== 'TDS' && form.ruleType !== 'LWF' && (
                  <Field label="Source Reference">
                    <Input disabled={readOnly} value={form.sourceReference ?? ''} onChange={(e) => onChange({ ...form, sourceReference: e.target.value || null })} />
                  </Field>
                )}
                <div className="flex items-center justify-between rounded-lg border px-3 py-2.5">
                  <span className="text-sm font-medium">Active</span>
                  <Switch disabled={readOnly} checked={form.isActive} onCheckedChange={(value) => onChange({ ...form, isActive: value })} />
                </div>
                <Field label="Notes">
                  <Textarea disabled={readOnly} value={form.notes ?? ''} onChange={(e) => onChange({ ...form, notes: e.target.value || null })} rows={3} />
                </Field>
              </div>
            </TabsContent>

            <TabsContent value="applicability" className="mt-0 space-y-4">
              <div className="space-y-2">
                <SectionTitle>Employee Categories</SectionTitle>
                <EmployeeCategoryPicker
                  options={employeeCategories}
                  value={form.categoryKeys}
                  disabled={readOnly}
                  onChange={(categoryKeys) => onChange({ ...form, categoryKeys })}
                />
                <p className="flex gap-2 text-xs text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0" />
                  Category restricts who the rule may consider. Use Others to add a custom category; set Employment Type on the employee to match.
                </p>
              </div>
              <div className="space-y-2">
                <SectionTitle>Salary Structures</SectionTitle>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border p-3">
                  {(lookups.data?.structures ?? []).map((option) => {
                    const selected = (form.structureIds ?? []).includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled={readOnly}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                        onClick={() =>
                          onChange({
                            ...form,
                            structureIds: selected
                              ? (form.structureIds ?? []).filter((id) => id !== option.id)
                              : [...(form.structureIds ?? []), option.id],
                          })
                        }
                      >
                        <Check className={`size-4 ${selected ? 'opacity-100' : 'opacity-0'}`} />
                        <span className="truncate">{option.extra ? `${option.extra} — ${option.name}` : option.name}</span>
                      </button>
                    );
                  })}
                  {(lookups.data?.structures ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">No active salary structures found.</p>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground">Leave empty to apply across all structures. This filter is separate from organizational scope.</p>
              </div>
              <div className="space-y-2">
                <SectionTitle>Organizational Scope</SectionTitle>
                <div className="space-y-2 rounded-xl border p-3">
                  {ORG_SCOPE.map((option) => (
                    <label key={option.value} className="flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="org-scope"
                        disabled={readOnly}
                        checked={form.applicability === option.value}
                        onChange={() => onChange({ ...form, applicability: option.value, targetIds: [] })}
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </div>
              {form.applicability !== 'All' && (
                <div className="space-y-2 rounded-xl border p-3">
                  <Input value={targetSearch} onChange={(e) => setTargetSearch(e.target.value)} placeholder="Search targets..." />
                  <div className="max-h-48 space-y-1 overflow-y-auto">
                    {visibleOrg.map((option) => {
                      const selected = form.targetIds.includes(option.id);
                      return (
                        <button
                          key={option.id}
                          type="button"
                          disabled={readOnly}
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                          onClick={() =>
                            onChange({
                              ...form,
                              targetIds: selected ? form.targetIds.filter((id) => id !== option.id) : [...form.targetIds, option.id],
                            })
                          }
                        >
                          <Check className={`size-4 ${selected ? 'opacity-100' : 'opacity-0'}`} />
                          <span className="truncate">{option.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {form.ruleType === 'TDS' && (
                <div className="space-y-3">
                  <SectionTitle>Annual Taxable Income Range</SectionTitle>
                  <p className="text-xs text-muted-foreground">
                    Eligibility filter for whether this rule applies. Progressive tax slabs (Tax Slabs tab) are separate.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Minimum (₹)">
                      <Input
                        disabled={readOnly}
                        type="number"
                        value={conditions.minAnnualTaxableIncome ?? ''}
                        onChange={(e) =>
                          patchConditions({
                            minAnnualTaxableIncome: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                      />
                    </Field>
                    <Field label="Maximum (₹)">
                      <Input
                        disabled={readOnly || Boolean(conditions.noMaxAnnualTaxable)}
                        type="number"
                        value={conditions.noMaxAnnualTaxable ? '' : conditions.maxAnnualTaxableIncome ?? ''}
                        placeholder={conditions.noMaxAnnualTaxable ? 'No Limit' : ''}
                        onChange={(e) =>
                          patchConditions({
                            maxAnnualTaxableIncome: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                      />
                    </Field>
                  </div>
                  <ConditionRow
                    label="No upper limit"
                    checked={Boolean(conditions.noMaxAnnualTaxable)}
                    disabled={readOnly}
                    onChange={(value) => patchConditions({ noMaxAnnualTaxable: value, maxAnnualTaxableIncome: value ? null : conditions.maxAnnualTaxableIncome })}
                  />
                </div>
              )}
            </TabsContent>

            {form.ruleType === 'TDS' && (
              <>
                <TabsContent value="calculation" className="mt-0 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(['Monthly', 'Yearly'] as const).map((mode) => {
                      const selected = (conditions.calculationMode || 'Yearly') === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          disabled={readOnly}
                          className={`rounded-xl border px-4 py-3 text-left ${selected ? 'border-primary bg-primary/5' : ''}`}
                          onClick={() => patchConditions({ calculationMode: mode, useAnnualSlabs: mode === 'Yearly' })}
                        >
                          <p className="font-medium">{mode} Calculation</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {mode === 'Yearly'
                              ? 'YTD actual + projected remaining income, slabs, cess and remaining recovery.'
                              : 'Percentage or fixed monthly withholding with optional min/max.'}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {(conditions.calculationMode || 'Yearly') === 'Yearly' ? (
                    <div className="space-y-3">
                      <SectionTitle>Yearly Calculation Settings</SectionTitle>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Taxable Wage Base">
                          <Select disabled={readOnly} value={form.wageBaseType || 'Taxable'} onValueChange={(value) => onChange({ ...form, wageBaseType: value })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {wageBaseOptions('TDS').map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </Field>
                        <Field label="Standard Deduction (₹)">
                          <Input
                            disabled={readOnly}
                            type="number"
                            value={conditions.standardDeduction ?? ''}
                            onChange={(e) => patchConditions({ standardDeduction: e.target.value === '' ? null : Number(e.target.value) })}
                          />
                        </Field>
                        <Field label="Previous Employer Income (₹)">
                          <Input
                            disabled={readOnly}
                            type="number"
                            value={conditions.previousEmployerIncome ?? ''}
                            onChange={(e) => patchConditions({ previousEmployerIncome: e.target.value === '' ? null : Number(e.target.value) })}
                          />
                        </Field>
                        <Field label="Remaining Tax Recovery Method">
                          <Select
                            disabled={readOnly}
                            value={conditions.recoveryMethod || 'DistributeOverRemaining'}
                            onValueChange={(value) => patchConditions({ recoveryMethod: value })}
                          >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {RECOVERY_METHODS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </Field>
                      </div>
                      <ConditionRow label="Consider Approved Declarations" checked={Boolean(conditions.considerDeclarations)} disabled={readOnly} onChange={(value) => patchConditions({ considerDeclarations: value })} />
                      <ConditionRow label="Health & Education Cess" checked={Boolean(conditions.healthEducationCess)} disabled={readOnly} onChange={(value) => patchConditions({ healthEducationCess: value })} />
                      {conditions.healthEducationCess ? (
                        <Field label="Cess %">
                          <Input
                            disabled={readOnly}
                            type="number"
                            value={conditions.healthEducationCessPercent ?? ''}
                            onChange={(e) => patchConditions({ healthEducationCessPercent: e.target.value === '' ? null : Number(e.target.value) })}
                          />
                        </Field>
                      ) : null}
                      <ConditionRow label="Apply 87A Rebate" checked={Boolean(conditions.applyRebate87A)} disabled={readOnly} onChange={(value) => patchConditions({ applyRebate87A: value })} />
                      <ConditionRow label="Apply Surcharge" checked={Boolean(conditions.considerSurcharge)} disabled={readOnly} onChange={(value) => patchConditions({ considerSurcharge: value })} />
                      <ConditionRow label="Auto Recalculate on Salary / Leave / Declaration Change" checked={Boolean(conditions.autoRecalculate)} disabled={readOnly} onChange={(value) => patchConditions({ autoRecalculate: value })} />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <SectionTitle>Monthly Calculation Settings</SectionTitle>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Calculation Type" required>
                          <Select
                            disabled={readOnly}
                            value={conditions.monthlyCalculationType || 'Percentage'}
                            onValueChange={(value) => patchConditions({ monthlyCalculationType: value as 'Percentage' | 'Fixed' })}
                          >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Percentage">Percentage</SelectItem>
                              <SelectItem value="Fixed">Fixed Amount</SelectItem>
                            </SelectContent>
                          </Select>
                        </Field>
                        <Field label="Taxable Wage Base">
                          <Select disabled={readOnly} value={form.wageBaseType || 'Taxable'} onValueChange={(value) => onChange({ ...form, wageBaseType: value })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {wageBaseOptions('TDS').map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </Field>
                        {(conditions.monthlyCalculationType || 'Percentage') === 'Percentage' ? (
                          <Field label="Monthly TDS (%)" required>
                            <Input disabled={readOnly} value={form.percent} onChange={(e) => onChange({ ...form, percent: e.target.value })} />
                          </Field>
                        ) : (
                          <Field label="Fixed Monthly TDS (₹)" required>
                            <Input
                              disabled={readOnly}
                              type="number"
                              value={form.fixedAmount ?? ''}
                              onChange={(e) => onChange({ ...form, fixedAmount: e.target.value === '' ? null : Number(e.target.value) })}
                            />
                          </Field>
                        )}
                        <Field label="Minimum Deduction (₹)">
                          <Input
                            disabled={readOnly}
                            type="number"
                            value={conditions.minMonthlyTds ?? ''}
                            onChange={(e) => patchConditions({ minMonthlyTds: e.target.value === '' ? null : Number(e.target.value) })}
                          />
                        </Field>
                        <Field label="Maximum Deduction (₹)">
                          <Input
                            disabled={readOnly}
                            type="number"
                            value={conditions.maxMonthlyTds ?? ''}
                            onChange={(e) => patchConditions({ maxMonthlyTds: e.target.value === '' ? null : Number(e.target.value) })}
                          />
                        </Field>
                      </div>
                      {(form.wageBaseType || '').toLowerCase() === 'selected' && (
                        <div className="space-y-2 rounded-xl border p-3">
                          <SectionTitle>Selected Taxable Components</SectionTitle>
                          {earningComponents.map((row) => {
                            const selected = (form.wageComponentCodes ?? []).some((code) => code.toLowerCase() === row.code.toLowerCase());
                            return (
                              <ConditionRow
                                key={row.id}
                                label={`${row.code} — ${row.name}`}
                                checked={selected}
                                disabled={readOnly}
                                onChange={(checked) => {
                                  const next = checked
                                    ? [...new Set([...(form.wageComponentCodes ?? []), row.code])]
                                    : (form.wageComponentCodes ?? []).filter((code) => code.toLowerCase() !== row.code.toLowerCase());
                                  onChange({ ...form, wageComponentCodes: next });
                                }}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="slabs" className="mt-0 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <SectionTitle>Income Tax Slabs (Annual) – {form.taxRegime === 'Old' ? 'Old Regime' : 'New Regime'}</SectionTitle>
                    {!readOnly && (
                      <Button type="button" size="sm" variant="outline" onClick={() => setBands((rows) => [...rows, { from: '', to: '', amount: '' }])}>
                        <Plus className="size-3.5" /> Add Slab
                      </Button>
                    )}
                  </div>
                  <div className="overflow-hidden rounded-xl border">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/40 text-left text-muted-foreground">
                        <tr>
                          <th className="px-2 py-2 font-medium">#</th>
                          <th className="px-2 py-2 font-medium">From Annual Income (₹)</th>
                          <th className="px-2 py-2 font-medium">To Annual Income (₹)</th>
                          <th className="px-2 py-2 font-medium">Tax Rate (%)</th>
                          <th className="px-2 py-2 font-medium" />
                        </tr>
                      </thead>
                      <tbody>
                        {bands.map((band, index) => (
                          <tr key={index} className="border-t">
                            <td className="px-2 py-1.5 text-muted-foreground">{index + 1}</td>
                            <td className="px-2 py-1.5"><Input disabled={readOnly} value={band.from} onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, from: e.target.value } : row)))} /></td>
                            <td className="px-2 py-1.5"><Input disabled={readOnly} value={band.to} placeholder="Above" onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, to: e.target.value } : row)))} /></td>
                            <td className="px-2 py-1.5"><Input disabled={readOnly} value={band.amount} placeholder="%" onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, amount: e.target.value } : row)))} /></td>
                            <td className="px-2 py-1.5">
                              {!readOnly && (
                                <Button type="button" size="icon" variant="ghost" onClick={() => setBands((rows) => rows.filter((_, i) => i !== index))}>
                                  <X className="size-4" />
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                    Configure verified Finance Act rates for {form.financialYear || 'the selected financial year'} and regime. Sample values in empty rules are for UAT layout only.
                  </div>
                </TabsContent>

                <TabsContent value="declarations" className="mt-0 space-y-4">
                  <div className="flex items-center justify-between rounded-xl border px-3 py-2">
                    <span className="text-sm font-medium">Consider Employee Declarations</span>
                    <Switch
                      disabled={readOnly}
                      checked={Boolean(conditions.considerDeclarations)}
                      onCheckedChange={(value) => patchConditions({ considerDeclarations: value })}
                    />
                  </div>
                  <div className="space-y-2 rounded-xl border p-3">
                    <SectionTitle>Applicable Declarations</SectionTitle>
                    <ConditionRow label="Section 80C" checked={Boolean(conditions.declaration80C)} disabled={readOnly || !conditions.considerDeclarations} onChange={(value) => patchConditions({ declaration80C: value })} />
                    <ConditionRow label="Section 80D" checked={Boolean(conditions.declaration80D)} disabled={readOnly || !conditions.considerDeclarations} onChange={(value) => patchConditions({ declaration80D: value })} />
                    <ConditionRow label="Section 80CCD(1B)" checked={Boolean(conditions.declaration80Ccd1B)} disabled={readOnly || !conditions.considerDeclarations} onChange={(value) => patchConditions({ declaration80Ccd1B: value })} />
                    <ConditionRow label="Section 24(b)" checked={Boolean(conditions.declaration24B)} disabled={readOnly || !conditions.considerDeclarations} onChange={(value) => patchConditions({ declaration24B: value })} />
                    <ConditionRow label="Other Deductions" checked={Boolean(conditions.declarationOther)} disabled={readOnly || !conditions.considerDeclarations} onChange={(value) => patchConditions({ declarationOther: value })} />
                  </div>
                  <div className="space-y-2">
                    <ConditionRow label="Include Previous Employer Income" checked={Boolean(conditions.includePreviousEmployer)} disabled={readOnly} onChange={(value) => patchConditions({ includePreviousEmployer: value })} />
                    <ConditionRow label="Apply 87A Rebate" checked={Boolean(conditions.applyRebate87A)} disabled={readOnly} onChange={(value) => patchConditions({ applyRebate87A: value })} />
                    <ConditionRow label="Apply Surcharge" checked={Boolean(conditions.considerSurcharge)} disabled={readOnly} onChange={(value) => patchConditions({ considerSurcharge: value })} />
                  </div>
                </TabsContent>
              </>
            )}

            <TabsContent value="wage" className="mt-0 space-y-4">
              <div className="space-y-2">
                <SectionTitle>{form.ruleType === 'TDS' ? 'Taxable Income Base' : 'Salary / Wage Base'}</SectionTitle>
                {wageBaseOptions(form.ruleType).map((option) => {
                  const selected = (form.wageBaseType || defaultWageBase(form.ruleType)) === option.value;
                  return (
                    <label key={option.value} className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm ${selected ? 'border-primary bg-primary/5' : ''}`}>
                      <input
                        type="radio"
                        className="mt-1"
                        disabled={readOnly}
                        checked={selected}
                        onChange={() => onChange({ ...form, wageBaseType: option.value })}
                      />
                      <span>
                        <span className="font-medium">{option.label}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">{option.hint}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <div className="overflow-hidden rounded-xl border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">Component</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium">{eligibilityLabel}</th>
                      {(form.wageBaseType || '').toLowerCase() === 'selected' ? <th className="px-3 py-2 font-medium">Include</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {earningComponents.map((row) => {
                      const eligible = eligibilityFlag(row);
                      const selected = (form.wageComponentCodes ?? []).some((code) => code.toLowerCase() === row.code.toLowerCase());
                      return (
                        <tr key={row.id} className="border-t">
                          <td className="px-3 py-2">{row.name}</td>
                          <td className="px-3 py-2"><StatusBadge label={row.componentType} tone={typeTone(row.componentType)} /></td>
                          <td className="px-3 py-2">{eligible ? <span className="text-emerald-600">Yes</span> : <span className="text-muted-foreground">No</span>}</td>
                          {(form.wageBaseType || '').toLowerCase() === 'selected' ? (
                            <td className="px-3 py-2">
                              <Switch
                                disabled={readOnly}
                                checked={selected}
                                onCheckedChange={(checked) => {
                                  const next = checked
                                    ? [...new Set([...(form.wageComponentCodes ?? []), row.code])]
                                    : (form.wageComponentCodes ?? []).filter((code) => code.toLowerCase() !== row.code.toLowerCase());
                                  onChange({ ...form, wageComponentCodes: next });
                                }}
                              />
                            </td>
                          ) : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted-foreground">
                Eligibility flags come from Salary Components. Changing them there updates this wage-base preview.
              </p>
              {form.ruleType === 'PT' && (conditions.salaryBasis === 'CumulativeEarnedGross' || conditions.calculationMethod === 'HalfYearlyCumulative') && (
                <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                  Half-yearly slab selection uses <strong>cumulative earned gross</strong> for the assessment period. The wage-base table above still controls the monthly PT wage / eligibility flags used for tracing and legacy modes.
                </div>
              )}
              {form.ruleType === 'PT'
                && (form.wageBaseType || 'PtEligible').toLowerCase() === 'pteligible'
                && earningComponents.every((row) => !row.isPtEligible) && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  No components are marked PT Eligible. Calculation will fall back to Master salary for monthly PT wage and record <code>PTWAGE_FALLBACK</code> in the payroll trace. Mark earnings in Salary Components, or choose Master / Selected explicitly.
                </div>
              )}
            </TabsContent>

            <TabsContent value="bands" className="mt-0 space-y-4">
              {form.ruleType === 'TDS' && (
                <>
                  <div className="space-y-3">
                    <SectionTitle>Tax Regime & Calculation</SectionTitle>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Tax Regime">
                        <Select disabled={readOnly} value={form.taxRegime || 'New'} onValueChange={(value) => onChange({ ...form, taxRegime: value })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {TAX_REGIMES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Financial Year">
                        <Select disabled={readOnly} value={(form.financialYear || '2026-27').replace(/^FY\s+/i, '')} onValueChange={(value) => onChange({ ...form, financialYear: value })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {FINANCIAL_YEARS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>
                    <ConditionRow label="Use annual income-tax slabs for calculation" checked={conditions.useAnnualSlabs !== false} disabled={readOnly} onChange={(value) => patchConditions({ useAnnualSlabs: value })} />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <SectionTitle>Income Tax Slabs</SectionTitle>
                      {!readOnly && (
                        <Button type="button" size="sm" variant="outline" onClick={() => setBands((rows) => [...rows, { from: '', to: '', amount: '' }])}>
                          <Plus className="size-3.5" /> Add Slab
                        </Button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {bands.map((band, index) => (
                        <div key={index} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
                          <Input disabled={readOnly} placeholder="From" value={band.from} onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, from: e.target.value } : row)))} />
                          <Input disabled={readOnly} placeholder="To" value={band.to} onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, to: e.target.value } : row)))} />
                          <Input disabled={readOnly} placeholder="Rate %" value={band.amount} onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, amount: e.target.value } : row)))} />
                          {!readOnly && (
                            <Button type="button" size="icon" variant="ghost" onClick={() => setBands((rows) => rows.filter((_, i) => i !== index))}>
                              <X className="size-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <SectionTitle>Additional Conditions</SectionTitle>
                    <ConditionRow label="Consider employee declarations (80C, 80D, etc.)" checked={Boolean(conditions.considerDeclarations)} disabled={readOnly} onChange={(value) => patchConditions({ considerDeclarations: value })} />
                    <ConditionRow label="Include previous employer income and tax (if provided)" checked={Boolean(conditions.includePreviousEmployer)} disabled={readOnly} onChange={(value) => patchConditions({ includePreviousEmployer: value })} />
                    <ConditionRow label="Apply rebate u/s 87A (as per applicable limit)" checked={Boolean(conditions.applyRebate87A)} disabled={readOnly} onChange={(value) => patchConditions({ applyRebate87A: value })} />
                    <ConditionRow label="Add Health & Education Cess" checked={Boolean(conditions.healthEducationCess)} disabled={readOnly} onChange={(value) => patchConditions({ healthEducationCess: value })} />
                    <ConditionRow label="Consider surcharge (if applicable)" checked={Boolean(conditions.considerSurcharge)} disabled={readOnly} onChange={(value) => patchConditions({ considerSurcharge: value })} />
                  </div>
                </>
              )}

              {form.ruleType === 'LWF' && (
                <>
                  <div className="space-y-3">
                    <SectionTitle>Contribution Configuration</SectionTitle>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Contribution Type">
                        <Select disabled={readOnly} value={form.contributionType || 'Fixed'} onValueChange={(value) => onChange({ ...form, contributionType: value })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Fixed">Fixed Amount</SelectItem>
                            <SelectItem value="Slab">Slab-based</SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Deduction Months">
                        <Input disabled={readOnly} value={form.deductionMonths ?? ''} onChange={(e) => onChange({ ...form, deductionMonths: e.target.value || null })} placeholder="e.g. All (leave blank)" />
                      </Field>
                      <Field label="Employee Amount (₹)">
                        <Input disabled={readOnly} type="number" value={form.fixedAmount ?? ''} onChange={(e) => onChange({ ...form, fixedAmount: e.target.value === '' ? null : Number(e.target.value) })} />
                      </Field>
                      <Field label="Employer Amount (₹)">
                        <Input disabled={readOnly} type="number" value={form.employerFixedAmount ?? ''} onChange={(e) => onChange({ ...form, employerFixedAmount: e.target.value === '' ? null : Number(e.target.value) })} />
                      </Field>
                    </div>
                  </div>
                  {(form.contributionType || '').toLowerCase() === 'slab' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <SectionTitle>Salary Bands</SectionTitle>
                        {!readOnly && (
                          <Button type="button" size="sm" variant="outline" onClick={() => setBands((rows) => [...rows, { from: '', to: '', amount: '' }])}>
                            Add band
                          </Button>
                        )}
                      </div>
                      {bands.map((band, index) => (
                        <div key={index} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
                          <Input disabled={readOnly} placeholder="From" value={band.from} onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, from: e.target.value } : row)))} />
                          <Input disabled={readOnly} placeholder="To" value={band.to} onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, to: e.target.value } : row)))} />
                          <Input disabled={readOnly} placeholder="Amount" value={band.amount} onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, amount: e.target.value } : row)))} />
                          {!readOnly && (
                            <Button type="button" size="icon" variant="ghost" onClick={() => setBands((rows) => rows.filter((_, i) => i !== index))}>
                              <X className="size-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="space-y-3">
                    <SectionTitle>Eligibility & Conditions</SectionTitle>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Minimum Salary (₹)">
                        <Input disabled={readOnly} type="number" value={form.minSalary ?? ''} onChange={(e) => onChange({ ...form, minSalary: e.target.value === '' ? null : Number(e.target.value) })} placeholder="e.g. 0 or 10,000" />
                      </Field>
                      <Field label="Wage Ceiling / Limit (₹)">
                        <Input disabled={readOnly} type="number" value={form.maxSalary ?? ''} onChange={(e) => onChange({ ...form, maxSalary: e.target.value === '' ? null : Number(e.target.value) })} placeholder="e.g. 25,000 or leave blank" />
                      </Field>
                    </div>
                    <ConditionRow label="Apply only for employees working in the configured state(s)" checked={Boolean(conditions.applyConfiguredStatesOnly)} disabled={readOnly} onChange={(value) => patchConditions({ applyConfiguredStatesOnly: value })} />
                    <ConditionRow label="Exclude employees marked as LWF exempt" checked={Boolean(conditions.excludeExempt)} disabled={readOnly} onChange={(value) => patchConditions({ excludeExempt: value })} />
                    <ConditionRow label="Use state/notification amount (override if revised)" checked={Boolean(conditions.useNotificationAmount)} disabled={readOnly} onChange={(value) => patchConditions({ useNotificationAmount: value })} />
                  </div>
                </>
              )}

              {form.ruleType === 'PT' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <SectionTitle>Salary Bands (PT Slabs)</SectionTitle>
                    {!readOnly && (
                      <Button type="button" size="sm" variant="outline" onClick={() => setBands((rows) => [...rows, { from: '', to: '', amount: '' }])}>
                        Add band
                      </Button>
                    )}
                  </div>
                  {bands.map((band, index) => (
                    <div key={index} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
                      <Input disabled={readOnly} placeholder="From" value={band.from} onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, from: e.target.value } : row)))} />
                      <Input disabled={readOnly} placeholder="To" value={band.to} onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, to: e.target.value } : row)))} />
                      <Input disabled={readOnly} placeholder="PT Amount" value={band.amount} onChange={(e) => setBands((rows) => rows.map((row, i) => (i === index ? { ...row, amount: e.target.value } : row)))} />
                      {!readOnly && (
                        <Button type="button" size="icon" variant="ghost" onClick={() => setBands((rows) => rows.filter((_, i) => i !== index))}>
                          <X className="size-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <ConditionRow label="Apply only for employees working in the configured state(s)" checked={Boolean(conditions.applyConfiguredStatesOnly)} disabled={readOnly} onChange={(value) => patchConditions({ applyConfiguredStatesOnly: value })} />
                  <ConditionRow label="Exclude employees marked as PT exempt" checked={Boolean(conditions.excludeExempt)} disabled={readOnly} onChange={(value) => patchConditions({ excludeExempt: value })} />
                </div>
              )}

              {(form.ruleType === 'PF' || form.ruleType === 'ESI') && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Employee Rate (%)">
                    <Input disabled={readOnly} value={form.percent} onChange={(e) => onChange({ ...form, percent: e.target.value })} />
                  </Field>
                  <Field label="Employer Rate (%)">
                    <Input disabled={readOnly} value={form.employerPercent} onChange={(e) => onChange({ ...form, employerPercent: e.target.value })} />
                  </Field>
                  <Field label="Wage Ceiling / Limit (₹)">
                    <Input disabled={readOnly} type="number" value={form.maxSalary ?? ''} onChange={(e) => onChange({ ...form, maxSalary: e.target.value === '' ? null : Number(e.target.value) })} />
                  </Field>
                  <Field label="Minimum Salary (₹)">
                    <Input disabled={readOnly} type="number" value={form.minSalary ?? ''} onChange={(e) => onChange({ ...form, minSalary: e.target.value === '' ? null : Number(e.target.value) })} />
                  </Field>
                  {form.ruleType === 'ESI' && (
                    <div className="space-y-2 sm:col-span-2">
                      <ConditionRow label="Continue contribution for the remaining contribution period" checked={Boolean(conditions.continueContributionPeriod)} disabled={readOnly} onChange={(value) => patchConditions({ continueContributionPeriod: value })} />
                      <ConditionRow label="Exclude employees not covered under ESI" checked={Boolean(conditions.excludeExempt)} disabled={readOnly} onChange={(value) => patchConditions({ excludeExempt: value })} />
                      <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
                        ESI is applicable for employees with monthly wage ≤ the configured threshold. Once covered, contribution continues for the full contribution period when continuation is enabled.
                      </div>
                    </div>
                  )}
                  {form.ruleType === 'PF' && (
                    <div className="space-y-2 sm:col-span-2">
                      <ConditionRow label="Exclude employees marked as PF exempt" checked={Boolean(conditions.excludeExempt)} disabled={readOnly} onChange={(value) => patchConditions({ excludeExempt: value })} />
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="audit" className="mt-0 space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <StatusBadge label={`Config Status: ${form.configStatus || 'Draft'}`} tone={form.configStatus === 'Approved' || form.configStatus === 'Active' ? 'success' : 'neutral'} />
                <StatusBadge label={`Active: ${form.isActive ? 'Yes' : 'No'}`} tone={form.isActive ? 'success' : 'neutral'} />
              </div>
              <div className="rounded-xl border p-3">
                <p><span className="text-muted-foreground">Created On:</span> {form.createdDate?.slice(0, 19).replace('T', ' ') || (form.id ? 'Stored on save' : 'Not created yet')}</p>
                <p className="mt-1"><span className="text-muted-foreground">Last Updated:</span> {form.modifiedDate?.slice(0, 19).replace('T', ' ') || '—'}</p>
                <p className="mt-2 text-muted-foreground">
                  Detailed approval history reuses existing audit infrastructure when available. This tab shows current rule metadata without fabricating history rows.
                </p>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <SheetFooter className="shrink-0 gap-2 border-t px-6 py-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          {!readOnly && (
            <Button type="button" disabled={pending || !form.ruleCode.trim() || !form.name.trim()} onClick={save}>
              Save Changes
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
