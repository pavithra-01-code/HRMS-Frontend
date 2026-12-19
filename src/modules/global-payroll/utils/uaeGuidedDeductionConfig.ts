import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

export type UaeGuidedDeductionType =
  | 'SalaryAdvance'
  | 'LoanEmi'
  | 'Fine'
  | 'NoticePeriodRecovery'
  | 'Lop'
  | 'HealthCopay'
  | 'OtherDeduction';

export type UaeDeductionCalcMethod =
  | 'approvedinstalment'
  | 'fixed'
  | 'percentage'
  | 'percentagebalance'
  | 'fullbalance'
  | 'remainingbalance'
  | 'conditional'
  | 'peroccurrence'
  | 'unserveddays'
  | 'daily'
  | 'installment';

export type UaeRecoveryFrequency = 'Monthly' | 'OneTime' | 'BiWeekly' | 'FinalSettlement';

export interface UaeGuidedDeductionState {
  deductionType: UaeGuidedDeductionType;
  method: UaeDeductionCalcMethod;
  salaryBaseVar:
    | 'Salary.MonthlyGross'
    | 'Salary.Basic'
    | 'Salary.LastMonthlyWage'
    | 'Salary.SelectedComponents';
  divisor: number;
  percentage: number;
  amountPerOccurrence: number;
  fixedAmount: number;
  minRecoveryAmount?: number;
  maxCapEnabled: boolean;
  maxCapAmount: number;
  maxRecoverySalaryPctEnabled?: boolean;
  maxRecoverySalaryPct?: number;
  fullBalancePolicyAllowed?: boolean;
  loanType?: string;
  recoveryFrequency?: UaeRecoveryFrequency;
  maxLopDaysEnabled: boolean;
  maxLopDays: number;
  approvalRequired: boolean;
  recurring: boolean;
  legallyVerified: boolean;
  aggregateLimitPct: number;
}

export const UAE_LOAN_TYPE_OPTIONS = [
  { value: 'PersonalLoan', label: 'Personal Employee Loan' },
  { value: 'HousingLoan', label: 'Housing / Rent Advance Loan' },
  { value: 'VehicleLoan', label: 'Vehicle Loan' },
  { value: 'EmergencyLoan', label: 'Emergency / Medical Loan' },
  { value: 'EducationLoan', label: 'Education Support Loan' },
];

export const UAE_RECOVERY_FREQUENCY_OPTIONS: Array<{
  value: UaeRecoveryFrequency;
  label: string;
}> = [
  { value: 'Monthly', label: 'Monthly Payroll' },
  { value: 'OneTime', label: 'One-Time Recovery' },
  { value: 'BiWeekly', label: 'Bi-Weekly / Split Period' },
  { value: 'FinalSettlement', label: 'Final Settlement (EOS)' },
];

export const UAE_DEDUCTION_METHOD_OPTIONS: Record<
  UaeGuidedDeductionType,
  Array<{ value: UaeDeductionCalcMethod; label: string; description?: string }>
