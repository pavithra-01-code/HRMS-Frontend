import {
  DEFAULT_PAYROLL_SETUP_STEP,
  PAYROLL_OPERATIONS_MODULES,
  PAYROLL_SETUP_GROUPS,
  type PayrollOperationsModuleKey,
  type PayrollSetupStepKey,
} from './payrollSetup.constants';

export const GLOBAL_PAYROLL_ROUTES = {
  root: '/global-payroll',
  overview: '/global-payroll/overview',
  organizations: '/global-payroll/organizations',
  legalEntities: '/global-payroll/legal-entities',
  countryPacks: '/global-payroll/country-packs',
  demoPackages: '/global-payroll/demo-packages',
  components: '/global-payroll/components',
  configurationWorkspace: '/global-payroll/configuration-workspace',
  /** Alias for Configuration Workspace framed as the Payroll Setup journey. */
  payrollSetup: '/global-payroll/payroll-setup',
  formulaBuilder: '/global-payroll/formula-builder',
  loanAdvancePolicies: '/global-payroll/loan-advance-policies',
  statutoryRules: '/global-payroll/statutory-rules',
  payrollDefaults: '/global-payroll/payroll-defaults',
  salaryStructures: '/global-payroll/salary-structures',
  employeePayrollSetup: '/global-payroll/employee-payroll-setup',
  runDesk: '/global-payroll/run-desk',
  payslips: '/global-payroll/payslips',
  payslipTemplates: '/global-payroll/payslip-templates',
  payslipTemplateDesigner: '/global-payroll/payslip-templates/designer',
  reports: '/global-payroll/reports',
  audit: '/global-payroll/audit',
} as const;

export const UAE_COMPONENT_CATEGORIES = [
  'Fixed Earnings',
  'Variable Earnings',
  'Additional Earnings',
  'Employee Deductions',
  'Statutory',
  'Employer Liabilities',
] as const;

export const COMPONENT_CATEGORIES = [
  ...UAE_COMPONENT_CATEGORIES,
  'Earnings',
  'Deduction',
  'Contribution',
  'Benefit',
  'Adjustment',
  'Other',
] as const;

/** @deprecated Prefer PAYROLL_SETUP_GROUPS + PAYROLL_OPERATIONS_MODULES. Kept for legacy imports. */
export const WORKSPACE_MODULE_GROUPS = [
  {
    key: 'setup',
    label: 'Payroll Setup',
    modules: PAYROLL_SETUP_GROUPS.flatMap((g) =>
      g.steps.map((s) => ({ key: s.key, label: s.label })),
    ),
  },
  {
    key: 'operations',
    label: 'Operations & Reports',
    modules: PAYROLL_OPERATIONS_MODULES.map((m) => ({ key: m.key, label: m.label })),
  },
] as const;

export type WorkspaceModuleKey = PayrollSetupStepKey | PayrollOperationsModuleKey;

export const DEFAULT_WORKSPACE_MODULE: WorkspaceModuleKey = DEFAULT_PAYROLL_SETUP_STEP;

/** Build Configuration Workspace / Payroll Setup URL (preserves deep-linkability). */
export function configurationWorkspacePath(module?: WorkspaceModuleKey): string {
  const base = GLOBAL_PAYROLL_ROUTES.payrollSetup;
  if (!module) return base;
  return `${base}?module=${encodeURIComponent(module)}`;
}

/**
 * Secondary module routes that redirect into Payroll Setup with `?module=`.
 * Foundation screens (organizations, country packs, templates, profiles) keep
 * their standalone pages for bookmarks; they are also embedded in Payroll Setup.
 */
export const WORKSPACE_STANDALONE_REDIRECTS: Record<string, WorkspaceModuleKey> = {
  [GLOBAL_PAYROLL_ROUTES.components]: 'global-components',
  [GLOBAL_PAYROLL_ROUTES.formulaBuilder]: 'formula-builder',
  [GLOBAL_PAYROLL_ROUTES.loanAdvancePolicies]: 'loan-advance-policies',
  [GLOBAL_PAYROLL_ROUTES.statutoryRules]: 'statutory-rules',
  [GLOBAL_PAYROLL_ROUTES.payrollDefaults]: 'payroll-defaults',
  [GLOBAL_PAYROLL_ROUTES.salaryStructures]: 'salary-structures',
  [GLOBAL_PAYROLL_ROUTES.employeePayrollSetup]: 'employee-payroll-setup',
  [GLOBAL_PAYROLL_ROUTES.payslips]: 'payslips',
  [GLOBAL_PAYROLL_ROUTES.payslipTemplates]: 'payslip-templates',
  [GLOBAL_PAYROLL_ROUTES.reports]: 'payroll-reports',
  [GLOBAL_PAYROLL_ROUTES.audit]: 'audit-reconciliation',
};

