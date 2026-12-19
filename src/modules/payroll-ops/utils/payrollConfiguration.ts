import type { PayrollComponentRow, PayslipDetail, StatutorySetupRow } from '@/services/hrms/payrollSetup';

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

function formulaBaseLabel(code?: string | null): string {
  const value = (code || 'MASTER').trim().toUpperCase();
  if (value === 'MASTER') return 'Master';
  if (value === 'BASIC') return 'Basic';
  if (value === 'GROSS') return 'Gross';
  return code?.trim() || 'Master';
}

export function formulaLabel(row: Pick<PayrollComponentRow, 'formulaType' | 'percentage' | 'percentageOf' | 'defaultAmount'>): string {
  if (row.formulaType === 'PercentOf') {
    return `${row.percentage ?? 0}% of ${formulaBaseLabel(row.percentageOf)}`;
  }
  if (row.formulaType === 'Balance') return `Balance to ${formulaBaseLabel(row.percentageOf)}`;
  if (row.formulaType === 'Statutory') return 'Statutory rule';
  return `Fixed amount - ${inr.format(row.defaultAmount ?? 0)}`;
}

export function formulaTypeBadge(formulaType?: string | null): string {
  if (formulaType === 'PercentOf') return 'Percent';
  if (formulaType === 'Balance') return 'Balance';
  if (formulaType === 'Statutory') return 'Statutory';
  return 'Fixed';
}

export function isEarningType(componentType: string): boolean {
  return componentType === 'Earning' || componentType === 'Reimbursement';
}

export function countsInGross(componentType: string): boolean {
  return isEarningType(componentType);
}