> = {
  SalaryAdvance: [
    {
      value: 'approvedinstalment',
      label: 'Approved Instalment Amount',
      description: 'Deducts approved advance instalment capped at outstanding balance',
    },
    {
      value: 'fixed',
      label: 'Fixed Monthly Recovery',
      description: 'Min(Configured Monthly Recovery, Outstanding Balance)',
    },
    {
      value: 'percentage',
      label: 'Percentage of Salary',
      description: 'Selected Salary Base × Recovery % / 100 (capped by balance & limits)',
    },
    {
      value: 'percentagebalance',
      label: 'Percentage of Outstanding Balance',
      description: 'Outstanding Balance × Recovery % / 100 (with min/max limits)',
    },
    {
      value: 'fullbalance',
      label: 'Full Outstanding Balance',
      description: 'Recovers full balance only when explicitly permitted by repayment policy',
    },
    {
      value: 'conditional',
      label: 'Conditional Recovery',
      description: 'Recovers only when active employee, approved record, start date & salary exist',
    },
  ],
  LoanEmi: [
    {
      value: 'approvedinstalment',
      label: 'Approved EMI (Schedule)',
      description: 'Uses approved loan repayment schedule EMI with outstanding balance protection',
    },
    {
      value: 'fixed',
      label: 'Fixed Instalment',
      description: 'Min(Configured Fixed Instalment, Outstanding Loan Balance)',
    },
    {
      value: 'percentage',
      label: 'Percentage of Salary',
      description: 'Selected Salary Base × Recovery % / 100 (with configured limits)',
    },
    {
      value: 'percentagebalance',
      label: 'Percentage of Outstanding Loan Balance',
      description: 'Outstanding Loan Balance × Recovery % / 100 (with min/max limits)',
    },
    {
      value: 'fullbalance',
      label: 'Full Outstanding Balance',
      description: 'Recovers full remaining loan only when explicitly enabled by loan policy',
    },
    {
      value: 'conditional',
      label: 'Conditional Recovery',
      description: 'Enforces active loan status, active employee, start date & salary availability',
    },
  ],
  Fine: [
    { value: 'fixed', label: 'Fixed Approved Fine Amount' },
    { value: 'peroccurrence', label: 'Per Occurrence / Incident' },
    { value: 'percentage', label: 'Percentage of Salary Base' },
  ],
  NoticePeriodRecovery: [
    { value: 'unserveddays', label: 'Per Unserved Notice Day (Wage / Divisor × Days)' },
    { value: 'fixed', label: 'Fixed Approved Recovery Amount' },
  ],
  Lop: [{ value: 'daily', label: 'Salary Base / Configured Divisor × Approved Unpaid Days' }],
  HealthCopay: [
    { value: 'percentage', label: 'Percentage of Eligible Medical Bill' },
    { value: 'fixed', label: 'Fixed Approved Co-payment' },
    { value: 'installment', label: 'Installment Recovery (vs Outstanding Balance)' },
  ],
  OtherDeduction: [
    { value: 'fixed', label: 'Fixed Amount per Payroll' },
    { value: 'peroccurrence', label: 'Fixed Amount per Occurrence' },
    { value: 'percentage', label: 'Percentage of Salary Base' },
    { value: 'installment', label: 'Installment Recovery' },
  ],
};

export function resolveUaeGuidedDeductionType(
  countryCode?: string | null,
  componentCode?: string | null,
  formulaCode?: string | null,
): UaeGuidedDeductionType | null {
  if ((countryCode ?? '').toUpperCase() !== 'AE') return null;
  const comp = (componentCode ?? '').toUpperCase();
  const form = (formulaCode ?? '').toUpperCase();

  if (comp === 'SALARY_ADVANCE' || form === 'UAE_SALARY_ADVANCE') return 'SalaryAdvance';
  if (comp === 'LOAN_EMI' || form === 'UAE_LOAN_EMI') return 'LoanEmi';
  if (comp === 'FINE' || form === 'UAE_FINE') return 'Fine';
  if (comp === 'NOTICE_PERIOD_RECOVERY' || form === 'UAE_NOTICE_RECOVERY')
    return 'NoticePeriodRecovery';
  if (comp === 'LOP' || form === 'UAE_LOP') return 'Lop';
  if (comp === 'HEALTH_COPAY' || form === 'UAE_HEALTH_COPAY') return 'HealthCopay';
  if (comp === 'OTHER_DEDUCTION' || form === 'UAE_OTHER_DEDUCTION') return 'OtherDeduction';
  return null;
}