export const CONFIGURATION_SECTION_KEYS = [
  'CountryPack',
  'PayrollCalendar',
  'Components',
  'FormulaBuilder',
  'SalaryStructures',
  'StatutoryRules',
  'PayrollPolicies',
  'PayslipTemplate',
] as const;

export type ConfigurationSectionKey = (typeof CONFIGURATION_SECTION_KEYS)[number];

export const CONFIGURATION_SECTION_META: Record<
  ConfigurationSectionKey,
  { title: string; description: string; route: string }
> = {
  CountryPack: {
    title: 'Country Pack',
    description: 'Selected country pack and version',
    route: GLOBAL_PAYROLL_ROUTES.countryPacks,
  },
  PayrollCalendar: {
    title: 'Payroll Cycle & Defaults',
    description: 'Pay frequency, period, cutoffs and working days',
    route: `${GLOBAL_PAYROLL_ROUTES.payrollSetup}?module=payroll-defaults`,
  },
  Components: {
    title: 'Components',
    description: 'Earnings, deductions and employer contributions',
    route: `${GLOBAL_PAYROLL_ROUTES.payrollSetup}?module=global-components`,
  },
  FormulaBuilder: {
    title: 'Formula Builder',
    description: 'Component calculation rules',
    route: `${GLOBAL_PAYROLL_ROUTES.payrollSetup}?module=formula-builder`,
  },
  SalaryStructures: {
    title: 'Salary Structures',
    description: 'Gross salary splits and structure templates',
    route: `${GLOBAL_PAYROLL_ROUTES.payrollSetup}?module=salary-structures`,
  },
  StatutoryRules: {
    title: 'Statutory Rules',
    description: 'Country-specific statutory configuration',
    route: `${GLOBAL_PAYROLL_ROUTES.payrollSetup}?module=statutory-rules`,
  },
  PayrollPolicies: {
    title: 'Payroll Defaults',
    description: 'Cycle, attendance integration, LOP, rounding and proration',
    route: `${GLOBAL_PAYROLL_ROUTES.payrollSetup}?module=payroll-defaults`,
  },
  PayslipTemplate: {
    title: 'Payslip Template',
    description: 'Payslip design and content',
    route: `${GLOBAL_PAYROLL_ROUTES.payrollSetup}?module=payslip-templates`,
  },
};

export const COUNTRY_DEFAULTS: Record<
  string,
  { currency: string; timeZone: string; label: string }
> = {
  IN: { currency: 'INR', timeZone: 'Asia/Kolkata', label: 'India' },
  US: { currency: 'USD', timeZone: 'America/New_York', label: 'USA' },
  AE: { currency: 'AED', timeZone: 'Asia/Dubai', label: 'UAE' },
  GB: { currency: 'GBP', timeZone: 'Europe/London', label: 'UK' },
  LK: { currency: 'LKR', timeZone: 'Asia/Colombo', label: 'Sri Lanka' },
};

export const PAYROLL_FREQUENCIES = [
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Biweekly', label: 'Biweekly' },
  { value: 'BiWeekly', label: 'Bi-Weekly' },
  { value: 'Semimonthly', label: 'Semimonthly' },
  { value: 'FourWeekly', label: 'Four-weekly' },
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Custom', label: 'Custom' },
] as const;

