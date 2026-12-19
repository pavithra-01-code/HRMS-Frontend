import type {
  GlobalPayrollFormulaListItem,
  GlobalPayrollStatutoryRuleListItem,
} from '@/services/hrms/globalPayroll';

import { isUaeEmployerPensionRule } from './uaeEmployerPensionConfig';
import { isUaeEosbRule } from './uaeEosbConfig';
import { isGpssaRuleType } from './uaeGpssaConfig';

export type StatutoryRuleKind = 'eosb' | 'gpssa' | 'employer_pension' | 'custom';

export interface StatutoryCatalogueRow {
  key: string;
  kind: StatutoryRuleKind;
  ruleCode: string;
  ruleName: string;
  subtitle: string;
  category: string;
  classificationLabel: string;
  calculationType: string;
  formulaCode: string;
  expressionPreview: string;
  status: string;
  versionLabel: string;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  rule: GlobalPayrollStatutoryRuleListItem | null;
  formula: GlobalPayrollFormulaListItem | null;
}

export type StatutorySortField = 'name' | 'category' | 'formulaCode' | 'status';
export type StatutorySortDir = 'asc' | 'desc';

export function detectStatutoryRuleKind(
  code?: string | null,
  ruleType?: string | null,
): StatutoryRuleKind {
  if (isUaeEosbRule(code, ruleType)) return 'eosb';
  if (isGpssaRuleType(ruleType, code)) return 'gpssa';
  if (isUaeEmployerPensionRule(code, ruleType)) return 'employer_pension';
  return 'custom';
}

export function defaultFormulaCodeForStatutoryKind(
  kind: StatutoryRuleKind,
  ruleCode: string,
): string {
  switch (kind) {
    case 'eosb':
      return 'UAE_EOSB_GRATUITY';
    case 'gpssa':
      return 'UAE_GPSSA_EMPLOYEE';
    case 'employer_pension':
      return 'UAE_EMPLOYER_PENSION';
    default: {
      const normalized = ruleCode
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_');
      return normalized ? (normalized.startsWith('UAE_') ? normalized : `UAE_${normalized}`) : 'UAE_STATUTORY_RULE';
    }
  }
}

function matchFormulaForStatutoryRule(
  rule: GlobalPayrollStatutoryRuleListItem,
  kind: StatutoryRuleKind,
  formulas: GlobalPayrollFormulaListItem[],
): GlobalPayrollFormulaListItem | null {
  const codeUpper = rule.code.trim().toUpperCase();
  const canonicalFormulaCode = defaultFormulaCodeForStatutoryKind(kind, rule.code);

  const byCanonical = formulas.find(
    (f) => f.code.trim().toUpperCase() === canonicalFormulaCode,
  );
  if (byCanonical) return byCanonical;

  const byMapped = formulas.find((f) => {
    const mapped = (f.mappedComponentCode ?? '').trim().toUpperCase();
    return mapped === codeUpper || mapped === codeUpper.replace(/-/g, '_');
  });
  if (byMapped) return byMapped;

  if (kind === 'eosb') {
    return (
      formulas.find((f) => f.code.toUpperCase().includes('EOSB') || f.code.toUpperCase().includes('GRATUITY')) ??
      null
    );
  }
  if (kind === 'gpssa') {
    return (
      formulas.find(
        (f) =>
          f.code.toUpperCase().includes('GPSSA') &&
          !f.code.toUpperCase().includes('EMPLOYER_PENSION'),
      ) ?? null
    );
  }
  if (kind === 'employer_pension') {
    return (
      formulas.find((f) => f.code.toUpperCase().includes('EMPLOYER_PENSION')) ?? null
    );
  }
  return null;
}

function defaultMetaForKind(kind: StatutoryRuleKind, ruleType?: string | null): {
  category: string;
  classificationLabel: string;
  subtitle: string;
  defaultCalcType: string;
} {
  switch (kind) {
    case 'eosb':
      return {
        category: 'End of Service Benefit',
        classificationLabel: 'Employer Liability',
        subtitle: 'UAE End of Service Benefit (Gratuity) per Federal Decree-Law No. 33 of 2021',
        defaultCalcType: 'Tiered Service Formula',
      };
    case 'gpssa':
      return {
        category: 'Social Security & Pension',
        classificationLabel: 'Employee & Employer Contribution',
        subtitle: 'UAE General Pension & Social Security Authority (UAE Nationals)',
        defaultCalcType: 'Percentage (Capped)',
      };
    case 'employer_pension':
      return {
        category: 'Employer Pension Liability',
        classificationLabel: 'Employer Liability',
        subtitle: 'Employer pension contribution tracked separately from employee net pay',
        defaultCalcType: 'Percentage',
      };
    default:
      return {
        category: ruleType?.trim() || 'Statutory Rule',
        classificationLabel: 'Statutory Rule',
        subtitle: 'Custom statutory payroll rule',
        defaultCalcType: 'Formula',
      };
  }
}