export function createDefaultUaeGuidedDeductionState(
  type: UaeGuidedDeductionType,
): UaeGuidedDeductionState {
  switch (type) {
    case 'SalaryAdvance':
      return {
        deductionType: type,
        method: 'approvedinstalment',
        salaryBaseVar: 'Salary.MonthlyGross',
        divisor: 30,
        percentage: 10,
        amountPerOccurrence: 0,
        fixedAmount: 2000,
        minRecoveryAmount: 0,
        maxCapEnabled: false,
        maxCapAmount: 2500,
        maxRecoverySalaryPctEnabled: false,
        maxRecoverySalaryPct: 25,
        fullBalancePolicyAllowed: false,
        recoveryFrequency: 'Monthly',
        maxLopDaysEnabled: false,
        maxLopDays: 30,
        approvalRequired: true,
        recurring: true,
        legallyVerified: false,
        aggregateLimitPct: 50,
      };
    case 'LoanEmi':
      return {
        deductionType: type,
        method: 'approvedinstalment',
        salaryBaseVar: 'Salary.MonthlyGross',
        divisor: 30,
        percentage: 15,
        amountPerOccurrence: 0,
        fixedAmount: 1500,
        minRecoveryAmount: 0,
        maxCapEnabled: false,
        maxCapAmount: 3000,
        maxRecoverySalaryPctEnabled: false,
        maxRecoverySalaryPct: 25,
        fullBalancePolicyAllowed: false,
        loanType: 'PersonalLoan',
        recoveryFrequency: 'Monthly',
        maxLopDaysEnabled: false,
        maxLopDays: 30,
        approvalRequired: true,
        recurring: true,
        legallyVerified: false,
        aggregateLimitPct: 50,
      };
    case 'Fine':
      return {
        deductionType: type,
        method: 'fixed',
        salaryBaseVar: 'Salary.MonthlyGross',
        divisor: 30,
        percentage: 5,
        amountPerOccurrence: 100,
        fixedAmount: 200,
        maxCapEnabled: true,
        maxCapAmount: 300,
        maxLopDaysEnabled: false,
        maxLopDays: 30,
        approvalRequired: true,
        recurring: false,
        legallyVerified: false,
        aggregateLimitPct: 50,
      };
    case 'NoticePeriodRecovery':
      return {
        deductionType: type,
        method: 'unserveddays',
        salaryBaseVar: 'Salary.LastMonthlyWage',
        divisor: 30,
        percentage: 0,
        amountPerOccurrence: 0,
        fixedAmount: 2000,
        maxCapEnabled: false,
        maxCapAmount: 10000,
        maxLopDaysEnabled: false,
        maxLopDays: 30,
        approvalRequired: true,
        recurring: false,
        legallyVerified: false,
        aggregateLimitPct: 50,
      };
    case 'Lop':
      return {
        deductionType: type,
        method: 'daily',
        salaryBaseVar: 'Salary.MonthlyGross',
        divisor: 30,
        percentage: 0,
        amountPerOccurrence: 0,
        fixedAmount: 0,
        maxCapEnabled: false,
        maxCapAmount: 0,
        maxLopDaysEnabled: false,
        maxLopDays: 30,
        approvalRequired: true,
        recurring: false,
        legallyVerified: false,
        aggregateLimitPct: 50,
      };
    case 'HealthCopay':
      return {
        deductionType: type,
        method: 'percentage',
        salaryBaseVar: 'Salary.MonthlyGross',
        divisor: 30,
        percentage: 20,
        amountPerOccurrence: 0,
        fixedAmount: 250,
        maxCapEnabled: true,
        maxCapAmount: 1000,
        maxLopDaysEnabled: false,
        maxLopDays: 30,
        approvalRequired: true,
        recurring: false,
        legallyVerified: false,
        aggregateLimitPct: 50,
      };
    case 'OtherDeduction':
      return {
        deductionType: type,
        method: 'fixed',
        salaryBaseVar: 'Salary.MonthlyGross',
        divisor: 30,
        percentage: 5,
        amountPerOccurrence: 100,
        fixedAmount: 500,
        maxCapEnabled: false,
        maxCapAmount: 2000,
        maxLopDaysEnabled: false,
        maxLopDays: 30,
        approvalRequired: true,
        recurring: false,
        legallyVerified: false,
        aggregateLimitPct: 50,
      };
  }
}

