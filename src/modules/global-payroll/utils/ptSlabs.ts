/** Greater Chennai Corporation half-yearly PT slabs (configurable via Statutory Rules). */
export type PtSlabRow = {
  id: string;
  min: string;
  max: string; // empty = open-ended (above)
  amount: string;
  label?: string;
};

export const GREATER_CHENNAI_PT_SLABS: PtSlabRow[] = [
  { id: 'pt-1', min: '0', max: '21000', amount: '0', label: 'Up to ₹21,000' },
  { id: 'pt-2', min: '21001', max: '30000', amount: '180', label: '₹21,001–₹30,000' },
  { id: 'pt-3', min: '30001', max: '45000', amount: '425', label: '₹30,001–₹45,000' },
  { id: 'pt-4', min: '45001', max: '60000', amount: '930', label: '₹45,001–₹60,000' },
  { id: 'pt-5', min: '60001', max: '75000', amount: '1025', label: '₹60,001–₹75,000' },
  { id: 'pt-6', min: '75001', max: '', amount: '1250', label: 'Above ₹75,000' },
];

export const PT_HALF_YEARLY_DEFAULTS = {
  calculationMethod: 'HalfYearlyCumulative',
  assessmentPeriod1: '4-9',
  assessmentPeriod2: '10-3',
  distributionMethod: 'FloorLiabilityDividedBySix',
  salaryBasis: 'CumulativeEarnedGross',
  adjustmentMethod: 'FinalReconciliation',
  enableSalaryChangeRecalculation: true,
  allowOverpaymentAdjustment: true,
} as const;

function newId() {
  return `pt-${Math.random().toString(36).slice(2, 10)}`;
}

function toNum(value: string): number | null {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function cloneDefaultPtSlabs(): PtSlabRow[] {
  return GREATER_CHENNAI_PT_SLABS.map((row) => ({ ...row, id: newId() }));
}

export function emptyPtSlabRow(): PtSlabRow {
  return { id: newId(), min: '', max: '', amount: '' };
}

export function parsePtSlabsJson(slabsJson?: string | null): PtSlabRow[] {
  if (!slabsJson?.trim()) return [];
  try {
    const parsed = JSON.parse(slabsJson) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((raw, index) => {
      const row = raw as Record<string, unknown>;
      const min =
        row.min == null || row.min === ''
          ? '0'
          : String(row.min);
      const max = row.max == null || row.max === '' ? '' : String(row.max);
      const amount = row.amount == null || row.amount === '' ? '0' : String(row.amount);
      return {
        id: `loaded-${index}`,
        min,
        max,
        amount,
        label: typeof row.label === 'string' ? row.label : undefined,
      };
    });
  } catch {
    return [];
  }
}

export function serializePtSlabsJson(rows: PtSlabRow[]): string {
  const payload = rows.map((row) => {
    const min = toNum(row.min) ?? 0;
    const max = toNum(row.max);
    const amount = toNum(row.amount) ?? 0;
    return {
      min,
      max,
      amount,
      ...(row.label ? { label: row.label } : {}),
    };
  });
  return JSON.stringify(payload);
}

export function resolvePtLiability(rows: PtSlabRow[], halfYearlyWage: number): number {
  const wage = Math.max(0, halfYearlyWage);
  for (const row of rows) {
    const min = toNum(row.min) ?? 0;
    const max = toNum(row.max);
    const amount = toNum(row.amount) ?? 0;
    if (wage < min) continue;
    if (max != null && wage > max) continue;
    return amount;
  }
  return 0;
}

/** Reporting accrual: HalfYearlyPT / 6 (e.g. 1250 → 208.33). */
export function monthlyPtAccrual(halfYearlyLiability: number): number {
  if (halfYearlyLiability <= 0) return 0;
  return halfYearlyLiability / 6;
}

/** Payroll installment base: FLOOR(HalfYearlyPT / 6) (e.g. 1250 → 208). */
export function monthlyPtFloorInstallment(halfYearlyLiability: number): number {
  if (halfYearlyLiability <= 0) return 0;
  return Math.floor(halfYearlyLiability / 6);
}

export function isPtRuleType(ruleType: string, code?: string): boolean {
  const type = ruleType.trim().toUpperCase();
  const c = (code ?? '').trim().toUpperCase();
  return type === 'PT' || c.includes('PT');
}

export function mergePtHalfYearlyRatesJson(existingRatesJson?: string | null): string {
  let base: Record<string, unknown> = {};
  if (existingRatesJson?.trim()) {
    try {
      const parsed = JSON.parse(existingRatesJson) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        base = { ...(parsed as Record<string, unknown>) };
      }
    } catch {
      base = {};
    }
  }
  return JSON.stringify({
    ...base,
    ...PT_HALF_YEARLY_DEFAULTS,
  });
}