export function buildStatutoryCatalogueRows(
  statutoryRules: GlobalPayrollStatutoryRuleListItem[],
  formulas: GlobalPayrollFormulaListItem[],
  countryCode = 'AE',
): StatutoryCatalogueRow[] {
  const rows: StatutoryCatalogueRow[] = [];
  const seenKinds = new Set<StatutoryRuleKind>();

  for (const rule of statutoryRules) {
    const kind = detectStatutoryRuleKind(rule.code, rule.ruleType);
    if (kind !== 'custom') seenKinds.add(kind);
    const meta = defaultMetaForKind(kind, rule.ruleType);
    const formula = matchFormulaForStatutoryRule(rule, kind, formulas);
    const formulaCode =
      formula?.code ?? defaultFormulaCodeForStatutoryKind(kind, rule.code);

    rows.push({
      key: rule.id || rule.code,
      kind,
      ruleCode: rule.code,
      ruleName: rule.name,
      subtitle: meta.subtitle,
      category: meta.category,
      classificationLabel: meta.classificationLabel,
      calculationType: formula?.formulaType || meta.defaultCalcType,
      formulaCode,
      expressionPreview: formula?.expressionPreview || '—',
      status: rule.status || formula?.status || 'Draft',
      versionLabel:
        formula?.currentVersionLabel ||
        (rule.currentVersionNumber ? `v${rule.currentVersionNumber}.0` : 'v0.1'),
      effectiveFrom: rule.effectiveFrom ?? formula?.effectiveFrom ?? null,
      effectiveTo: rule.effectiveTo ?? formula?.effectiveTo ?? null,
      rule,
      formula,
    });
  }

  // Ensure the 3 core UAE statutory rules always appear for AE even before initial seeding
  if (countryCode.trim().toUpperCase() === 'AE') {
    const placeholders: Array<{
      kind: StatutoryRuleKind;
      code: string;
      name: string;
    }> = [
      { kind: 'gpssa', code: 'UAE-GPSSA', name: 'GPSSA – Pension' },
      { kind: 'employer_pension', code: 'UAE-EMPLOYER-PENSION', name: 'Employer Pension' },
      { kind: 'eosb', code: 'UAE-EOSB', name: 'EOSB – Gratuity' },
    ];
    for (const p of placeholders) {
      if (!seenKinds.has(p.kind)) {
        const meta = defaultMetaForKind(p.kind);
        const formulaCode = defaultFormulaCodeForStatutoryKind(p.kind, p.code);
        const formula =
          formulas.find((f) => f.code.trim().toUpperCase() === formulaCode) ?? null;
        rows.push({
          key: p.code,
          kind: p.kind,
          ruleCode: p.code,
          ruleName: p.name,
          subtitle: meta.subtitle,
          category: meta.category,
          classificationLabel: meta.classificationLabel,
          calculationType: formula?.formulaType || meta.defaultCalcType,
          formulaCode,
          expressionPreview: formula?.expressionPreview || '—',
          status: formula?.status || 'Draft',
          versionLabel: formula?.currentVersionLabel || 'v0.1',
          effectiveFrom: formula?.effectiveFrom ?? null,
          effectiveTo: formula?.effectiveTo ?? null,
          rule: null,
          formula,
        });
      }
    }
  }

  // Sort canonical UAE rules in predictable order (GPSSA, Employer Pension, EOSB, then custom)
  const order: Record<StatutoryRuleKind, number> = {
    gpssa: 0,
    employer_pension: 1,
    eosb: 2,
    custom: 3,
  };
  return rows.sort((a, b) => {
    const diff = order[a.kind] - order[b.kind];
    return diff !== 0 ? diff : a.ruleName.localeCompare(b.ruleName);
  });
}

export function filterAndSortStatutoryRows(
  rows: StatutoryCatalogueRow[],
  opts: {
    search: string;
    category: string;
    status: string;
    sortField: StatutorySortField;
    sortDir: StatutorySortDir;
  },
): StatutoryCatalogueRow[] {
  const q = opts.search.trim().toLowerCase();
  const filtered = rows.filter((row) => {
    if (q) {
      const hay = `${row.ruleName} ${row.ruleCode} ${row.formulaCode} ${row.category} ${row.classificationLabel}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (opts.category && opts.category !== 'all' && row.category !== opts.category) {
      return false;
    }
    if (opts.status && opts.status !== 'all') {
      const s = row.status.toLowerCase();
      if (opts.status === 'active' && s !== 'active' && s !== 'published') return false;
      if (opts.status === 'draft' && s !== 'draft') return false;
      if (opts.status === 'inactive' && s !== 'inactive' && s !== 'archived') return false;
    }
    return true;
  });

  const dir = opts.sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    switch (opts.sortField) {
      case 'category':
        return a.category.localeCompare(b.category) * dir;
      case 'formulaCode':
        return a.formulaCode.localeCompare(b.formulaCode) * dir;
      case 'status':
        return a.status.localeCompare(b.status) * dir;
      default:
        return a.ruleName.localeCompare(b.ruleName) * dir;
    }
  });
}

export function buildStatutoryCatalogueCsv(rows: StatutoryCatalogueRow[]): string {
  const headers = [
    'Rule Code',
    'Statutory Rule',
    'Category',
    'Classification',
    'Calculation Type',
    'Formula Code',
    'Status',
    'Effective From',
  ];
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const lines = [
    headers.map(escape).join(','),
    ...rows.map((r) =>
      [
        r.ruleCode,
        r.ruleName,
        r.category,
        r.classificationLabel,
        r.calculationType,
        r.formulaCode,
        r.status,
        r.effectiveFrom ?? '',
      ]
        .map(escape)
        .join(','),
    ),
  ];
  return lines.join('\n');
}