export function applicabilityLabel(applicability?: string | null, count = 0): string {
  const mode = applicability || 'All';
  if (mode === 'All') return 'All employees';
  const noun =
    mode === 'Employees' ? 'employee' : mode === 'Departments' ? 'department' : mode === 'Structures' ? 'structure' : 'group';
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

export const EMPLOYEE_CATEGORY_FALLBACK = [
  { code: 'PERMANENT', name: 'Permanent' },
  { code: 'PROBATION', name: 'Probation' },
  { code: 'CONTRACT', name: 'Contract' },
  { code: 'INTERN', name: 'Intern' },
] as const;

export function categoryOptions(
  lookups?: Array<{ code: string; name: string }> | null,
): Array<{ code: string; name: string }> {
  if (lookups && lookups.length > 0) return lookups;
  return EMPLOYEE_CATEGORY_FALLBACK.map((row) => ({ code: row.code, name: row.name }));
}

export function categoryLabel(
  categoryKeys?: string[] | null,
  lookups?: Array<{ code: string; name: string }> | null,
): string {
  const options = categoryOptions(lookups);
  const keys = (categoryKeys ?? []).filter(Boolean);
  if (keys.length === 0 || keys.length >= options.length) return 'All Employees';
  const names = keys.map((code) => {
    const hit = options.find((row) => row.code.toLowerCase() === code.toLowerCase());
    return hit?.name ?? code;
  });
  return names.join(', ');
}

export function toggleEmployeeCategories(
  current: string[],
  code: string,
  options: Array<{ code: string; name: string }>,
): string[] {
  const allCodes = options.map((row) => row.code);
  const isAll = code.toUpperCase() === 'ALL';
  if (isAll) return [];
  const selected = new Set(current.map((item) => item.toUpperCase()));
  const upper = code.toUpperCase();
  if (selected.has(upper)) selected.delete(upper);
  else selected.add(upper);
  const next = allCodes.filter((item) => selected.has(item.toUpperCase()));
  if (next.length === 0 || next.length === allCodes.length) return [];
  return next;
}

export function isAllEmployeeCategories(categoryKeys?: string[] | null, optionCount: number = EMPLOYEE_CATEGORY_FALLBACK.length): boolean {
  const keys = categoryKeys ?? [];
  return keys.length === 0 || keys.length >= optionCount;
}

export function rateLabel(
  row: Partial<
    Pick<
      StatutorySetupRow,
      'employeeRate' | 'employerRate' | 'fixedAmount' | 'employerFixedAmount' | 'ruleType' | 'contributionType' | 'conditionsJson' | 'bandsCsv'
    >
  >,
): string {
  const type = (row.ruleType || '').toUpperCase();
  // TDS / LWF drawer modes win over leftover Emp/Er % stored from older PF-style defaults.
  if (type === 'TDS' && usesIncomeTaxSlabs(row)) {
    return 'Slab-based';
  }
  if (type === 'LWF') {
    const contribution = (row.contributionType || 'Fixed').toLowerCase();
    if (contribution === 'slab' || Boolean(row.bandsCsv?.trim())) return 'Slab-based';
    if (row.fixedAmount != null) {
      const er = row.employerFixedAmount != null ? ` / Er: ${inr.format(row.employerFixedAmount)}` : '';
      return `Fixed: ${inr.format(row.fixedAmount)}${er}`;
    }
    if (row.employerFixedAmount != null) return `Er: ${inr.format(row.employerFixedAmount)}`;
    if (contribution === 'fixed') return 'Fixed';
  }
  if (type === 'PT') {
    const method = ptCalculationMethod(row.conditionsJson);
    if (method === 'HalfYearlyCumulative') {
      const advance = ptMonthlyAdvance(row.conditionsJson);
      const advanceLabel = advance != null ? `Advance ${inr.format(advance)}` : 'Half-yearly';
      return row.bandsCsv?.trim() ? `Slab-based · ${advanceLabel}` : advanceLabel;
    }
    if (row.bandsCsv?.trim()) return 'Slab-based';
  }
  if (row.employeeRate != null && row.employeeRate > 0) {
    const emp = formatPercent(row.employeeRate);
    const er = row.employerRate != null && row.employerRate > 0 ? ` Er: ${formatPercent(row.employerRate)}` : '';
    return `Emp: ${emp}${er}`;
  }
  if (row.fixedAmount != null) {
    const er = row.employerFixedAmount != null ? ` / Er: ${inr.format(row.employerFixedAmount)}` : '';
    return `Fixed: ${inr.format(row.fixedAmount)}${er}`;
  }
  if (type === 'TDS') return 'Slab-based';
  if (type === 'PT' && row.bandsCsv?.trim()) return 'Slab-based';
  return '—';
}

/** Wage ceiling for the configuration table — hide PF leftover ceilings on slab TDS. */
export function wageCeilingLabel(row: Pick<StatutorySetupRow, 'maxSalary' | 'ruleType' | 'contributionType' | 'conditionsJson' | 'bandsCsv'>): string {
  if ((row.ruleType || '').toUpperCase() === 'TDS' && usesIncomeTaxSlabs(row)) return '—';
  if (row.maxSalary == null) return '—';
  return `₹${row.maxSalary.toLocaleString('en-IN')}`;
}

/** True when TDS should calculate from annual income-tax slabs (default). */
export function usesIncomeTaxSlabs(
  row: Partial<
    Pick<StatutorySetupRow, 'ruleType' | 'contributionType' | 'conditionsJson' | 'bandsCsv'>
  >,
): boolean {
  if ((row.ruleType || '').toUpperCase() !== 'TDS') return false;
  const contribution = (row.contributionType || '').toLowerCase();
  if (contribution === 'fixed' || contribution === 'percent') return false;
  if (contribution === 'slab') return true;
  if (row.bandsCsv?.trim()) return true;
  if (!row.conditionsJson?.trim()) return true;
  try {
    const conditions = JSON.parse(row.conditionsJson) as { useAnnualSlabs?: boolean; calculationMode?: string };
    if ((conditions.calculationMode || '').toLowerCase() === 'monthly') return false;
    if ((conditions.calculationMode || '').toLowerCase() === 'yearly') return true;
    return conditions.useAnnualSlabs !== false;
  } catch {
    return true;
  }
}

function formatPercent(rate: number): string {
  const percent = rate * 100;
  const text = Number.isInteger(percent) ? String(percent) : percent.toFixed(2).replace(/\.?0+$/, '');
  return `${text}%`;
}

export function wageBaseLabel(wageBaseType?: string | null, ruleType?: string | null): string {
  const key = (wageBaseType || '').toLowerCase();
  if (key === 'pfeligible') return 'PF eligible earnings';
  if (key === 'esieligible') return 'ESI eligible earnings';
  if (key === 'pteligible') return 'PT eligible salary';
  if (key === 'lwfeligible') return 'LWF eligible earnings';
  if (key === 'taxable') return 'Annual taxable income';
  if (key === 'gross') return 'Gross salary';
  if (key === 'basic') return 'Basic only';
  if (key === 'selected') return 'Selected components';
  if (key === 'master') return 'Master salary';
  const type = (ruleType || '').toUpperCase();
  if (type === 'PF') return 'PF eligible earnings';
  if (type === 'ESI') return 'ESI eligible earnings';
  if (type === 'PT') return 'PT eligible salary';
  if (type === 'LWF') return 'LWF eligible earnings';
  if (type === 'TDS') return 'Annual taxable income';
  return 'Configured wage base';
}

export function ruleCondition(
  row: Pick<StatutorySetupRow, 'ruleType' | 'maxSalary' | 'notes' | 'deductionMonths' | 'conditionsJson' | 'state' | 'bandsCsv'>,
): string {
  const type = row.ruleType.toUpperCase();
  if (type === 'PF' && row.maxSalary != null) return `Wage ceiling ${inr.format(row.maxSalary)}`;
  if (type === 'ESI' && row.maxSalary != null) return `Gross ≤ ${inr.format(row.maxSalary)}`;
  if (type === 'PT') return ptScheduleLabel(row);
  if (type === 'TDS') return row.notes?.trim() || 'Fixed amount';
  return row.notes?.trim() || '—';
}

function ptCalculationMethod(conditionsJson?: string | null): string {
  if (!conditionsJson?.trim()) return 'FixedOrBands';
  try {
    const conditions = JSON.parse(conditionsJson) as { calculationMethod?: string };
    return conditions.calculationMethod || 'FixedOrBands';
  } catch {
    return 'FixedOrBands';
  }
}

function ptMonthlyAdvance(conditionsJson?: string | null): number | null {
  if (!conditionsJson?.trim()) return null;
  try {
    const conditions = JSON.parse(conditionsJson) as { monthlyAdvanceAmount?: number | null };
    return conditions.monthlyAdvanceAmount ?? null;
  } catch {
    return null;
  }
}

function monthNames(csv?: string | null): string {
  if (!csv?.trim()) return '';
  const names = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return csv
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((m) => m >= 1 && m <= 12)
    .map((m) => names[m])
    .join(', ');
}

/** Human-readable PT schedule from configured policy — never hardcodes March & September. */
export function ptScheduleLabel(
  row: Pick<StatutorySetupRow, 'deductionMonths' | 'conditionsJson' | 'state' | 'bandsCsv'>,
): string {
  const parts: string[] = [];
  const method = ptCalculationMethod(row.conditionsJson);
  if (method === 'HalfYearlyCumulative') {
    parts.push('Half-yearly cumulative');
    const advance = ptMonthlyAdvance(row.conditionsJson);
    if (advance != null) parts.push(`Monthly advance ${inr.format(advance)}`);
    try {
      const conditions = JSON.parse(row.conditionsJson || '{}') as {
        finalAdjustmentMonths?: string;
        salaryBasis?: string;
      };
      const finals = monthNames(conditions.finalAdjustmentMonths);
      if (finals) parts.push(`Final adjustment: ${finals}`);
      if (conditions.salaryBasis === 'CumulativeEarnedGross') parts.push('Cumulative earned gross');
    } catch {
      /* ignore */
    }
  } else if (row.deductionMonths?.trim()) {
    parts.push(monthNames(row.deductionMonths) || row.deductionMonths);
  }
  if (row.bandsCsv?.trim()) parts.push('Slab-based');
  if (row.state?.trim()) parts.push(row.state.trim().toUpperCase());
  return parts.length > 0 ? parts.join(' · ') : 'Configured PT schedule';
}

export function percentToFraction(percent: number): number {
  return Math.round(percent * 10000) / 1000000;
}

export function payslipLookError(form: {
  brand: string;
  address: string;
  phone: string;
  footer: string;
  details: PayslipDetail[];
}): string | null {
  if (form.brand.trim().length > 120) return 'Company name can be at most 120 characters.';
  if (form.address.trim().length > 500) return 'Address can be at most 500 characters.';
  if (form.phone.trim().length > 80) return 'Phone can be at most 80 characters.';
  if (form.footer.trim().length > 240) return 'Footer can be at most 240 characters.';
  if (form.details.length > 12) return 'You can add up to 12 details.';
  const labels = new Set<string>();
  for (const row of form.details) {
    const label = row.label.trim();
    if (!label) return 'Enter a label for each detail.';
    if (label.length > 60) return 'A detail label can be at most 60 characters.';
    if (row.value.trim().length > 200) return 'A detail value can be at most 200 characters.';
    const key = label.toLowerCase();
    if (labels.has(key)) return 'Detail labels must be unique.';
    labels.add(key);
  }
  return null;
}
