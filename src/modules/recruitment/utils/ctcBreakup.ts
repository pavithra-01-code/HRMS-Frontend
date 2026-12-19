import { CTC_RULES } from '../constants/recruitment.constants';

const MONTHS = 12;

export type CtcComponentKey = 'BASIC' | 'HRA' | 'SPECIAL' | 'EMPLOYER_PF' | 'GRATUITY' | 'VARIABLE';

export interface CtcComponent {
  key: CtcComponentKey;
  label: string;
  annual: number;
  monthly: number;
}

export interface CtcBreakup {
  /** Paid every month. */
  earnings: CtcComponent[];
  /** Part of CTC but not paid in hand. */
  benefits: CtcComponent[];
  variable?: CtcComponent;
  grossMonthly: number;
  total: number;
}

const percent = (amount: number, pct: number) => Math.round((amount * pct) / 100);

const component = (key: CtcComponentKey, label: string, annual: number): CtcComponent => ({
  key,
  label,
  annual,
  monthly: Math.round(annual / MONTHS),
});

/**
 * Splits an annual CTC into a salary structure. Special allowance absorbs rounding so the
 * components always add up to the CTC exactly.
 */
export function computeCtcBreakup(ctc: number, variablePct: number): CtcBreakup {
  const variable = percent(ctc, variablePct);
  const fixed = ctc - variable;
  const basic = percent(fixed, CTC_RULES.basicPctOfFixed);
  const hra = percent(basic, CTC_RULES.hraPctOfBasic);
  const pfWage = Math.min(basic, CTC_RULES.pfWageCeilingMonthly * MONTHS);
  const employerPf = percent(pfWage, CTC_RULES.employerPfPct);
  const gratuity = percent(basic, CTC_RULES.gratuityPctOfBasic);
  const special = Math.max(0, fixed - basic - hra - employerPf - gratuity);

  const earnings = [
    component('BASIC', 'Basic salary', basic),
    component('HRA', 'House rent allowance', hra),
    component('SPECIAL', 'Special allowance', special),
  ];
  return {
    earnings,
    benefits: [
      component('EMPLOYER_PF', 'Employer PF contribution', employerPf),
      component('GRATUITY', 'Gratuity', gratuity),
    ],
    variable: variable > 0 ? component('VARIABLE', 'Performance bonus', variable) : undefined,
    grossMonthly: Math.round((basic + hra + special) / MONTHS),
    total: basic + hra + special + employerPf + gratuity + variable,
  };
}
