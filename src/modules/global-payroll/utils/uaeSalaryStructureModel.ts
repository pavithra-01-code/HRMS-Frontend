export const UAE_STRUCTURE_CATEGORIES = [
  'Fixed Earnings',
  'Variable Earnings',
  'Reimbursements',
  'Additional Earnings',
  'Employee Deductions',
  'Statutory',
  'Employer Liabilities',
] as const;

export type UaeStructureCategory = (typeof UAE_STRUCTURE_CATEGORIES)[number];

export const UAE_CANONICAL_STRUCTURE_CODES = [
  'AE-STD',
  'AE-MGMT',
  'AE-PRO',
  'AE-SALES',
  'AE-HOURLY',
  'AE-PART',
  'AE-INTERN',
] as const;

const COMPONENT_TO_CATEGORY: Record<string, UaeStructureCategory> = {
  BASIC: 'Fixed Earnings',
  HOUSING: 'Fixed Earnings',
  TRANSPORT: 'Fixed Earnings',
  OTHER: 'Fixed Earnings',
  SALES_INCENTIVE: 'Variable Earnings',
  VARIABLE_PAY: 'Variable Earnings',
  TRAVEL_REIMBURSEMENT: 'Reimbursements',
  OVERTIME: 'Additional Earnings',
  LEAVE_ENCASHMENT: 'Additional Earnings',
  LOAN_EMI: 'Employee Deductions',
  FINE: 'Employee Deductions',
  DAMAGE_RECOVERY: 'Employee Deductions',
  SALARY_WITHHELD: 'Employee Deductions',
  NOTICE_PERIOD_RECOVERY: 'Employee Deductions',
  LOP: 'Employee Deductions',
  HEALTH_COPAY: 'Employee Deductions',
  SALARY_ADVANCE: 'Employee Deductions',
  GPSSA: 'Statutory',
  GCC_SOCIAL_INSURANCE: 'Statutory',
  ILOE: 'Statutory',
  EMPLOYER_PENSION: 'Employer Liabilities',
  EOSB_GRATUITY: 'Employer Liabilities',
};

export const EMPLOYER_LIABILITY_CODES = new Set([
  'EMPLOYER_PENSION',
  'EOSB_GRATUITY',
  'EPF_ER',
  'ESI_ER',
]);

export const DIRECT_INPUT_CODES = new Set([
  'TRANSPORT',
  'VARIABLE_PAY',
  'TRAVEL_REIMBURSEMENT',
  'SALARY_WITHHELD',
]);

export function resolveComponentCategory(
  componentCode: string,
  fallbackCategory?: string | null,
): UaeStructureCategory {
  const key = componentCode.trim().toUpperCase();
  if (COMPONENT_TO_CATEGORY[key]) return COMPONENT_TO_CATEGORY[key];
  const fb = (fallbackCategory ?? '').trim().toLowerCase();
  if (fb.includes('variable')) return 'Variable Earnings';
  if (fb.includes('reimburse')) return 'Reimbursements';
  if (fb.includes('additional') || fb.includes('overtime')) return 'Additional Earnings';
  if (fb.includes('employer')) return 'Employer Liabilities';
  if (fb.includes('statutory')) return 'Statutory';
  if (fb.includes('deduct')) return 'Employee Deductions';
  return 'Fixed Earnings';
}

export function isEmployerLiabilityComponent(componentCode: string): boolean {
  return EMPLOYER_LIABILITY_CODES.has(componentCode.trim().toUpperCase());
}

export type CalculationSourceKind =
  | 'Formula'
  | 'Direct Input'
  | 'Approved Input'
  | 'Statutory'
  | 'Employer Liability';

export function classifyCalculationSource(
  componentCode: string,
  lineType: string,
  formulaReference?: string | null,
): CalculationSourceKind {
  const code = componentCode.trim().toUpperCase();
  if (isEmployerLiabilityComponent(code) || lineType === 'EmployerContribution') {
    return 'Employer Liability';
  }
  if (lineType === 'Statutory') return 'Statutory';
  if (code === 'TRANSPORT') return 'Direct Input';
  if (code === 'VARIABLE_PAY' || code === 'TRAVEL_REIMBURSEMENT' || code === 'SALARY_WITHHELD') {
    return 'Approved Input';
  }
  if (lineType === 'Formula' && formulaReference?.trim()) return 'Formula';
  return 'Direct Input';
}

export type StructureLineForValidation = {
  componentCode: string;
  lineType: string;
  formulaReference?: string | null;
};

export function validateStructureLinesClient(lines: StructureLineForValidation[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const code = line.componentCode.trim().toUpperCase();
    if (!code) continue;
    if (seen.has(code)) {
      errors.push(`Duplicate component '${code}' is not allowed in the same salary structure.`);
    }
    seen.add(code);

    if (isEmployerLiabilityComponent(code) && line.lineType.toLowerCase() === 'deduction') {
      errors.push(
        `Employer liability component '${code}' cannot be configured as an employee net-pay deduction.`,
      );
    }

    if (line.lineType === 'Formula' && !line.formulaReference?.trim()) {
      errors.push(`Formula line '${code}' must reference a valid Formula Builder code.`);
    }

    if (line.lineType === 'Statutory' && !line.formulaReference?.trim()) {
      errors.push(`Statutory line '${code}' must reference a valid Statutory Rule code.`);
    }
  }
  return errors;
}

export type StructureSimulationSummary = {
  fixedEarnings: number;
  variableEarnings: number;
  reimbursements: number;
  additionalEarnings: number;
  employeeDeductions: number;
  statutoryContributions: number;
  employerLiabilities: number;
  totalEmployerCost: number;
  estimatedNetPay: number;
};

export function summarizeSimulationByCategory(
  lines: Array<{ componentCode: string; amount: number; lineType?: string }>,
): StructureSimulationSummary {
  let fixedEarnings = 0;
  let variableEarnings = 0;
  let reimbursements = 0;
  let additionalEarnings = 0;
  let employeeDeductions = 0;
  let statutoryContributions = 0;
  let employerLiabilities = 0;

  for (const line of lines) {
    const cat = resolveComponentCategory(line.componentCode);
    const amt = Number.isFinite(line.amount) ? line.amount : 0;
    switch (cat) {
      case 'Fixed Earnings':
        fixedEarnings += amt;
        break;
      case 'Variable Earnings':
        variableEarnings += amt;
        break;
      case 'Reimbursements':
        reimbursements += amt;
        break;
      case 'Additional Earnings':
        additionalEarnings += amt;
        break;
      case 'Employee Deductions':
        employeeDeductions += amt;
        break;
      case 'Statutory':
        statutoryContributions += amt;
        break;
      case 'Employer Liabilities':
        employerLiabilities += amt;
        break;
    }
  }

  const totalEarnings = fixedEarnings + variableEarnings + reimbursements + additionalEarnings;
  // Employer liabilities NEVER reduce employee net pay!
  const estimatedNetPay = Math.max(0, totalEarnings - employeeDeductions - statutoryContributions);
  const totalEmployerCost = totalEarnings + employerLiabilities;

  return {
    fixedEarnings,
    variableEarnings,
    reimbursements,
    additionalEarnings,
    employeeDeductions,
    statutoryContributions,
    employerLiabilities,
    totalEmployerCost,
    estimatedNetPay,
  };
}