/** Payroll cycle / cutoff / pay-date settings stored in policyJson (not a TM calendar). */
export type GlobalPayrollPayrollCycleSettings = {
  cycle: {
    frequency: string;
    periodGenerationMethod: string;
    periodStartRule: string;
    periodEndRule: string;
    semimonthlySplitDay?: number | null;
    periodNumbering: string;
    effectiveFrom?: string | null;
    effectiveTo?: string | null;
  };
  cutoffs: {
    attendance: { type: string; dayOfMonth?: number | null; offsetDays?: number | null };
    leave: { type: string; dayOfMonth?: number | null; offsetDays?: number | null };
    overtime: { type: string; dayOfMonth?: number | null; offsetDays?: number | null };
    incentive: { type: string; dayOfMonth?: number | null; offsetDays?: number | null };
    variablePay: { type: string; dayOfMonth?: number | null; offsetDays?: number | null };
    adjustment: { type: string; dayOfMonth?: number | null; offsetDays?: number | null };
  };
  payDate: {
    type: string;
    dayOfMonth?: number | null;
    offsetDays?: number | null;
    weekendAdjustment: string;
    holidayAdjustment: string;
    adjustmentDirection: string;
  };
};

export function defaultPayrollCycleSettings(
  frequency = 'Monthly',
  cutoffDay = 25,
): GlobalPayrollPayrollCycleSettings {
  const cutoff = { type: 'DayOfMonth', dayOfMonth: cutoffDay, offsetDays: null as number | null };
  return {
    cycle: {
      frequency,
      periodGenerationMethod: 'CalendarMonth',
      periodStartRule: 'MonthStart',
      periodEndRule: 'MonthEnd',
      semimonthlySplitDay: 15,
      periodNumbering: 'YYYYMM',
      effectiveFrom: null,
      effectiveTo: null,
    },
    cutoffs: {
      attendance: { ...cutoff },
      leave: { ...cutoff },
      overtime: { ...cutoff },
      incentive: { ...cutoff },
      variablePay: { ...cutoff },
      adjustment: { ...cutoff },
    },
    payDate: {
      type: 'RelativeToPeriodEnd',
      dayOfMonth: null,
      offsetDays: 0,
      weekendAdjustment: 'NextWorkingDay',
      holidayAdjustment: 'NextWorkingDay',
      adjustmentDirection: 'Forward',
    },
  };
}

export function parsePayrollCycleSettings(
  policyJson?: string | null,
  frequency = 'Monthly',
  cutoffDay = 25,
): GlobalPayrollPayrollCycleSettings {
  const fallback = defaultPayrollCycleSettings(frequency, cutoffDay);
  if (!policyJson?.trim()) return fallback;
  try {
    const parsed = JSON.parse(policyJson) as Partial<GlobalPayrollPayrollCycleSettings> &
      Record<string, unknown>;
    if (!parsed.cycle && !parsed.cutoffs && !parsed.payDate) return fallback;
    return {
      cycle: { ...fallback.cycle, ...(parsed.cycle ?? {}) },
      cutoffs: {
        attendance: { ...fallback.cutoffs.attendance, ...(parsed.cutoffs?.attendance ?? {}) },
        leave: { ...fallback.cutoffs.leave, ...(parsed.cutoffs?.leave ?? {}) },
        overtime: { ...fallback.cutoffs.overtime, ...(parsed.cutoffs?.overtime ?? {}) },
        incentive: { ...fallback.cutoffs.incentive, ...(parsed.cutoffs?.incentive ?? {}) },
        variablePay: { ...fallback.cutoffs.variablePay, ...(parsed.cutoffs?.variablePay ?? {}) },
        adjustment: { ...fallback.cutoffs.adjustment, ...(parsed.cutoffs?.adjustment ?? {}) },
      },
      payDate: { ...fallback.payDate, ...(parsed.payDate ?? {}) },
    };
  } catch {
    return fallback;
  }
}

export function mergePayrollCycleIntoPolicyJson(
  existingJson: string | null | undefined,
  settings: GlobalPayrollPayrollCycleSettings,
): string {
  let bag: Record<string, unknown> = {};
  if (existingJson?.trim()) {
    try {
      const parsed = JSON.parse(existingJson) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) bag = { ...parsed };
    } catch {
      bag = {};
    }
  }
  bag.cycle = settings.cycle;
  bag.cutoffs = settings.cutoffs;
  bag.payDate = settings.payDate;
  return JSON.stringify(bag);
}

export const FINANCIAL_YEAR_OPTIONS = [
  { value: 'April-March', label: 'April – March' },
  { value: 'January-December', label: 'January – December' },
  { value: 'July-June', label: 'July – June' },
] as const;