export function validateUaeGuidedDeductionState(
  state: UaeGuidedDeductionState,
  effectiveFrom?: string,
  effectiveTo?: string,
): string[] {
  const errors: string[] = [];
  if (
    (state.deductionType === 'Lop' || state.deductionType === 'NoticePeriodRecovery') &&
    (!Number.isFinite(state.divisor) || state.divisor <= 0 || state.divisor > 366)
  ) {
    errors.push('Daily Wage Divisor must be between 1 and 366.');
  }
  if (
    (state.method === 'percentage' || state.method === 'percentagebalance') &&
    (state.percentage <= 0 || state.percentage > 100)
  ) {
    errors.push('Deduction percentage must be greater than 0% and at most 100%.');
  }
  if (state.method === 'peroccurrence' && state.amountPerOccurrence < 0) {
    errors.push('Amount per occurrence cannot be negative.');
  }
  if ((state.minRecoveryAmount ?? 0) < 0) {
    errors.push('Minimum recovery amount cannot be negative.');
  }
  if (state.maxCapEnabled && state.maxCapAmount <= 0) {
    errors.push('Maximum monthly deduction cap must be greater than 0 when enabled.');
  }
  if (
    state.maxCapEnabled &&
    (state.minRecoveryAmount ?? 0) > 0 &&
    (state.minRecoveryAmount ?? 0) > state.maxCapAmount
  ) {
    errors.push('Minimum recovery amount cannot exceed Maximum monthly recovery limit.');
  }
  if (
    state.maxRecoverySalaryPctEnabled &&
    ((state.maxRecoverySalaryPct ?? 0) <= 0 || (state.maxRecoverySalaryPct ?? 0) > 100)
  ) {
    errors.push('Maximum recovery percentage of salary must be between 1% and 100%.');
  }
  if (state.maxLopDaysEnabled && state.maxLopDays <= 0) {
    errors.push('Maximum LOP days must be greater than 0 when enabled.');
  }
  if (effectiveFrom && effectiveTo && effectiveTo < effectiveFrom) {
    errors.push('Effective To date cannot be earlier than Effective From date.');
  }
  return errors;
}

/**
 * Builds a strictly valid FormulaAstNode tree (using kind: 'conditional' and kind: 'function')
 * for any UAE guided employee deduction, including all 6 guided Salary Advance & Loan Recovery methods.
 */