export function formatSlabRange(row: PtSlabRow): string {
  if (row.label) return row.label;
  const min = toNum(row.min) ?? 0;
  const max = toNum(row.max);
  if (max == null) return `Above ₹${min.toLocaleString('en-IN')}`;
  if (min <= 0) return `Up to ₹${max.toLocaleString('en-IN')}`;
  return `₹${min.toLocaleString('en-IN')}–₹${max.toLocaleString('en-IN')}`;
}

export type PtDeductionStrategy = 'FloorInstallments' | 'FullInDesignatedMonth';
export type PtWageBasis = 'EmployeeGross' | 'SelectedComponents';

export interface IndiaPtGuidedState {
  wageBasis: PtWageBasis;
  wageComponents: string[];
  slabs: PtSlabRow[];
  period1: string;
  period2: string;
  deductionStrategy: PtDeductionStrategy;
  designatedMonth: number; // 1..6
  preventDuplicateInHalfYear: boolean;
}

export function isIndiaPtComponent(
  componentCode?: string | null,
  formulaCode?: string | null,
  countryCode?: string | null,
): boolean {
  const cc = (countryCode ?? '').trim().toUpperCase();
  if (cc && cc !== 'IN') return false;
  const c = (componentCode ?? '').trim().toUpperCase();
  const f = (formulaCode ?? '').trim().toUpperCase();
  return (
    c === 'PT' ||
    c === 'PT-TN' ||
    f === 'PT-TN' ||
    f === 'PT_EE_TN' ||
    f === 'IN_PT'
  );
}

export function createDefaultIndiaPtState(): IndiaPtGuidedState {
  return {
    wageBasis: 'EmployeeGross',
    wageComponents: ['Component.BASIC', 'Component.HRA', 'Component.SPECIAL'],
    slabs: cloneDefaultPtSlabs(),
    period1: 'Apr–Sep',
    period2: 'Oct–Mar',
    deductionStrategy: 'FloorInstallments',
    designatedMonth: 6,
    preventDuplicateInHalfYear: true,
  };
}

export function serializeIndiaPtRatesJson(state: IndiaPtGuidedState): string {
  return JSON.stringify({
    ...PT_HALF_YEARLY_DEFAULTS,
    salaryBasis: state.wageBasis === 'EmployeeGross' ? 'EmployeeGross' : 'SelectedComponents',
    wageComponents: state.wageComponents,
    assessmentPeriod1: state.period1,
    assessmentPeriod2: state.period2,
    deductionStrategy: state.deductionStrategy,
    designatedMonth: state.designatedMonth,
    preventDuplicateInHalfYear: state.preventDuplicateInHalfYear,
  });
}

export function matchPtSlab(rows: PtSlabRow[], wage: number): PtSlabRow | null {
  const safeWage = Math.max(0, wage);
  for (const row of rows) {
    const min = toNum(row.min) ?? 0;
    const max = toNum(row.max);
    if (safeWage < min) continue;
    if (max != null && safeWage > max) continue;
    return row;
  }
  return null;
}

