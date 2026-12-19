import { MONTHS_PER_YEAR, type PfMode } from '../constants/payroll.constants';
import type { PtSlab, StatutorySettings } from '../types/payroll.types';

const PERCENT = 100;

/** New tax regime (FY 2025–26 onwards): rebate under section 87A up to this taxable income. */
const REBATE_LIMIT = 1_200_000;
const CESS_RATE = 0.04;
const NEW_REGIME_SLABS: readonly { upTo: number; rate: number }[] = [
  { upTo: 400_000, rate: 0 },
  { upTo: 800_000, rate: 0.05 },
  { upTo: 1_200_000, rate: 0.1 },
  { upTo: 1_600_000, rate: 0.15 },
  { upTo: 2_000_000, rate: 0.2 },
  { upTo: 2_400_000, rate: 0.25 },
  { upTo: Infinity, rate: 0.3 },
];

export interface BreakupRules {
  basicPercentOfCtc: number;
  hraPercentOfBasic: number;
  pfMode: PfMode;
  pf: Pick<StatutorySettings['pf'], 'enabled' | 'employeeRate' | 'employerRate' | 'wageCeiling'>;
  esi: StatutorySettings['esi'];
  /** Empty when professional tax does not apply. */
  ptSlabs: readonly PtSlab[];
  standardDeduction: number;
}

export interface BreakupRow {
  code: string;
  label: string;
  monthly: number;
  annual: number;
}

export interface CtcBreakup {
  monthlyCtc: number;
  earnings: BreakupRow[];
  deductions: BreakupRow[];
  employer: BreakupRow[];
  gross: number;
  totalDeductions: number;
  net: number;
  employerTotal: number;
}

/** Annual income tax under the new regime, after the standard deduction, rebate and cess. */
export function annualTaxNewRegime(annualGross: number, standardDeduction: number): number {
  const taxable = Math.max(0, annualGross - standardDeduction);
  if (taxable <= REBATE_LIMIT) return 0;
  let tax = 0;
  let lower = 0;
  for (const slab of NEW_REGIME_SLABS) {
    if (taxable > lower) tax += (Math.min(taxable, slab.upTo) - lower) * slab.rate;
    lower = slab.upTo;
  }
  return Math.round(tax * (1 + CESS_RATE));
}

/** Monthly professional tax for a monthly gross under a state's slabs. */
export function professionalTax(monthlyGross: number, slabs: readonly PtSlab[]): number {
  return (
    slabs.find(
      (slab) => monthlyGross >= slab.from && (slab.to === undefined || monthlyGross <= slab.to),
    )?.amount ?? 0
  );
}

const row = (code: string, label: string, monthly: number): BreakupRow => ({
  code,
  label,
  monthly,
  annual: monthly * MONTHS_PER_YEAR,
});

const total = (rows: readonly BreakupRow[]) => rows.reduce((sum, item) => sum + item.monthly, 0);

/**
 * Monthly salary for an annual CTC: Basic is a share of CTC, HRA a share of Basic, employer PF
 * comes out of CTC and the special allowance balances the rest.
 */
export function ctcBreakup(annualCtc: number, rules: BreakupRules): CtcBreakup {
  const monthlyCtc = Math.max(0, annualCtc) / MONTHS_PER_YEAR;
  const fullBasic = (monthlyCtc * rules.basicPercentOfCtc) / PERCENT;
  const pfWage = (basic: number) =>
    rules.pfMode === 'CAPPED' ? Math.min(basic, rules.pf.wageCeiling) : basic;
  const employerPf = rules.pf.enabled
    ? Math.round((pfWage(fullBasic) * rules.pf.employerRate) / PERCENT)
    : 0;
  const fullGross = monthlyCtc - employerPf;

  const basic = Math.round(fullBasic);
  const hra = Math.round((fullBasic * rules.hraPercentOfBasic) / PERCENT);
  const special = Math.max(0, Math.round(fullGross) - basic - hra);
  const earnings = [
    row('BASIC', 'Basic', basic),
    row('HRA', 'House rent allowance', hra),
    row('SPECIAL', 'Special allowance', special),
  ];
  const gross = total(earnings);

  const esiApplies = rules.esi.enabled && gross > 0 && gross <= rules.esi.wageCeiling;
  const deductions = [
    row(
      'PF',
      'Provident fund',
      rules.pf.enabled ? Math.round((pfWage(basic) * rules.pf.employeeRate) / PERCENT) : 0,
    ),
    row('ESI', 'ESI', esiApplies ? Math.ceil((gross * rules.esi.employeeRate) / PERCENT) : 0),
    row('PT', 'Professional tax', professionalTax(gross, rules.ptSlabs)),
    row(
      'TDS',
      'Income tax (TDS)',
      Math.round(
        annualTaxNewRegime(fullGross * MONTHS_PER_YEAR, rules.standardDeduction) / MONTHS_PER_YEAR,
      ),
    ),
  ].filter((item) => item.monthly > 0);
  const employer = [
    row('EPF', 'Employer PF', employerPf),
    row(
      'EESI',
      'Employer ESI',
      esiApplies ? Math.ceil((gross * rules.esi.employerRate) / PERCENT) : 0,
    ),
  ].filter((item) => item.monthly > 0);

  const totalDeductions = total(deductions);
  return {
    monthlyCtc: Math.round(monthlyCtc),
    earnings,
    deductions,
    employer,
    gross,
    totalDeductions,
    net: gross - totalDeductions,
    employerTotal: total(employer),
  };
}
