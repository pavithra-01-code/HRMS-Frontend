/** Payroll Setup journey — simplified, consolidated configuration sequence (10 steps). */
export const PAYROLL_SETUP_GROUPS = [
  {
    key: 'company-country',
    label: 'Company & Country Setup',
    steps: [
      {
        key: 'organization',
        label: 'Organization',
        step: 1,
        purpose: 'Create and manage corporate organizations that own legal entities.',
        prerequisites: 'None — start here for a new tenant.',
        nextHint: 'Create at least one legal entity under the organization.',
      },
      {
        key: 'legal-entities',
        label: 'Legal Entities',
        step: 2,
        purpose: 'Create country-specific legal entities for payroll processing.',
        prerequisites: 'At least one organization.',
        nextHint: 'Assign or review a country pack for the legal entity’s country.',
      },
      {
        key: 'country-packs',
        label: 'Country Packs',
        step: 3,
        purpose: 'Select, assign and review country pack versions.',
        prerequisites: 'Legal entity with a target country.',
        nextHint: 'Configure global payroll components for the country.',
      },
    ],
  },
  {
    key: 'payroll-setup',
    label: 'Payroll Setup',
    steps: [
      {
        key: 'global-components',
        label: 'Global Components',
        step: 4,
        purpose: 'Configure earnings, deductions and employer contributions.',
        prerequisites: 'Country pack available for the target country.',
        nextHint: 'Configure statutory rules for the country.',
      },
      {
        key: 'statutory-rules',
        label: 'Statutory Rules',
        step: 5,
        purpose: 'Configure country-specific statutory rules and thresholds.',
        prerequisites: 'Country pack and components for the country.',
        nextHint: 'Build formulas that reference these components.',
      },
      {
        key: 'formula-builder',
        label: 'Formula Builder',
        step: 6,
        purpose: 'Create, validate and publish AST calculation formulas.',
        prerequisites: 'Components defined for the country.',
        nextHint: 'Configure company loan and salary advance policies.',
      },
      {
        key: 'loan-advance-policies',
        label: 'Loan & Advance Policies',
        step: 7,
        purpose:
          'Configure company loan & salary advance policies, eligibility, disbursement, and payroll recovery.',
        prerequisites: 'Organization and payroll components available.',
        nextHint: 'Assemble salary structures from components, formulas and statutory rules.',
      },
    ],
  },
  {
    key: 'salary-structures',
    label: 'Salary Structures',
    steps: [
      {
        key: 'salary-structures',
        label: 'Salary Structures',
        step: 8,
        purpose: 'Map earnings, deductions, employer contributions, formulas and statutory rules.',
        prerequisites: 'Components, statutory rules and formulas available.',
        nextHint: 'Assign salary structures and compensation to employees in Employee Payroll Setup.',
      },
    ],
  },
  {
    key: 'employee-payroll-setup',
    label: 'Employee Payroll Setup',
    steps: [
      {
        key: 'employee-payroll-setup',
        label: 'Employee Payroll Setup',
        step: 9,
        purpose: 'Assign structures, individual salaries, effective dates and statutory eligibility.',
        prerequisites: 'Legal entity, country pack and salary structures defined.',
        nextHint: 'Configure payslip document templates in Document Configuration.',
      },
    ],
  },
  {
    key: 'document-configuration',
    label: 'Document Configuration',
    steps: [
      {
        key: 'payslip-templates',
        label: 'Payslip Templates',
        step: 10,
        purpose: 'Design, preview and publish company-branded payslip templates and PDF settings.',
        prerequisites: 'Components and structures defined.',
        nextHint: 'Proceed to Payroll Run Desk to process payroll.',
      },
    ],
  },
] as const;

export type PayrollSetupStepKey =
  (typeof PAYROLL_SETUP_GROUPS)[number]['steps'][number]['key'];

export type PayrollSetupGroupKey = (typeof PAYROLL_SETUP_GROUPS)[number]['key'];

export const PAYROLL_SETUP_STEPS = PAYROLL_SETUP_GROUPS.flatMap((group) =>
  group.steps.map((step) => ({ ...step, groupKey: group.key, groupLabel: group.label })),
);

export const PAYROLL_SETUP_STEP_KEYS: PayrollSetupStepKey[] = PAYROLL_SETUP_STEPS.map((s) => s.key);

export const DEFAULT_PAYROLL_SETUP_STEP: PayrollSetupStepKey = 'global-components';

export function isPayrollSetupStep(key: string): key is PayrollSetupStepKey {
  return PAYROLL_SETUP_STEPS.some((s) => s.key === key);
}

export function getPayrollSetupStep(key: PayrollSetupStepKey) {
  return PAYROLL_SETUP_STEPS.find((s) => s.key === key)!;
}

export function getAdjacentPayrollSetupStep(
  key: PayrollSetupStepKey,
  delta: -1 | 1,
): PayrollSetupStepKey | null {
  const index = PAYROLL_SETUP_STEPS.findIndex((s) => s.key === key);
  if (index < 0) return null;
  return PAYROLL_SETUP_STEPS[index + delta]?.key ?? null;
}

export function getPayrollSetupGroup(groupKey: PayrollSetupGroupKey) {
  return PAYROLL_SETUP_GROUPS.find((g) => g.key === groupKey)!;
}

export function getPayrollSetupGroupForStep(stepKey: PayrollSetupStepKey) {
  return (
    PAYROLL_SETUP_GROUPS.find((g) => g.steps.some((s) => s.key === stepKey)) ??
    PAYROLL_SETUP_GROUPS[0]
  );
}

export function getDefaultStepForGroup(groupKey: PayrollSetupGroupKey): PayrollSetupStepKey {
  return getPayrollSetupGroup(groupKey).steps[0].key;
}

/** Operations modules reachable via deep-link / secondary routes (not part of the Setup bar). */
export const PAYROLL_OPERATIONS_MODULES = [
  {
    key: 'payroll-defaults',
    label: 'Payroll Defaults',
    purpose:
      'Configure payroll cycle, cutoffs, Time Masters attendance integration, calculation defaults and lifecycle.',
  },
  {
    key: 'payroll-run-desk',
    label: 'Payroll Run Desk',
    purpose: 'Validate, calculate, verify, approve, lock and release payroll runs.',
  },
  {
    key: 'payslips',
    label: 'Payslips',
    purpose: 'Generate, preview and release finalized employee payslips.',
  },
  {
    key: 'payroll-reports',
    label: 'Payroll Reports',
    purpose: 'Registers, exports and payroll variance summaries.',
  },
  {
    key: 'audit-reconciliation',
    label: 'Audit & Reconciliation',
    purpose: 'Configuration audit trail and calculation traces.',
  },
] as const;

export type PayrollOperationsModuleKey = (typeof PAYROLL_OPERATIONS_MODULES)[number]['key'];

export type StepStatusTone = 'completed' | 'in_progress' | 'action_required' | 'pending';

export const PAYROLL_SETUP_ROUTE = '/global-payroll/payroll-setup';

export function payrollSetupPath(step?: PayrollSetupStepKey): string {
  if (!step) return PAYROLL_SETUP_ROUTE;
  return `${PAYROLL_SETUP_ROUTE}?module=${encodeURIComponent(step)}`;
}
