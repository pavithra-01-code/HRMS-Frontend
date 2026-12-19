import type {
  GlobalPayrollComponentListItem,
  GlobalPayrollFormulaListItem,
} from '@/services/hrms/globalPayroll';

import { defaultFormulaReferenceForDeduction } from './uaeDeductionConfig';
import { isDamageRecoveryComponent } from './uaeDamageRecoveryConfig';
import {
  defaultFormulaCodeForFixedEarning,
  isUaeFixedEarningComponent,
} from './uaeFixedEarningsConfig';
import {
  defaultFormulaCodeForVariableEarning,
  isUaeVariableEarningComponent,
} from './uaeVariableEarningsConfig';

export interface FormulaCatalogueRow {
  rowKey: string;
  component: GlobalPayrollComponentListItem | null;
  formula: GlobalPayrollFormulaListItem | null;
  name: string;
  componentCode: string;
  category: string;
  calculationType: string;
  formulaCode: string;
  versionLabel: string;
  status: 'Active' | 'Published' | 'Draft' | 'Inactive';
  rawStatus: string;
  isPublished: boolean;
  isActive: boolean;
  isDeduction: boolean;
}

export interface FormulaCatalogueStats {
  total: number;
  published: number;
  draft: number;
}

export type CatalogueSortField =
  | 'name'
  | 'category'
  | 'calculationType'
  | 'formulaCode'
  | 'status';

export type CatalogueSortDir = 'asc' | 'desc';

export function normalizeCategoryLabel(raw?: string | null): string {
  const value = (raw ?? '').trim();
  if (!value) return 'Employee Deductions';
  const lower = value.toLowerCase();
  if (
    lower === 'deduction' ||
    lower === 'deductions' ||
    lower === 'employee deduction' ||
    lower === 'employee deductions'
  ) {
    return 'Employee Deductions';
  }
  if (lower === 'fixed earning' || lower === 'fixed earnings') return 'Fixed Earnings';
  if (lower === 'variable earning' || lower === 'variable earnings') return 'Variable Earnings';
  if (lower === 'earning' || lower === 'earnings') return 'Earnings';
  if (lower.includes('employer')) return 'Employer Contributions';
  if (lower.includes('statutory')) return 'Statutory';
  return value;
}

export function isDeductionComponent(comp: GlobalPayrollComponentListItem): boolean {
  const cat = (comp.category ?? '').toLowerCase();
  const code = (comp.code ?? '').toUpperCase();
  return (
    cat.includes('deduction') ||
    code === 'DAMAGE_RECOVERY' ||
    code === 'FINE' ||
    code === 'HEALTH_COPAY' ||
    code === 'LOAN_EMI' ||
    code === 'LOP' ||
    code === 'NOTICE_PERIOD_RECOVERY' ||
    code === 'SALARY_ADVANCE' ||
    code === 'SALARY_WITHHELD'
  );
}

export function normalizeFormulaStatus(
  formulaStatus?: string | null,
  componentStatus?: string | null,
): { display: 'Active' | 'Published' | 'Draft' | 'Inactive'; isPublished: boolean; isActive: boolean } {
  const fs = (formulaStatus ?? '').trim().toLowerCase();
  const cs = (componentStatus ?? '').trim().toLowerCase();

  if (fs === 'published' || fs === 'active') {
    return { display: 'Active', isPublished: true, isActive: true };
  }
  if (fs === 'draft') {
    return { display: 'Draft', isPublished: false, isActive: cs === 'active' || cs === 'published' };
  }
  if (fs === 'inactive' || fs === 'archived' || fs === 'deprecated') {
    return { display: 'Inactive', isPublished: false, isActive: false };
  }
  if (cs === 'inactive' || cs === 'archived') {
    return { display: 'Inactive', isPublished: false, isActive: false };
  }
  return { display: 'Draft', isPublished: false, isActive: cs === 'active' };
}

/**
 * Builds the live Formula Catalogue rows from real backend components and formulas.
 * Never uses hardcoded records — only reflects tenant/country records returned by the API.
 */