export function buildUaeGuidedDeductionAst(state: UaeGuidedDeductionState): FormulaAstNode {
  const num = (n: number): FormulaAstNode => ({ kind: 'literal', number: n });
  const v = (name: string): FormulaAstNode => ({ kind: 'variable', name });
  const bin = (operator: string, left: FormulaAstNode, right: FormulaAstNode): FormulaAstNode => ({
    kind: 'binary',
    operator,
    left,
    right,
  });
  const fn = (name: string, args: FormulaAstNode[]): FormulaAstNode => ({
    kind: 'function',
    name,
    arguments: args,
  });
  const cond = (c: FormulaAstNode, t: FormulaAstNode, e: FormulaAstNode): FormulaAstNode => ({
    kind: 'conditional',
    condition: c,
    then: t,
    else: e,
  });
  const pctOf = (baseVar: string, pctVar: string): FormulaAstNode =>
    bin('/', bin('*', v(baseVar), v(pctVar)), num(100));
  const cap = (expr: FormulaAstNode, capVar: string, enabled: boolean): FormulaAstNode =>
    enabled ? cond(bin('>', v(capVar), num(0)), fn('Min', [expr, v(capVar)]), expr) : expr;

  const buildAdvanceLoanCore = (approvedVar: string, outstandingVar: string): FormulaAstNode => {
    const outBal = v(outstandingVar);
    let raw: FormulaAstNode;

    if (state.method === 'fixed') {
      raw = cond(bin('>', v('Config.DeductionFixedAmount'), num(0)), v('Config.DeductionFixedAmount'), v(approvedVar));
    } else if (state.method === 'percentage') {
      raw = pctOf(state.salaryBaseVar, 'Config.DeductionPercentage');
    } else if (state.method === 'percentagebalance') {
      raw = pctOf(outstandingVar, 'Config.DeductionPercentage');
    } else if (state.method === 'fullbalance') {
      raw = cond(bin('>', v('Config.FullBalancePolicyAllowed'), num(0)), outBal, num(0));
    } else if (state.method === 'remainingbalance') {
      raw = outBal;
    } else if (state.method === 'conditional') {
      raw = cond(
        bin('&&', bin('>', outBal, num(0)), bin('>', v(state.salaryBaseVar), num(0))),
        cond(bin('>', v('Config.DeductionFixedAmount'), num(0)), v('Config.DeductionFixedAmount'), v(approvedVar)),
        num(0),
      );
    } else {
      // approvedinstalment (Approved Instalment / Approved EMI)
      raw = v(approvedVar);
    }

    // Optional minimum recovery amount
    const withFloor =
      (state.minRecoveryAmount ?? 0) > 0
        ? cond(
            bin('&&', bin('>', raw, num(0)), bin('>', v('Config.MinMonthlyDeduction'), num(0))),
            fn('Max', [raw, v('Config.MinMonthlyDeduction')]),
            raw,
          )
        : raw;

    // Optional maximum recovery per period
    const withPeriodCap = cap(
      withFloor,
      'Config.MaxMonthlyDeduction',
      state.maxCapEnabled || state.method === 'remainingbalance',
    );

    // Optional maximum recovery % of salary
    const withSalaryPctCap = state.maxRecoverySalaryPctEnabled
      ? cond(
          bin(
            '&&',
            bin('>', v('Config.MaxRecoverySalaryPct'), num(0)),
            bin('>', v(state.salaryBaseVar), num(0)),
          ),
          fn('Min', [withPeriodCap, pctOf(state.salaryBaseVar, 'Config.MaxRecoverySalaryPct')]),
          withPeriodCap,
        )
      : withPeriodCap;

    // Hard safeguard: never exceed actual outstanding balance
    return fn('Min', [withSalaryPctCap, outBal]);
  };

  let core: FormulaAstNode = num(0);
  switch (state.deductionType) {
    case 'SalaryAdvance':
      core = buildAdvanceLoanCore('Input.ApprovedAdvanceInstalment', 'Input.OutstandingAdvanceBalance');
      break;
    case 'LoanEmi':
      core = buildAdvanceLoanCore('Input.ApprovedEMI', 'Input.OutstandingLoanBalance');
      break;
    case 'Fine':
      if (state.method === 'peroccurrence') {
        core = cap(
          bin('*', v('Input.IncidentCount'), v('Config.AmountPerOccurrence')),
          'Config.MonthlyFineLimit',
          state.maxCapEnabled,
        );
      } else if (state.method === 'percentage') {
        core = cap(
          pctOf(state.salaryBaseVar, 'Config.DeductionPercentage'),
          'Config.MonthlyFineLimit',
          state.maxCapEnabled,
        );
      } else {
        core = cap(v('Input.ApprovedFineAmount'), 'Config.MonthlyFineLimit', state.maxCapEnabled);
      }
      break;
    case 'NoticePeriodRecovery':
      if (state.method === 'fixed') {
        core = cap(v('Config.DeductionFixedAmount'), 'Config.MaxMonthlyDeduction', state.maxCapEnabled);
      } else {
        core = cap(
          cond(
            bin('>', v('Input.UnservedNoticeDays'), num(0)),
            bin('*', bin('/', v(state.salaryBaseVar), v('Config.PayrollDivisor')), v('Input.UnservedNoticeDays')),
            num(0),
          ),
          'Config.MaxMonthlyDeduction',
          state.maxCapEnabled,
        );
      }
      break;
    case 'Lop':
      core = cond(
        bin('>', v('Input.ApprovedUnpaidDays'), num(0)),
        bin(
          '*',
          bin('/', v(state.salaryBaseVar), v('Config.PayrollDivisor')),
          state.maxLopDaysEnabled
            ? fn('Min', [v('Input.ApprovedUnpaidDays'), v('Config.MaxLopDays')])
            : v('Input.ApprovedUnpaidDays'),
        ),
        num(0),
      );
      break;
    case 'HealthCopay':
      if (state.method === 'fixed') {
        core = cap(v('Input.ApprovedCopay'), 'Config.EmployeeCopayLimit', state.maxCapEnabled);
      } else if (state.method === 'installment') {
        core = cap(
          fn('Min', [v('Input.ApprovedCopay'), v('Input.OutstandingCopayBalance')]),
          'Config.EmployeeCopayLimit',
          state.maxCapEnabled,
        );
      } else {
        core = cap(
          pctOf('Input.EligibleMedicalBill', 'Input.CopayPercentage'),
          'Config.EmployeeCopayLimit',
          state.maxCapEnabled,
        );
      }
      break;
    case 'OtherDeduction':
      if (state.method === 'peroccurrence') {
        core = cap(
          bin('*', v('Input.IncidentCount'), v('Config.AmountPerOccurrence')),
          'Config.MaxMonthlyDeduction',
          state.maxCapEnabled,
        );
      } else if (state.method === 'percentage') {
        core = cap(
          pctOf(state.salaryBaseVar, 'Config.DeductionPercentage'),
          'Config.MaxMonthlyDeduction',
          state.maxCapEnabled,
        );
      } else if (state.method === 'installment') {
        core = cap(
          fn('Min', [v('Input.OtherDeductionAmount'), v('Input.OtherDeductionOutstandingBalance')]),
          'Config.MaxMonthlyDeduction',
          state.maxCapEnabled,
        );
      } else {
        core = cap(v('Input.OtherDeductionAmount'), 'Config.MaxMonthlyDeduction', state.maxCapEnabled);
      }
      break;
  }

  const baseGuard = bin(
    '&&',
    bin('>', v('Input.DeductionApprovedFlag'), num(0)),
    bin('<', v('Input.DeductionDuplicateFlag'), num(1)),
  );

  const fullGuard =
    state.deductionType === 'SalaryAdvance' || state.deductionType === 'LoanEmi'
      ? bin(
          '&&',
          baseGuard,
          bin(
            '&&',
            bin('>', v('Input.LoanRecordActiveFlag'), num(0)),
            bin(
              '&&',
              bin('>', v('Input.RecoveryStartDateReachedFlag'), num(0)),
              bin('>', v('Input.EmployeeActiveFlag'), num(0)),
            ),
          ),
        )
      : baseGuard;

  return cond(fullGuard, fn('Max', [num(0), core]), num(0));
}