export function validatePtSlabs(rows: PtSlabRow[]): string[] {
  const errors: string[] = [];
  if (rows.length === 0) {
    errors.push('At least one PT slab band must be configured.');
    return errors;
  }
  const parsed = rows.map((row, idx) => ({
    idx: idx + 1,
    min: toNum(row.min),
    max: toNum(row.max),
    amount: toNum(row.amount),
  }));

  for (const r of parsed) {
    if (r.min == null || r.min < 0) {
      errors.push(`Band #${r.idx}: Min wage must be a non-negative number.`);
    }
    if (r.max != null && r.min != null && r.max < r.min) {
      errors.push(`Band #${r.idx}: Max wage (${r.max}) cannot be less than Min wage (${r.min}).`);
    }
    if (r.amount == null || r.amount < 0) {
      errors.push(`Band #${r.idx}: PT amount must be a non-negative number.`);
    }
  }

  const sorted = [...parsed]
    .filter((r) => r.min != null)
    .sort((a, b) => (a.min ?? 0) - (b.min ?? 0));

  for (let i = 0; i < sorted.length - 1; i++) {
    const curr = sorted[i]!;
    const next = sorted[i + 1]!;
    if (curr.max == null) {
      errors.push(`Band #${curr.idx}: Only the highest slab band can be open-ended (blank Max).`);
    } else if (next.min != null && next.min <= curr.max) {
      errors.push(
        `Overlapping slab range between Band #${curr.idx} (max ${curr.max}) and Band #${next.idx} (min ${next.min}).`,
      );
    } else if (next.min != null && next.min > curr.max + 1) {
      errors.push(
        `Missing wage range gap between Band #${curr.idx} (max ${curr.max}) and Band #${next.idx} (min ${next.min}).`,
      );
    }
  }

  return errors;
}

export interface IndiaPtBreakdown {
  basic: number;
  hra: number;
  special: number;
  totalPtWage: number;
  matchedSlabLabel: string;
  halfYearLiability: number;
  monthlyAccrual: number;
  deductionStrategyLabel: string;
  payrollMonthIndex: number;
  installmentSummary: string;
  amountDeducted: number;
  alreadyPaidBefore: number;
  paidAfter: number;
  remainingBalance: number;
  status: 'Pending' | 'Partially Paid' | 'Paid';
  duplicateBlocked: boolean;
}

export function computeIndiaPtBreakdown(
  state: IndiaPtGuidedState,
  opts: {
    gross?: number;
    basic: number;
    hra: number;
    special: number;
    monthIndex: number; // 1..6
    alreadyPaid?: number;
    isDuplicateMonth?: boolean;
  },
): IndiaPtBreakdown {
  const basic = Math.max(0, opts.basic);
  const hra = Math.max(0, opts.hra);
  const special = Math.max(0, opts.special);
  const totalPtWage =
    state.wageBasis === 'EmployeeGross' && opts.gross != null
      ? Math.max(0, opts.gross)
      : basic + hra + special;
  const monthIndex = Math.max(1, Math.min(6, Math.round(opts.monthIndex || 1)));
  const alreadyPaidBefore = Math.max(0, opts.alreadyPaid ?? 0);

  const matched = matchPtSlab(state.slabs, totalPtWage);
  const halfYearLiability = matched ? Math.max(0, toNum(matched.amount) ?? 0) : 0;
  const matchedSlabLabel = matched ? formatSlabRange(matched) : 'No matching slab';
  const monthlyAccrual = Number(monthlyPtAccrual(halfYearLiability).toFixed(2));
  const floorBase = monthlyPtFloorInstallment(halfYearLiability);
  const month6Remainder = Math.max(0, halfYearLiability - floorBase * 5);

  const duplicateBlocked = Boolean(state.preventDuplicateInHalfYear && opts.isDuplicateMonth);

  let rawDeduction = 0;
  let installmentSummary = '';
  let deductionStrategyLabel = '';

  if (state.deductionStrategy === 'FullInDesignatedMonth') {
    deductionStrategyLabel = `Full Liability in Month ${state.designatedMonth}`;
    installmentSummary = `₹${halfYearLiability.toLocaleString('en-IN')} collected in Month ${state.designatedMonth}`;
    rawDeduction = monthIndex === state.designatedMonth ? halfYearLiability : 0;
  } else {
    deductionStrategyLabel = 'Floor Installments (5 × Floor + Month 6 Remainder)';
    installmentSummary =
      halfYearLiability > 0
        ? `₹${floorBase.toLocaleString('en-IN')} × 5 + ₹${month6Remainder.toLocaleString('en-IN')} in month 6 = ₹${halfYearLiability.toLocaleString('en-IN')}`
        : '₹0 (Exempt slab)';
    rawDeduction = monthIndex === 6 ? month6Remainder : floorBase;
  }

  const remainingBefore = Math.max(0, halfYearLiability - alreadyPaidBefore);
  const amountDeducted = duplicateBlocked ? 0 : Math.min(rawDeduction, remainingBefore);
  const paidAfter = Math.min(halfYearLiability, alreadyPaidBefore + amountDeducted);
  const remainingBalance = Math.max(0, halfYearLiability - paidAfter);

  const status: IndiaPtBreakdown['status'] =
    halfYearLiability === 0 || remainingBalance === 0
      ? 'Paid'
      : paidAfter > 0
        ? 'Partially Paid'
        : 'Pending';

  return {
    basic,
    hra,
    special,
    totalPtWage,
    matchedSlabLabel,
    halfYearLiability,
    monthlyAccrual,
    deductionStrategyLabel,
    payrollMonthIndex: monthIndex,
    installmentSummary,
    amountDeducted,
    alreadyPaidBefore,
    paidAfter,
    remainingBalance,
    status,
    duplicateBlocked,
  };
}

