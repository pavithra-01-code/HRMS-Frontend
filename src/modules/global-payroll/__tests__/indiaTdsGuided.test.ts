import { describe, expect, it } from 'vitest';

import {
  INDIA_TDS_EMPLOYEE_CATEGORIES,
  INDIA_TDS_TAXABLE_COMPONENTS,
  buildIndiaTdsAst,
  buildIndiaTdsReadableFormula,
  calculateTdsPreview,
  compareTdsRegimesPreview,
  createDefaultTdsConfig,
  isIndiaTdsComponent,
  validateTdsConfig,
} from '../utils/tdsSlabs';
import { previewAst } from '../utils/formulaAst';
import { buildIndiaPtReadableFormula, createDefaultIndiaPtState, getPtExemptThreshold } from '../utils/ptSlabs';

describe('Global Payroll — India TDS Guided Engine (Old & New Regime)', () => {
  it('detects India TDS components strictly scoped to IN', () => {
    expect(isIndiaTdsComponent('IN', 'TDS', 'TDS_EE_IN', 'TDS-IN')).toBe(true);
    expect(isIndiaTdsComponent('IN', 'TDS', null, null)).toBe(true);
    expect(isIndiaTdsComponent('IN', 'BASIC', null, null)).toBe(false);
    expect(isIndiaTdsComponent('AE', 'TDS', 'TDS_EE_IN', 'TDS-IN')).toBe(false);
  });

  it('calculates New Regime progressive slabs, marginal relief & 4% cess for ₹1,10,000/month', () => {
    const doc = createDefaultTdsConfig('FY 2026-27');
    const res = calculateTdsPreview(doc, {
      regime: 'New',
      ageProfile: 'Below60',
      monthlyGross: 110000,
      exemptionsDeductions: 150000, // ignored in New Regime
      previousEmployerIncome: 0,
      previousTds: 0,
      remainingMonths: 12,
    });

    expect(res.annualGross).toBe(1320000);
    expect(res.standardDeduction).toBe(75000);
    expect(res.eligibleDeductions).toBe(0);
    expect(res.taxableAnnualIncome).toBe(1245000);
    expect(res.taxBeforeRebateAndRelief).toBe(66750);
    expect(res.marginalRelief).toBe(21750);
    expect(res.cess).toBe(1800);
    expect(res.totalAnnualTax).toBe(46800);
    expect(res.monthlyTds).toBe(3900);
    expect(res.slabBreakdown).toHaveLength(7);
  });

  it('applies full Sec 87A rebate at ₹12,00,000 taxable income under New Regime', () => {
    const doc = createDefaultTdsConfig('FY 2026-27');
    const res = calculateTdsPreview(doc, {
      regime: 'New',
      ageProfile: 'Below60',
      monthlyGross: 106250,
      exemptionsDeductions: 0,
      previousEmployerIncome: 0,
      previousTds: 0,
      remainingMonths: 12,
    });

    expect(res.taxableAnnualIncome).toBe(1200000);
    expect(res.rebate).toBe(60000);
    expect(res.totalAnnualTax).toBe(0);
    expect(res.monthlyTds).toBe(0);
  });

  it('evaluates Old Regime age profiles independently with Chapter VI-A & HRA deductions', () => {
    const doc = createDefaultTdsConfig('FY 2026-27');
    const common = {
      regime: 'Old' as const,
      monthlyGross: 100000,
      exemptionsDeductions: 150000,
      previousEmployerIncome: 0,
      previousTds: 0,
      remainingMonths: 12,
    };

    const below60 = calculateTdsPreview(doc, { ...common, ageProfile: 'Below60' });
    const senior = calculateTdsPreview(doc, { ...common, ageProfile: 'Senior' });
    const superSenior = calculateTdsPreview(doc, { ...common, ageProfile: 'SuperSenior' });

    expect(below60.taxableAnnualIncome).toBe(1000000);
    expect(below60.totalAnnualTax).toBe(117000);
    expect(senior.totalAnnualTax).toBe(114400);
    expect(superSenior.totalAnnualTax).toBe(104000);
  });

  it('reconciles mid-year joiner previous employer income & TDS over remaining months', () => {
    const doc = createDefaultTdsConfig('FY 2026-27');
    const res = calculateTdsPreview(doc, {
      regime: 'New',
      ageProfile: 'Below60',
      monthlyGross: 110000,
      exemptionsDeductions: 0,
      previousEmployerIncome: 660000,
      previousTds: 28800,
      remainingMonths: 6,
    });

    expect(res.annualGross).toBe(1320000);
    expect(res.totalAnnualTax).toBe(46800);
    expect(res.remainingAnnualLiability).toBe(18000);
    expect(res.monthlyTds).toBe(3000);
  });

  it('compares Old Regime vs New Regime side-by-side accurately', () => {
    const doc = createDefaultTdsConfig('FY 2026-27');
    const comp = compareTdsRegimesPreview(doc, {
      ageProfile: 'Below60',
      monthlyGross: 110000,
      exemptionsDeductions: 150000,
      previousEmployerIncome: 0,
      previousTds: 0,
      remainingMonths: 12,
    });

    expect(comp.newRegime.totalAnnualTax).toBe(46800);
    expect(comp.oldRegime.totalAnnualTax).toBe(154440);
    expect(comp.lowerTaxRegime).toBe('New');
    expect(comp.annualTaxDifference).toBe(107640);

    const highDedComp = compareTdsRegimesPreview(doc, {
      ageProfile: 'Below60',
      monthlyGross: 200000,
      exemptionsDeductions: 900000,
      previousEmployerIncome: 0,
      previousTds: 0,
      remainingMonths: 12,
    });
    expect(highDedComp.oldRegime.totalAnnualTax).toBe(257400);
    expect(highDedComp.newRegime.totalAnnualTax).toBe(292500);
    expect(highDedComp.lowerTaxRegime).toBe('Old');
  });

  it('validates slab overlaps, gaps, invalid rates, and effective dates', () => {
    const doc = createDefaultTdsConfig('FY 2026-27');
    expect(validateTdsConfig(doc, '2026-04-01', '2027-03-31')).toHaveLength(0);
    expect(validateTdsConfig(doc, '2027-04-01', '2026-03-31').length).toBeGreaterThan(0);

    const broken = {
      ...doc,
      newRegime: {
        ...doc.newRegime,
        slabs: [
          { id: '1', min: '0', max: '400000', ratePercent: '0' },
          { id: '2', min: '350000', max: '800000', ratePercent: '5' },
          { id: '3', min: '900000', max: '', ratePercent: '150' },
        ],
      },
    };
    const errors = validateTdsConfig(broken, '2026-04-01', '2027-03-31');
    expect(errors.some((e) => /overlap/i.test(e))).toBe(true);
    expect(errors.some((e) => /gap/i.test(e))).toBe(true);
    expect(errors.some((e) => /0% and 100%/i.test(e))).toBe(true);
  });

  it('never marks any employee category as auto-exempt and builds valid TDS/PT previews & AST', () => {
    expect(INDIA_TDS_EMPLOYEE_CATEGORIES.length).toBeGreaterThanOrEqual(5);
    expect(INDIA_TDS_EMPLOYEE_CATEGORIES.every((c) => c.defaultTaxable)).toBe(true);
    expect(INDIA_TDS_TAXABLE_COMPONENTS.some((c) => c.code === 'HRA')).toBe(true);
    const ast = buildIndiaTdsAst();
    expect(ast.kind).toBe('conditional');
    expect(previewAst(ast)).toContain('Config.TDS.RemainingLiability');
    expect(buildIndiaTdsReadableFormula(createDefaultTdsConfig())).toContain('Monthly TDS');

    const ptState = createDefaultIndiaPtState();
    expect(buildIndiaPtReadableFormula(ptState)).toContain('Half-Year PT');
    expect(getPtExemptThreshold(ptState.slabs)).toBe(21000);
  });
});