export function buildUaeGuidedDeductionReadableFormula(
  state: UaeGuidedDeductionState,
  currencyCode = 'AED',
): string {
  const capParts: string[] = [];
  if ((state.minRecoveryAmount ?? 0) > 0) {
    capParts.push(`Min ${currencyCode} ${(state.minRecoveryAmount ?? 0).toLocaleString('en-US')}`);
  }
  if (state.maxCapEnabled) {
    capParts.push(`Max ${currencyCode} ${state.maxCapAmount.toLocaleString('en-US')}/period`);
  }
  if (state.maxRecoverySalaryPctEnabled && (state.maxRecoverySalaryPct ?? 0) > 0) {
    capParts.push(`Max ${state.maxRecoverySalaryPct}% of ${state.salaryBaseVar}`);
  }
  const capText = capParts.length > 0 ? ` (${capParts.join(' · ')})` : '';

  switch (state.deductionType) {
    case 'SalaryAdvance':
      if (state.method === 'fixed')
        return `Final Recovery = Min(${currencyCode} ${state.fixedAmount.toLocaleString('en-US')}, Outstanding Advance Balance)${capText}`;
      if (state.method === 'percentage')
        return `Final Recovery = Min(${state.salaryBaseVar} × ${state.percentage}%, Outstanding Advance Balance)${capText}`;
      if (state.method === 'percentagebalance')
        return `Final Recovery = Min(Outstanding Advance Balance × ${state.percentage}%, Outstanding Advance Balance)${capText}`;
      if (state.method === 'fullbalance')
        return `Final Recovery = If(FullBalancePolicyAllowed, Outstanding Advance Balance, 0)${capText}`;
      if (state.method === 'conditional')
        return `Final Recovery = If(ActiveEmployee && ActiveRecord && StartDateReached && Balance > 0 && Salary > 0, Min(Approved Instalment, Outstanding Advance Balance), 0)${capText}`;
      if (state.method === 'remainingbalance')
        return `Final Recovery = Min(Outstanding Advance Balance, Monthly Limit ${currencyCode} ${state.maxCapAmount.toLocaleString('en-US')})`;
      return `Final Recovery = Min(Approved Advance Instalment, Outstanding Advance Balance)${capText}`;
    case 'LoanEmi':
      if (state.method === 'fixed')
        return `Final Recovery = Min(${currencyCode} ${state.fixedAmount.toLocaleString('en-US')}, Outstanding Loan Balance)${capText}`;
      if (state.method === 'percentage')
        return `Final Recovery = Min(${state.salaryBaseVar} × ${state.percentage}%, Outstanding Loan Balance)${capText}`;
      if (state.method === 'percentagebalance')
        return `Final Recovery = Min(Outstanding Loan Balance × ${state.percentage}%, Outstanding Loan Balance)${capText}`;
      if (state.method === 'fullbalance')
        return `Final Recovery = If(FullBalancePolicyAllowed, Outstanding Loan Balance, 0)${capText}`;
      if (state.method === 'conditional')
        return `Final Recovery = If(ActiveEmployee && ActiveLoan && StartDateReached && Balance > 0 && Salary > 0, Min(Approved EMI, Outstanding Loan Balance), 0)${capText}`;
      return `Final Recovery = Min(Approved EMI, Outstanding Loan Balance)${capText}`;
    case 'Fine':
      if (state.method === 'peroccurrence')
        return `Final Fine = Approved Occurrences × ${currencyCode} ${state.amountPerOccurrence}${capText}`;
      if (state.method === 'percentage')
        return `Final Fine = ${state.salaryBaseVar} × ${state.percentage}%${capText}`;
      return `Final Fine = Approved Fine Amount${capText}`;
    case 'NoticePeriodRecovery':
      if (state.method === 'fixed')
        return `Final Notice Recovery = Approved Fixed Recovery (${currencyCode} ${state.fixedAmount.toLocaleString('en-US')})${capText}`;
      return `Daily Notice Wage = ${state.salaryBaseVar} / ${state.divisor}\nNotice Recovery = Daily Notice Wage × Unserved Notice Days${capText}`;
    case 'Lop':
      return `Daily LOP Wage = ${state.salaryBaseVar} / ${state.divisor}\nLOP Deduction = Daily LOP Wage × ${
        state.maxLopDaysEnabled ? `Min(Approved Unpaid Days, ${state.maxLopDays})` : 'Approved Unpaid Days'
      }`;
    case 'HealthCopay':
      if (state.method === 'fixed') return `Final Co-payment = Approved Co-payment Amount${capText}`;
      if (state.method === 'installment')
        return `Final Co-payment = Min(Approved Instalment, Outstanding Co-payment Balance)${capText}`;
      return `Final Co-payment = Eligible Medical Bill × ${state.percentage}%${capText}`;
    case 'OtherDeduction':
      if (state.method === 'peroccurrence')
        return `Final Deduction = Approved Occurrences × ${currencyCode} ${state.amountPerOccurrence}${capText}`;
      if (state.method === 'percentage')
        return `Final Deduction = ${state.salaryBaseVar} × ${state.percentage}%${capText}`;
      if (state.method === 'installment')
        return `Final Deduction = Min(Approved Instalment, Outstanding Balance)${capText}`;
      return `Final Deduction = Approved Fixed Amount${capText}`;
  }
}