export function buildFormulaCatalogueRows(
  components: GlobalPayrollComponentListItem[],
  formulas: GlobalPayrollFormulaListItem[],
  countryCode: string,
): FormulaCatalogueRow[] {
  const upperCountry = (countryCode || 'AE').toUpperCase();
  const usedFormulaIds = new Set<string>();
  const rows: FormulaCatalogueRow[] = [];

  for (const comp of components) {
    const compCodeUpper = comp.code.toUpperCase();
    const refUpper = (comp.formulaReference ?? '').trim().toUpperCase();

    const linkedFormula =
      (refUpper
        ? formulas.find(
            (f) =>
              f.code.toUpperCase() === refUpper ||
              (f.mappedComponentCode ?? '').toUpperCase() === refUpper,
          )
        : undefined) ??
      formulas.find((f) => (f.mappedComponentCode ?? '').toUpperCase() === compCodeUpper) ??
      null;

    if (linkedFormula) {
      usedFormulaIds.add(linkedFormula.id);
    }

    const statusInfo = normalizeFormulaStatus(linkedFormula?.status, comp.status);
    // UAE-only classification: outside AE, components keep their own backend category
    // (e.g. India BASIC remains under "Earnings").
    const isUaeFixed = upperCountry === 'AE' && isUaeFixedEarningComponent(comp.code);
    const isUaeVariable = upperCountry === 'AE' && isUaeVariableEarningComponent(comp.code);

    const fallbackCode = isUaeFixed
      ? defaultFormulaCodeForFixedEarning(comp.code)
      : isUaeVariable
        ? defaultFormulaCodeForVariableEarning(comp.code)
        : defaultFormulaReferenceForDeduction(comp.code) ||
          `${upperCountry === 'AE' ? 'UAE' : upperCountry}_${compCodeUpper}`;

    const normalizedCat = isUaeFixed
      ? 'Fixed Earnings'
      : isUaeVariable
        ? 'Variable Earnings'
        : normalizeCategoryLabel(comp.category);

    rows.push({
      rowKey: `comp:${comp.id}`,
      component: comp,
      formula: linkedFormula,
      name: comp.name,
      componentCode: comp.code,
      category: normalizedCat,
      calculationType:
        linkedFormula?.formulaType || comp.calculationType || (linkedFormula ? 'Formula' : 'Input'),
      formulaCode: linkedFormula?.code || comp.formulaReference || fallbackCode,
      versionLabel: linkedFormula?.versionLabel || comp.currentVersionLabel || 'v0.1',
      status: statusInfo.display,
      rawStatus: linkedFormula?.status ?? comp.status ?? 'Draft',
      isPublished: statusInfo.isPublished,
      isActive: statusInfo.isActive,
      isDeduction: isDeductionComponent(comp),
    });
  }

  // Also include any formulas that are not linked to an existing component row
  for (const f of formulas) {
    if (usedFormulaIds.has(f.id)) continue;
    const statusInfo = normalizeFormulaStatus(f.status, null);
    const codeUpper = (f.mappedComponentCode || f.code).toUpperCase();
    const isDed =
      codeUpper.includes('DAMAGE') ||
      codeUpper.includes('FINE') ||
      codeUpper.includes('LOP') ||
      codeUpper.includes('LOAN') ||
      codeUpper.includes('ADVANCE') ||
      codeUpper.includes('RECOVERY') ||
      codeUpper.includes('COPAY') ||
      codeUpper.includes('WITHHELD');

    rows.push({
      rowKey: `formula:${f.id}`,
      component: null,
      formula: f,
      name: f.name,
      componentCode: f.mappedComponentCode || f.code,
      category: isDed ? 'Employee Deductions' : 'Statutory',
      calculationType: f.formulaType || 'Formula',
      formulaCode: f.code,
      versionLabel: f.versionLabel || 'v0.1',
      status: statusInfo.display,
      rawStatus: f.status,
      isPublished: statusInfo.isPublished,
      isActive: statusInfo.isActive,
      isDeduction: isDed,
    });
  }

  // Default order: Employee Deductions with Damage Recovery first, then alphabetical
  rows.sort((a, b) => {
    const aDr = isDamageRecoveryComponent(a.componentCode, a.formulaCode) ? 0 : 1;
    const bDr = isDamageRecoveryComponent(b.componentCode, b.formulaCode) ? 0 : 1;
    if (aDr !== bDr) return aDr - bDr;
    if (a.isDeduction !== b.isDeduction) return a.isDeduction ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return rows;
}

export function computeCatalogueStats(rows: FormulaCatalogueRow[]): FormulaCatalogueStats {
  let published = 0;
  let draft = 0;
  for (const row of rows) {
    if (row.isPublished || row.status === 'Active' || row.status === 'Published') {
      published += 1;
    } else if (row.status === 'Draft') {
      draft += 1;
    }
  }
  return {
    total: rows.length,
    published,
    draft,
  };
}

export function filterAndSortCatalogueRows(
  rows: FormulaCatalogueRow[],
  opts: {
    search: string;
    category: string;
    status: string;
    sortField: CatalogueSortField;
    sortDir: CatalogueSortDir;
  },
): FormulaCatalogueRow[] {
  const q = opts.search.trim().toLowerCase();
  const filtered = rows.filter((row) => {
    if (opts.category !== 'all' && row.category !== opts.category) {
      return false;
    }
    if (opts.status === 'active' && !(row.isPublished || row.status === 'Active')) {
      return false;
    }
    if (opts.status === 'draft' && row.status !== 'Draft') {
      return false;
    }
    if (opts.status === 'inactive' && row.status !== 'Inactive') {
      return false;
    }
    if (q) {
      const hay = `${row.name} ${row.componentCode} ${row.formulaCode} ${row.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const mult = opts.sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    // Keep Damage Recovery pinned first when default sorting by name ascending and no search
    if (opts.sortField === 'name' && opts.sortDir === 'asc' && !q) {
      const aDr = isDamageRecoveryComponent(a.componentCode, a.formulaCode) ? 0 : 1;
      const bDr = isDamageRecoveryComponent(b.componentCode, b.formulaCode) ? 0 : 1;
      if (aDr !== bDr) return aDr - bDr;
    }
    const av = String(a[opts.sortField] ?? '').toLowerCase();
    const bv = String(b[opts.sortField] ?? '').toLowerCase();
    return av.localeCompare(bv) * mult;
  });
}

export function checkDuplicateRuleMapping(opts: {
  formulaCode: string;
  componentCode: string;
  editingFormulaId?: string | null;
  formulas: GlobalPayrollFormulaListItem[];
}): { duplicateFormulaCode: string | null; duplicatePublishedMapping: string | null } {
  const normFormulaCode = opts.formulaCode.trim().toUpperCase();
  const normCompCode = opts.componentCode.trim().toUpperCase();

  let duplicateFormulaCode: string | null = null;
  let duplicatePublishedMapping: string | null = null;

  if (normFormulaCode) {
    const hit = opts.formulas.find(
      (f) => f.code.toUpperCase() === normFormulaCode && f.id !== opts.editingFormulaId,
    );
    if (hit) {
      duplicateFormulaCode = `Formula code "${hit.code}" already exists (${hit.status}). Use a unique code or edit the existing formula.`;
    }
  }

  if (normCompCode) {
    const mappedHit = opts.formulas.find(
      (f) =>
        (f.mappedComponentCode ?? '').toUpperCase() === normCompCode &&
        f.id !== opts.editingFormulaId &&
        (f.status.toLowerCase() === 'published' || f.status.toLowerCase() === 'active'),
    );
    if (mappedHit) {
      duplicatePublishedMapping = `Component "${normCompCode}" already has an active published formula (${mappedHit.code}). Switch to "Configure Existing" to create a new draft version instead of duplicating.`;
    }
  }

  return { duplicateFormulaCode, duplicatePublishedMapping };
}

export function buildCatalogueCsv(rows: FormulaCatalogueRow[]): string {
  const headers = [
    '#',
    'Formula / Component',
    'Component Code',
    'Category',
    'Calculation Type',
    'Formula Code',
    'Version',
    'Status',
  ];
  const escapeCell = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const lines = [
    headers.join(','),
    ...rows.map((r, i) =>
      [
        String(i + 1),
        r.name,
        r.componentCode,
        r.category,
        r.calculationType,
        r.formulaCode,
        r.versionLabel,
        r.status,
      ]
        .map(escapeCell)
        .join(','),
    ),
  ];
  return lines.join('\n');
}

export const UAE_TEST_INPUT_DEFAULTS: Record<string, string> = {
  'Salary.MonthlyGross': '80000',
  'Salary.LastMonthlyWage': '80000',
  'Salary.Basic': '40000',
  'Salary.Base': '80000',
  'Salary.Gross': '80000',
  'Salary.TransportAllowance': '5000',
  'Component.BASIC': '40000',
  'Component.HOUSING': '20000',
  'Component.TRANSPORT': '5000',
  'Component.OTHER': '15000',
  'Input.ApprovedSalesAmount': '100000',
  'Config.CommissionRate': '5',
  'Input.ApprovedVariablePay': '8000',
  'Input.ApprovedDamageRecovery': '20000',
  'Input.ApprovedRecovery': '20000',
  'Input.DamageOutstandingBalance': '20000',
  'Config.MonthlyDamageLimit': '5000',
  'Input.DamageRecoveryApproved': '1',
  'Input.DamageDuplicateRecoveryFlag': '0',
  'Input.ApprovedFineAmount': '1000',
  'Config.MonthlyFineLimit': '1250',
  'Config.FineLimit': '1250',
  'Input.ApprovedEMI': '3000',
  'Input.OutstandingLoanBalance': '36000',
  'Input.ApprovedAdvanceInstalment': '2000',
  'Input.OutstandingAdvanceBalance': '10000',
  'Input.ApprovedUnpaidDays': '2',
  'Config.PayrollDivisor': '30',
  'Input.UnservedNoticeDays': '15',
  'Input.EligibleMedicalBill': '2000',
  'Input.CopayPercentage': '20',
  'Config.EmployeeCopayLimit': '1000',
  'Input.ApprovedCopay': '400',
  'Input.ApprovedWithheldAmount': '5000',
};
