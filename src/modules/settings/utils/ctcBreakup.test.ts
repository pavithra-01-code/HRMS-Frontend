import { describe, expect, it } from 'vitest';

import {
  annualTaxNewRegime,
  ctcBreakup,
  professionalTax,
  type BreakupRules,
  type CtcBreakup,
} from './ctcBreakup';

const KARNATAKA = [
  { from: 0, to: 25_000, amount: 0 },
  { from: 25_001, amount: 200 },
];

const rules = (overrides: Partial<BreakupRules> = {}): BreakupRules => ({
  basicPercentOfCtc: 40,
  hraPercentOfBasic: 50,
  pfMode: 'CAPPED',
  pf: { enabled: true, employeeRate: 12, employerRate: 12, wageCeiling: 15_000 },
  esi: { enabled: true, employeeRate: 0.75, employerRate: 3.25, wageCeiling: 21_000 },
  ptSlabs: KARNATAKA,
  standardDeduction: 75_000,
  ...overrides,
});

const amount = (rows: CtcBreakup['earnings'], code: string) =>
  rows.find((item) => item.code === code)?.monthly ?? 0;

describe('annualTaxNewRegime', () => {
  it('is nil up to the rebate limit after the standard deduction', () => {
    expect(annualTaxNewRegime(1_275_000, 75_000)).toBe(0);
  });

  it('applies the slabs and cess above it', () => {
    expect(annualTaxNewRegime(2_978_400, 75_000)).toBe(469_061);
  });
});

describe('professionalTax', () => {
  it('picks the slab for the monthly gross', () => {
    expect(professionalTax(25_000, KARNATAKA)).toBe(0);
    expect(professionalTax(25_001, KARNATAKA)).toBe(200);
    expect(professionalTax(50_000, [])).toBe(0);
  });
});

describe('ctcBreakup', () => {
  it('splits ₹12 lakh with PF on the capped wage', () => {
    const breakup = ctcBreakup(1_200_000, rules());
    expect(breakup.monthlyCtc).toBe(100_000);
    expect(amount(breakup.earnings, 'BASIC')).toBe(40_000);
    expect(amount(breakup.earnings, 'HRA')).toBe(20_000);
    expect(amount(breakup.earnings, 'SPECIAL')).toBe(38_200);
    expect(breakup.gross).toBe(98_200);
    expect(amount(breakup.deductions, 'PF')).toBe(1_800);
    expect(amount(breakup.deductions, 'PT')).toBe(200);
    expect(amount(breakup.deductions, 'TDS')).toBe(0);
    expect(breakup.net).toBe(96_200);
    expect(breakup.gross + breakup.employerTotal).toBe(breakup.monthlyCtc);
  });

  it('adds ESI under the wage ceiling', () => {
    const breakup = ctcBreakup(240_000, rules());
    expect(breakup.gross).toBe(19_040);
    expect(amount(breakup.deductions, 'ESI')).toBe(143);
    expect(amount(breakup.deductions, 'PT')).toBe(0);
    expect(amount(breakup.employer, 'EESI')).toBe(619);
    expect(breakup.net).toBe(17_937);
  });

  it('deducts TDS for higher salaries and PF on actual Basic when chosen', () => {
    expect(amount(ctcBreakup(3_000_000, rules()).deductions, 'TDS')).toBe(39_088);
    const actual = ctcBreakup(3_000_000, rules({ pfMode: 'ACTUAL' }));
    expect(amount(actual.deductions, 'PF')).toBe(12_000);
    expect(amount(actual.employer, 'EPF')).toBe(12_000);
    expect(actual.gross).toBe(238_000);
  });

  it('drops statutory rows that are switched off', () => {
    const breakup = ctcBreakup(
      240_000,
      rules({
        pf: { enabled: false, employeeRate: 12, employerRate: 12, wageCeiling: 15_000 },
        esi: { enabled: false, employeeRate: 0.75, employerRate: 3.25, wageCeiling: 21_000 },
      }),
    );
    expect(breakup.deductions).toEqual([]);
    expect(breakup.employer).toEqual([]);
    expect(breakup.gross).toBe(20_000);
  });
});
