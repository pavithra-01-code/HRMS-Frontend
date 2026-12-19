import { describe, expect, it } from 'vitest';

import { previewAst } from '../utils/formulaAst';
import {
  INDIA_ESI_EMPLOYEE_CATEGORIES,
  buildIndiaEsiAst,
  buildIndiaEsiReadableFormula,
  computeIndiaEsiBreakdown,
  createDefaultIndiaEsiState,
  isIndiaEsiComponent,
  parseIndiaEsiConfig,
  serializeIndiaEsiRatesJson,
  validateIndiaEsiConfig,
} from '../utils/indiaEsiConfig';

describe('Global Payroll — India ESI Guided Engine (Eligibility, Wage Base, EE & ER)', () => {
  it('detects India ESI components strictly scoped to IN', () => {
    expect(isIndiaEsiComponent('IN', 'ESI', 'ESI_EE_IN', 'ESI-IN')).toBe(true);
    expect(isIndiaEsiComponent('IN', 'EMP_ESI', null, null)).toBe(true);
    expect(isIndiaEsiComponent('IN', 'BASIC', null, null)).toBe(false);
    expect(isIndiaEsiComponent('AE', 'ESI', 'ESI_EE_IN', 'ESI-IN')).toBe(false);
  });

  it('Scenario A: Eligible employee at ₹20,000 calculates EE ₹150, ER ₹650, Total ₹800', () => {
    const state = createDefaultIndiaEsiState();
    const res = computeIndiaEsiBreakdown(state, {
      componentAmounts: { BASIC: 10000, HRA: 5000, SPECIAL: 5000 },
      payrollMonth: 5,
      coveredInCurrentPeriod: false,
    });

    expect(res.isEligible).toBe(true);
    expect(res.eligibilityStatus).toBe('Eligible');
    expect(res.contributionPeriod).toBe('Apr–Sep');
    expect(res.esiWageBase).toBe(20000);
    expect(res.employeeEsi).toBe(150);
    expect(res.employerEsi).toBe(650);
    expect(res.totalEsiContribution).toBe(800);
  });

  it('Scenario B: At threshold ₹21,000 is eligible with EE ₹157.50, ER ₹682.50, Total ₹840', () => {
    const state = createDefaultIndiaEsiState();
    const res = computeIndiaEsiBreakdown(state, {
      componentAmounts: { BASIC: 10500, HRA: 5250, SPECIAL: 5250 },
      payrollMonth: 4,
      coveredInCurrentPeriod: false,
    });

    expect(res.isEligible).toBe(true);
    expect(res.eligibilityStatus).toBe('Eligible');
    expect(res.employeeEsi).toBe(157.5);
    expect(res.employerEsi).toBe(682.5);
    expect(res.totalEsiContribution).toBe(840);
  });

  it('Scenario C: Above threshold ₹25,000 without continuation is Not Eligible with ₹0', () => {
    const state = createDefaultIndiaEsiState();
    const res = computeIndiaEsiBreakdown(state, {
      componentAmounts: { BASIC: 12500, HRA: 6250, SPECIAL: 6250 },
      payrollMonth: 10,
      coveredInCurrentPeriod: false,
    });

    expect(res.isEligible).toBe(false);
    expect(res.eligibilityStatus).toBe('Not Eligible');
    expect(res.contributionPeriod).toBe('Oct–Mar');
    expect(res.employeeEsi).toBe(0);
    expect(res.employerEsi).toBe(0);
    expect(res.totalEsiContribution).toBe(0);
  });

  it('Scenario D: Configurable wage base component mapping includes selected and excludes unselected', () => {
    const state = {
      ...createDefaultIndiaEsiState(),
      wageComponents: ['BASIC', 'HRA', 'OTHER_EARN'],
    };
    const res = computeIndiaEsiBreakdown(state, {
      componentAmounts: {
        BASIC: 10000,
        HRA: 5000,
        SPECIAL: 4000, // excluded
        OTHER_EARN: 3000, // included
      },
      payrollMonth: 6,
      coveredInCurrentPeriod: false,
    });

    expect(res.esiWageBase).toBe(18000);
    expect(res.totalGrossSalary).toBe(22000);
    expect(res.employeeEsi).toBe(135);
    expect(res.employerEsi).toBe(585);
    expect(res.componentBreakdown.find((c) => c.componentCode === 'SPECIAL')?.includedInEsi).toBe(false);
    expect(res.componentBreakdown.find((c) => c.componentCode === 'OTHER_EARN')?.includedInEsi).toBe(true);
  });

  it('Scenario E: Contribution-period continuation keeps coverage active mid-period and stops at boundary', () => {
    const state = createDefaultIndiaEsiState();
    const midPeriod = computeIndiaEsiBreakdown(state, {
      componentAmounts: { BASIC: 12500, HRA: 6250, SPECIAL: 6250 },
      payrollMonth: 7,
      coveredInCurrentPeriod: true,
    });
    expect(midPeriod.isEligible).toBe(true);
    expect(midPeriod.eligibilityStatus).toBe('Continuing Coverage');
    expect(midPeriod.employeeEsi).toBe(187.5);
    expect(midPeriod.employerEsi).toBe(812.5);

    const newBoundary = computeIndiaEsiBreakdown(state, {
      componentAmounts: { BASIC: 12500, HRA: 6250, SPECIAL: 6250 },
      payrollMonth: 10,
      coveredInCurrentPeriod: false,
    });
    expect(newBoundary.isEligible).toBe(false);
    expect(newBoundary.employeeEsi).toBe(0);
  });

  it('validates config, round-trips RatesJson, builds valid AST & readable preview, and never auto-exempts categories', () => {
    const state = createDefaultIndiaEsiState();
    expect(validateIndiaEsiConfig(state, '2026-04-01', '2027-03-31')).toHaveLength(0);
    expect(validateIndiaEsiConfig({ ...state, wageThreshold: 0, wageComponents: [] }).length).toBeGreaterThanOrEqual(2);

    const roundTrip = parseIndiaEsiConfig(
      state.wageThreshold,
      state.employeeRate,
      state.employerRate,
      serializeIndiaEsiRatesJson({ ...state, wageComponents: ['BASIC', 'OTHER_EARN'] }),
    );
    expect(roundTrip.wageComponents).toEqual(['BASIC', 'OTHER_EARN']);

    const ast = buildIndiaEsiAst(state);
    expect(ast.kind).toBe('conditional');
    expect(previewAst(ast)).toContain('Config.ESI.WageCeiling');
    expect(buildIndiaEsiReadableFormula(state)).toContain('Employee ESI');
    expect(INDIA_ESI_EMPLOYEE_CATEGORIES.every((c) => c.defaultApplicable)).toBe(true);
  });
});
