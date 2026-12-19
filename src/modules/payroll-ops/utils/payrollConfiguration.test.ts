import { describe, expect, it } from 'vitest';

import {
  applicabilityLabel,
  categoryLabel,
  formulaLabel,
  isEarningType,
  payslipLookError,
  percentToFraction,
  rateLabel,
  wageCeilingLabel,
  ruleCondition,
  toggleEmployeeCategories,
  wageBaseLabel,
} from './payrollConfiguration';

describe('payroll configuration labels', () => {
  it('describes the seeded earning formulas', () => {
    expect(formulaLabel({ formulaType: 'PercentOf', percentage: 50, percentageOf: 'MASTER', defaultAmount: null })).toBe(
      '50% of Master',
    );
    expect(formulaLabel({ formulaType: 'Balance', percentage: null, percentageOf: null, defaultAmount: null })).toBe(
      'Balance to Master',
    );
    expect(formulaLabel({ formulaType: 'FixedAmount', percentage: null, percentageOf: null, defaultAmount: 5340 })).toBe(
      'Fixed amount - ₹5,340',
    );
  });

  it('describes statutory rate and conditions from stored decimals', () => {
    expect(rateLabel({ employeeRate: 0.12, employerRate: 0.12, fixedAmount: null })).toBe('Emp: 12% Er: 12%');
    expect(rateLabel({ employeeRate: 0.0075, employerRate: 0.0325, fixedAmount: null })).toBe('Emp: 0.75% Er: 3.25%');
    expect(rateLabel({ employeeRate: null, fixedAmount: 1250, employerFixedAmount: 20 })).toBe('Fixed: ₹1,250 / Er: ₹20');
    expect(rateLabel({ employeeRate: null, fixedAmount: null, ruleType: 'TDS' })).toBe('Slab-based');
    expect(
      rateLabel({
        employeeRate: 0.12,
        employerRate: 0.12,
        fixedAmount: null,
        ruleType: 'TDS',
        conditionsJson: JSON.stringify({ useAnnualSlabs: true }),
      }),
    ).toBe('Slab-based');
    expect(
      rateLabel({
        employeeRate: null,
        fixedAmount: 5000,
        ruleType: 'TDS',
        contributionType: 'Fixed',
        conditionsJson: JSON.stringify({ useAnnualSlabs: false }),
      }),
    ).toBe('Fixed: ₹5,000');
    expect(
      rateLabel({
        employeeRate: 0.12,
        employerRate: 0.12,
        fixedAmount: null,
        ruleType: 'LWF',
        contributionType: 'Slab',
      }),
    ).toBe('Slab-based');
    expect(
      rateLabel({
        employeeRate: 0.12,
        employerRate: 0.12,
        fixedAmount: 20,
        employerFixedAmount: 40,
        ruleType: 'LWF',
        contributionType: 'Fixed',
      }),
    ).toBe('Fixed: ₹20 / Er: ₹40');
    expect(
      wageCeilingLabel({
        maxSalary: 15000,
        ruleType: 'TDS',
        conditionsJson: JSON.stringify({ useAnnualSlabs: true }),
      }),
    ).toBe('—');
    expect(wageCeilingLabel({ maxSalary: 15000, ruleType: 'PF' })).toBe('₹15,000');
    expect(ruleCondition({ ruleType: 'PF', maxSalary: 15000, notes: null })).toBe('Wage ceiling ₹15,000');
    expect(ruleCondition({ ruleType: 'ESI', maxSalary: 21000, notes: null })).toBe('Gross ≤ ₹21,000');
    expect(ruleCondition({ ruleType: 'PT', maxSalary: null, notes: null })).toBe('Configured PT schedule');
    expect(
      ruleCondition({
        ruleType: 'PT',
        maxSalary: null,
        notes: null,
        conditionsJson: JSON.stringify({
          calculationMethod: 'HalfYearlyCumulative',
          monthlyAdvanceAmount: 208,
          finalAdjustmentMonths: '9,3',
          salaryBasis: 'CumulativeEarnedGross',
        }),
        bandsCsv: '0:21000:0|75001::1250',
        state: 'TN',
      }),
    ).toContain('Half-yearly cumulative');
    expect(
      rateLabel({
        employeeRate: null,
        fixedAmount: 208,
        ruleType: 'PT',
        bandsCsv: '0:21000:0|75001::1250',
        conditionsJson: JSON.stringify({ calculationMethod: 'HalfYearlyCumulative', monthlyAdvanceAmount: 208 }),
      }),
    ).toContain('Slab-based');
    expect(wageBaseLabel('PfEligible', 'PF')).toBe('PF eligible earnings');
    expect(wageBaseLabel('PtEligible', 'PT')).toBe('PT eligible salary');
    expect(wageBaseLabel(null, 'TDS')).toBe('Annual taxable income');
    expect(percentToFraction(12)).toBe(0.12);
    expect(percentToFraction(0.75)).toBe(0.0075);
  });

  it('labels applicability and keeps deductions out of gross', () => {
    expect(applicabilityLabel('All', 0)).toBe('All employees');
    expect(applicabilityLabel('Departments', 2)).toBe('2 departments');
    expect(applicabilityLabel('Employees', 1)).toBe('1 employee');
    expect(applicabilityLabel('Structures', 3)).toBe('3 structures');
    expect(applicabilityLabel('Groups', 1)).toBe('1 group');
    expect(isEarningType('Earning')).toBe(true);
    expect(isEarningType('Deduction')).toBe(false);
  });

  it('labels and toggles applicable employee categories', () => {
    const options = [
      { code: 'PERMANENT', name: 'Permanent' },
      { code: 'PROBATION', name: 'Probation' },
      { code: 'CONTRACT', name: 'Contract' },
      { code: 'INTERN', name: 'Intern' },
    ];
    expect(categoryLabel([], options)).toBe('All Employees');
    expect(categoryLabel(['INTERN', 'CONTRACT'], options)).toBe('Intern, Contract');
    expect(toggleEmployeeCategories([], 'ALL', options)).toEqual([]);
    expect(toggleEmployeeCategories([], 'INTERN', options)).toEqual(['INTERN']);
    expect(toggleEmployeeCategories(['INTERN'], 'CONTRACT', options)).toEqual(['CONTRACT', 'INTERN']);
    expect(toggleEmployeeCategories(['PERMANENT', 'PROBATION', 'CONTRACT'], 'INTERN', options)).toEqual([]);
  });

  it('rejects incomplete or duplicate payslip details', () => {
    const base = { brand: 'Acme', address: 'Chennai', phone: '999', footer: 'Thanks', details: [] };
    expect(payslipLookError(base)).toBeNull();
    expect(payslipLookError({ ...base, details: [{ label: ' ', value: 'U1' }] })).toBe('Enter a label for each detail.');
    expect(payslipLookError({ ...base, details: [{ label: 'CIN', value: 'U1' }, { label: 'cin', value: 'U2' }] })).toBe(
      'Detail labels must be unique.',
    );
  });
});
