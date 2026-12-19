import { describe, expect, it } from 'vitest';

import {
  UAE_CANONICAL_STRUCTURE_CODES,
  UAE_STRUCTURE_CATEGORIES,
  classifyCalculationSource,
  isEmployerLiabilityComponent,
  resolveComponentCategory,
  summarizeSimulationByCategory,
  validateStructureLinesClient,
} from '../utils/uaeSalaryStructureModel';

describe('UAE Salary Structure Model & Safeguards', () => {
  it('defines the exact 7 UAE categories and 7 canonical structure codes', () => {
    expect(UAE_STRUCTURE_CATEGORIES).toEqual([
      'Fixed Earnings',
      'Variable Earnings',
      'Reimbursements',
      'Additional Earnings',
      'Employee Deductions',
      'Statutory',
      'Employer Liabilities',
    ]);
    expect(UAE_CANONICAL_STRUCTURE_CODES).toEqual([
      'AE-STD',
      'AE-MGMT',
      'AE-PRO',
      'AE-SALES',
      'AE-HOURLY',
      'AE-PART',
      'AE-INTERN',
    ]);
  });

  it('maps all 21 UAE components to their exact categories', () => {
    expect(resolveComponentCategory('BASIC')).toBe('Fixed Earnings');
    expect(resolveComponentCategory('HOUSING')).toBe('Fixed Earnings');
    expect(resolveComponentCategory('TRANSPORT')).toBe('Fixed Earnings');
    expect(resolveComponentCategory('OTHER')).toBe('Fixed Earnings');
    expect(resolveComponentCategory('SALES_INCENTIVE')).toBe('Variable Earnings');
    expect(resolveComponentCategory('VARIABLE_PAY')).toBe('Variable Earnings');
    expect(resolveComponentCategory('TRAVEL_REIMBURSEMENT')).toBe('Reimbursements');
    expect(resolveComponentCategory('OVERTIME')).toBe('Additional Earnings');
    expect(resolveComponentCategory('LEAVE_ENCASHMENT')).toBe('Additional Earnings');
    expect(resolveComponentCategory('LOAN_EMI')).toBe('Employee Deductions');
    expect(resolveComponentCategory('FINE')).toBe('Employee Deductions');
    expect(resolveComponentCategory('DAMAGE_RECOVERY')).toBe('Employee Deductions');
    expect(resolveComponentCategory('SALARY_WITHHELD')).toBe('Employee Deductions');
    expect(resolveComponentCategory('NOTICE_PERIOD_RECOVERY')).toBe('Employee Deductions');
    expect(resolveComponentCategory('LOP')).toBe('Employee Deductions');
    expect(resolveComponentCategory('HEALTH_COPAY')).toBe('Employee Deductions');
    expect(resolveComponentCategory('GPSSA')).toBe('Statutory');
    expect(resolveComponentCategory('GCC_SOCIAL_INSURANCE')).toBe('Statutory');
    expect(resolveComponentCategory('ILOE')).toBe('Statutory');
    expect(resolveComponentCategory('EMPLOYER_PENSION')).toBe('Employer Liabilities');
    expect(resolveComponentCategory('EOSB_GRATUITY')).toBe('Employer Liabilities');
  });

  it('classifies calculation sources visually and blocks employer liabilities as deductions', () => {
    expect(classifyCalculationSource('BASIC', 'Formula', 'UAE_BASIC_PCT')).toBe('Formula');
    expect(classifyCalculationSource('TRANSPORT', 'Formula', 'TRANSPORT')).toBe('Direct Input');
    expect(classifyCalculationSource('VARIABLE_PAY', 'Formula', 'UAE_VARIABLE_PAY')).toBe('Approved Input');
    expect(classifyCalculationSource('GPSSA', 'Statutory', 'UAE-GPSSA')).toBe('Statutory');
    expect(classifyCalculationSource('EOSB_GRATUITY', 'Statutory', 'UAE-EOSB')).toBe('Employer Liability');
    expect(isEmployerLiabilityComponent('EMPLOYER_PENSION')).toBe(true);
    expect(isEmployerLiabilityComponent('EOSB_GRATUITY')).toBe(true);
    expect(isEmployerLiabilityComponent('BASIC')).toBe(false);

    const errors = validateStructureLinesClient([
      { componentCode: 'BASIC', lineType: 'Formula', formulaReference: '' },
      { componentCode: 'BASIC', lineType: 'Fixed', formulaReference: null },
      { componentCode: 'GPSSA', lineType: 'Statutory', formulaReference: '' },
      { componentCode: 'EOSB_GRATUITY', lineType: 'Deduction', formulaReference: 'UAE-EOSB' },
    ]);
    expect(errors.some((e) => e.includes("Duplicate component 'BASIC'"))).toBe(true);
    expect(errors.some((e) => e.includes("Formula line 'BASIC'"))).toBe(true);
    expect(errors.some((e) => e.includes("Statutory line 'GPSSA'"))).toBe(true);
    expect(errors.some((e) => e.includes("Employer liability component 'EOSB_GRATUITY'"))).toBe(true);
  });

  it('keeps Employer Liabilities strictly separate from Employee Deductions and Net Pay in summary', () => {
    const summary = summarizeSimulationByCategory([
      { componentCode: 'BASIC', amount: 40_000 },
      { componentCode: 'HOUSING', amount: 20_000 },
      { componentCode: 'TRANSPORT', amount: 5_000 },
      { componentCode: 'OTHER', amount: 15_000 },
      { componentCode: 'SALES_INCENTIVE', amount: 5_000 },
      { componentCode: 'TRAVEL_REIMBURSEMENT', amount: 1_800 },
      { componentCode: 'OVERTIME', amount: 2_083.33 },
      { componentCode: 'LOAN_EMI', amount: 3_000 },
      { componentCode: 'LOP', amount: 5_333.33 },
      { componentCode: 'EMPLOYER_PENSION', amount: 10_500 },
      { componentCode: 'EOSB_GRATUITY', amount: 2_333.33 },
    ]);

    expect(summary.fixedEarnings).toBe(80_000);
    expect(summary.variableEarnings).toBe(5_000);
    expect(summary.reimbursements).toBe(1_800);
    expect(summary.additionalEarnings).toBe(2_083.33);
    expect(summary.employeeDeductions).toBe(8_333.33);
    expect(summary.employerLiabilities).toBe(12_833.33);
    // Net Pay = 88,883.33 - 8,333.33 = 80,550.00 (EMPLOYER_PENSION & EOSB NOT subtracted!)
    expect(summary.estimatedNetPay).toBe(80_550);
    // Total Employer Cost = 88,883.33 + 12,833.33 = 101,716.66
    expect(Number(summary.totalEmployerCost.toFixed(2))).toBe(101_716.66);
  });
});