/**
 * Builds a dynamic, sandboxed AST from the configured PT Wage components and PT Slab table.
 * Evaluates dynamically for any PT wage on the backend AST evaluator.
 */
export function buildIndiaPtAst(
  state: IndiaPtGuidedState,
  monthIndex = 1,
): import('@/services/hrms/globalPayroll').FormulaAstNode {
  let wageExpr: import('@/services/hrms/globalPayroll').FormulaAstNode;
  if (state.wageBasis === 'EmployeeGross') {
    wageExpr = { kind: 'variable', name: 'Salary.Gross' };
  } else {
    const parts =
      state.wageComponents.length > 0
        ? state.wageComponents
        : ['Component.BASIC', 'Component.HRA', 'Component.SPECIAL'];
    wageExpr = { kind: 'variable', name: parts[0]! };
    for (let i = 1; i < parts.length; i++) {
      wageExpr = {
        kind: 'binary',
        operator: '+',
        left: wageExpr,
        right: { kind: 'variable', name: parts[i]! },
      };
    }
  }

  const sortedSlabs = [...state.slabs]
    .map((s) => ({
      min: toNum(s.min) ?? 0,
      max: toNum(s.max),
      amount: Math.max(0, toNum(s.amount) ?? 0),
    }))
    .sort((a, b) => a.min - b.min);

  const deductionForLiability = (liability: number): number => {
    if (liability <= 0) return 0;
    if (state.deductionStrategy === 'FullInDesignatedMonth') {
      return monthIndex === state.designatedMonth ? liability : 0;
    }
    const floorBase = Math.floor(liability / 6);
    return monthIndex === 6 ? Math.max(0, liability - floorBase * 5) : floorBase;
  };

  let chain: import('@/services/hrms/globalPayroll').FormulaAstNode = {
    kind: 'literal',
    number: 0,
  };

  for (let i = sortedSlabs.length - 1; i >= 0; i--) {
    const slab = sortedSlabs[i]!;
    const dedAmt = deductionForLiability(slab.amount);
    if (slab.max == null) {
      chain = {
        kind: 'conditional',
        condition: {
          kind: 'binary',
          operator: '>=',
          left: wageExpr,
          right: { kind: 'literal', number: slab.min },
        },
        then: { kind: 'literal', number: dedAmt },
        else: chain,
      };
    } else {
      chain = {
        kind: 'conditional',
        condition: {
          kind: 'binary',
          operator: '<=',
          left: wageExpr,
          right: { kind: 'literal', number: slab.max },
        },
        then: { kind: 'literal', number: dedAmt },
        else: chain,
      };
    }
  }

  return chain;
}

export function buildIndiaPtReadableFormula(state: IndiaPtGuidedState): string {
  const wageLabel =
    state.wageBasis === 'EmployeeGross'
      ? 'Employee Gross Salary'
      : state.wageComponents.map((c) => c.replace(/^Component\./, '')).join(' + ') || 'Gross';
  const strategyLabel =
    state.deductionStrategy === 'FullInDesignatedMonth'
      ? `Full Half-Year PT Liability in Month ${state.designatedMonth}`
      : 'Floor(Half-Year PT ÷ 6) in Months 1–5, Remaining Balance in Month 6';
  return `PT Wage = ${wageLabel} | Half-Year PT = Match Slab(PT Wage × 6) | Monthly Deduction = ${strategyLabel}`;
}

export function getPtExemptThreshold(slabs: PtSlabRow[]): number {
  const zeroSlab = slabs.find((s) => Number(s.amount) === 0);
  if (!zeroSlab || !zeroSlab.max.trim()) return 0;
  const maxVal = Number(zeroSlab.max);
  return Number.isFinite(maxVal) ? maxVal : 0;
}
