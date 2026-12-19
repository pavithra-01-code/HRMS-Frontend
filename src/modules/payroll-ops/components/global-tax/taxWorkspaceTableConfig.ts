import type { TaxConfigRecord } from '@/services/hrms/globalTaxWorkspace';

export type SummaryCard = {
  key: string;
  label: string;
  value: number | string;
  tone?: 'primary' | 'success' | 'warning' | 'info' | 'danger' | 'violet' | 'neutral';
};

function p(row: TaxConfigRecord): Record<string, unknown> {
  return (row.payload as Record<string, unknown>) ?? {};
}

function str(v: unknown, fallback = '—') {
  if (v == null || v === '') return fallback;
  return String(v);
}

export type ScreenColumn = {
  id: string;
  header: string;
  cell: (row: TaxConfigRecord) => string;
  badge?: boolean;
};

/** Screen-specific table columns aligned to Global Tax UI reference mockups. */
export const SCREEN_TABLE_COLUMNS: Record<string, ScreenColumn[]> = {
  CountryRules: [
    { id: 'country', header: 'Country', cell: (r) => countryLabel(r.countryCode) },
    { id: 'code', header: 'Country Code', cell: (r) => str(r.countryCode) },
    { id: 'system', header: 'Tax System', cell: (r) => str(r.taxSystemCode ?? r.name) },
    { id: 'jurisdiction', header: 'Jurisdiction', cell: (r) => str(p(r).jurisdiction), badge: true },
    { id: 'year', header: 'Tax Year', cell: (r) => str(p(r).fiscalYearType) },
    { id: 'version', header: 'Version', cell: (r) => str(r.versionLabel) },
    { id: 'period', header: 'Effective Period', cell: (r) => period(r) },
  ],
  TaxTemplates: [
    { id: 'name', header: 'Template Name', cell: (r) => r.name },
    { id: 'code', header: 'Code', cell: (r) => str(r.code) },
    { id: 'type', header: 'Template Type', cell: (r) => str(p(r).templateType), badge: true },
    { id: 'country', header: 'Country', cell: (r) => countryLabel(r.countryCode) },
    { id: 'jurisdiction', header: 'Jurisdiction', cell: (r) => str(p(r).jurisdiction) },
    { id: 'strategy', header: 'Strategy', cell: (r) => str(p(r).calculationStrategy), badge: true },
    { id: 'version', header: 'Version', cell: (r) => str(r.versionLabel) },
  ],
  GovernmentUpdates: [
    { id: 'name', header: 'Update Title', cell: (r) => r.name },
    { id: 'country', header: 'Country', cell: (r) => countryLabel(r.countryCode) },
    { id: 'type', header: 'Update Type', cell: (r) => formatUpdateType(str(p(r).updateType, '')), badge: true },
    { id: 'ref', header: 'Notification / Ref No.', cell: (r) => str(p(r).notificationNumber) },
    { id: 'issued', header: 'Issued Date', cell: (r) => str(p(r).issuedDate) },
    { id: 'period', header: 'Effective From', cell: (r) => str(r.effectiveFrom) },
    { id: 'impact', header: 'Impact', cell: (r) => str(p(r).impactLevel), badge: true },
  ],
  TaxMapping: [
    { id: 'comp', header: 'Payroll Component', cell: (r) => str(p(r).payrollComponentCode ?? r.code) },
    { id: 'cat', header: 'Tax Category', cell: (r) => str(p(r).taxCategory) },
    { id: 'ctype', header: 'Component Type', cell: (r) => str(p(r).componentType), badge: true },
    { id: 'treat', header: 'Tax Treatment', cell: (r) => str(p(r).taxTreatment), badge: true },
    { id: 'base', header: 'Calculation Base', cell: (r) => str(p(r).calculationBase) },
    { id: 'period', header: 'Effective Period', cell: (r) => period(r) },
  ],
  Assignments: [
    { id: 'name', header: 'Assignment', cell: (r) => r.name },
    { id: 'country', header: 'Country', cell: (r) => countryLabel(r.countryCode) },
    { id: 'template', header: 'Template', cell: (r) => str(r.templateCode) },
    { id: 'scope', header: 'Scope', cell: (r) => str(p(r).assignmentScope), badge: true },
    { id: 'le', header: 'Legal Entity', cell: (r) => str(p(r).legalEntityName) },
    { id: 'pg', header: 'Payroll Group', cell: (r) => str(p(r).payrollGroupName) },
    { id: 'period', header: 'Effective Period', cell: (r) => period(r) },
  ],
  CountryTaxIdentity: [
    { id: 'country', header: 'Country', cell: (r) => countryLabel(r.countryCode) },
    { id: 'code', header: 'Country Code', cell: (r) => str(r.countryCode) },
    {
      id: 'system',
      header: 'Tax System',
      cell: (r) => str(p(r).taxSystemLabel ?? r.taxSystemCode ?? r.name),
    },
    { id: 'auth', header: 'Tax Authority', cell: (r) => str(p(r).taxAuthority) },
    {
      id: 'ccy',
      header: 'Currency',
      cell: (r) => str(p(r).currencyLabel ?? p(r).currencyCode),
    },
    { id: 'year', header: 'Tax Year', cell: (r) => str(p(r).taxYear) },
    {
      id: 'fy',
      header: 'Fiscal Year Type',
      cell: (r) => formatFiscalYearType(str(p(r).fiscalYearType, '')),
      badge: true,
    },
    { id: 'period', header: 'Effective Period', cell: (r) => period(r) },
  ],
  Applicability: [
    { id: 'name', header: 'Rule Name', cell: (r) => r.name },
    { id: 'cat', header: 'Employee Category', cell: (r) => str(p(r).employeeCategory), badge: true },
    { id: 'income', header: 'Income Condition', cell: (r) => str(p(r).incomeCondition) },
    {
      id: 'scope',
      header: 'Scope',
      cell: (r) => formatApplicabilityScope(str(p(r).applicabilityScope, '')),
      badge: true,
    },
    { id: 'pri', header: 'Priority', cell: (r) => str(p(r).priority) },
  ],
  TaxableEarnings: [
    {
      id: 'comp',
      header: 'Component Name',
      cell: (r) => str(r.name || r.code),
    },
    { id: 'ctype', header: 'Component Type', cell: (r) => str(p(r).componentType), badge: true },
    { id: 'cat', header: 'Tax Category', cell: (r) => str(p(r).taxCategory) },
    {
      id: 'treat',
      header: 'Tax Treatment',
      cell: (r) => formatTaxTreatment(str(p(r).taxTreatment, '')),
      badge: true,
    },
    {
      id: 'rule',
      header: 'Calculation Rule / Details',
      cell: (r) => str(p(r).calculationRule),
    },
    {
      id: 'limit',
      header: 'Exempt Limit',
      cell: (r) => {
        const v = p(r).exemptionLimit;
        if (v == null || v === '' || v === '—' || v === 0) return '—';
        return String(v);
      },
    },
  ],
  CalculationMethod: [
    { id: 'name', header: 'Method Name', cell: (r) => r.name },
    { id: 'code', header: 'Method Code', cell: (r) => str(r.code) },
    { id: 'type', header: 'Method Type', cell: (r) => str(p(r).methodType), badge: true },
    { id: 'base', header: 'Calculation Base', cell: (r) => str(p(r).calculationBase) },
    { id: 'round', header: 'Rounding', cell: (r) => str(p(r).roundingMethod) },
    { id: 'desc', header: 'Description', cell: (r) => str(p(r).description) },
  ],
  TaxBandsRates: [
    { id: 'type', header: 'Band Type', cell: (r) => str(p(r).bandType), badge: true },
    { id: 'year', header: 'Tax Year', cell: (r) => str(p(r).taxYear) },
    { id: 'from', header: 'From Amount', cell: (r) => str(p(r).fromAmount) },
    { id: 'to', header: 'To Amount', cell: (r) => str(p(r).toAmount ?? '∞') },
    { id: 'rate', header: 'Rate %', cell: (r) => str(p(r).ratePercent) },
    { id: 'rtype', header: 'Rate Type', cell: (r) => str(p(r).rateType), badge: true },
  ],
  ReliefsDeclaration: [
    { id: 'name', header: 'Relief / Exemption', cell: (r) => r.name },
    { id: 'code', header: 'Code', cell: (r) => str(r.code) },
    { id: 'type', header: 'Relief Type', cell: (r) => str(p(r).reliefType), badge: true },
    { id: 'limit', header: 'Annual Limit', cell: (r) => str(p(r).annualLimit) },
    { id: 'decl', header: 'Declaration Required', cell: (r) => str(p(r).declarationRequired), badge: true },
    { id: 'proof', header: 'Proof Documents', cell: (r) => str(p(r).proofDocuments) },
  ],
  PayrollFrequency: [
    { id: 'name', header: 'Frequency Name', cell: (r) => r.name },
    { id: 'code', header: 'Frequency Code', cell: (r) => str(r.code) },
    { id: 'type', header: 'Frequency Type', cell: (r) => str(p(r).frequencyType), badge: true },
    { id: 'cycle', header: 'Pay Cycle', cell: (r) => str(p(r).payCycle) },
    { id: 'rule', header: 'Pay Date Rule', cell: (r) => str(p(r).payDateRule) },
    { id: 'prorate', header: 'Proration', cell: (r) => (p(r).prorationEnabled ? 'Enabled' : 'Disabled'), badge: true },
    { id: 'basis', header: 'Tax Basis', cell: (r) => str(p(r).taxCalculationBasis), badge: true },
  ],
  ComplianceReporting: [
    { id: 'name', header: 'Compliance Name', cell: (r) => r.name },
    { id: 'type', header: 'Type', cell: (r) => str(p(r).complianceType), badge: true },
    { id: 'reg', header: 'Regulation / Section', cell: (r) => str(p(r).regulationReference) },
    { id: 'freq', header: 'Filing Frequency', cell: (r) => str(p(r).filingFrequency), badge: true },
    { id: 'due', header: 'Due Date Rule', cell: (r) => str(p(r).dueDateRule) },
    { id: 'form', header: 'Return / Form', cell: (r) => str(p(r).returnForm) },
    { id: 'auth', header: 'Authority', cell: (r) => str(p(r).authority) },
  ],
};

export function buildSummaryCards(
  screenKey: string,
  rows: TaxConfigRecord[],
  summary: Record<string, number>,
): SummaryCard[] {
  const total = summary.total ?? rows.length;
  const active = summary.active ?? rows.filter((r) => /active|published/i.test(r.status)).length;
  const draft = summary.draft ?? rows.filter((r) => /draft/i.test(r.status)).length;
  const inactive =
    summary.inactive ?? rows.filter((r) => /inactive|withdrawn|expired/i.test(r.status)).length;

  /** Shifts-style headline trio; extend per screen when useful. */
  const base: SummaryCard[] = [
    { key: 'total', label: 'All', value: total, tone: 'info' },
    { key: 'active', label: 'Active', value: active, tone: 'success' },
    { key: 'inactive', label: 'Inactive', value: inactive, tone: 'danger' },
  ];

  if (screenKey === 'CountryRules') {
    return [
      { key: 'total', label: 'All Country Rules', value: total, tone: 'info' },
      { key: 'active', label: 'Active', value: active, tone: 'success' },
      { key: 'draft', label: 'Draft', value: draft, tone: 'warning' },
      {
        key: 'countries',
        label: 'Countries',
        value: new Set(rows.map((r) => r.countryCode).filter(Boolean)).size,
        tone: 'violet',
      },
    ];
  }
  if (screenKey === 'CountryTaxIdentity') {
    const countries = new Set(rows.map((r) => r.countryCode).filter(Boolean)).size;
    const systems = new Set(rows.map((r) => r.taxSystemCode).filter(Boolean)).size;
    const authorities = new Set(
      rows.map((r) => str(p(r).taxAuthority, '')).filter((v) => v && v !== '—'),
    ).size;
    const currencies = new Set(
      rows.map((r) => str(p(r).currencyCode, '')).filter((v) => v && v !== '—'),
    ).size;
    return [
      { key: 'countries', label: 'Total Countries', value: countries || total, tone: 'info' },
      { key: 'active', label: 'Active', value: active, tone: 'success' },
      { key: 'draft', label: 'Draft', value: draft, tone: 'warning' },
      { key: 'systems', label: 'Tax Systems', value: systems, tone: 'violet' },
      { key: 'authorities', label: 'Tax Authorities', value: authorities, tone: 'info' },
      { key: 'currencies', label: 'Currencies', value: currencies, tone: 'primary' },
    ];
  }
  if (screenKey === 'TaxMapping') {
    const earnings = rows.filter((r) => /earning/i.test(str(p(r).componentType, ''))).length;
    const deductions = rows.filter((r) => /deduction/i.test(str(p(r).componentType, ''))).length;
    return [
      { key: 'total', label: 'All Mappings', value: total, tone: 'info' },
      { key: 'active', label: 'Active', value: active, tone: 'success' },
      { key: 'earnings', label: 'Earnings', value: earnings, tone: 'success' },
      { key: 'deductions', label: 'Deductions', value: deductions, tone: 'violet' },
    ];
  }
  if (screenKey === 'TaxBandsRates') {
    return [
      { key: 'total', label: 'All Tax Bands', value: total, tone: 'info' },
      { key: 'active', label: 'Active', value: active, tone: 'success' },
      { key: 'draft', label: 'Draft', value: draft, tone: 'warning' },
    ];
  }
  if (screenKey === 'GovernmentUpdates') {
    const published =
      summary.published ??
      rows.filter((r) => /published|active/i.test(r.status)).length;
    const inReview =
      summary.inReview ??
      rows.filter((r) => /in review|underreview|submitted/i.test(r.status)).length;
    const high = rows.filter((r) => /high/i.test(str(p(r).impactLevel, ''))).length;
    return [
      { key: 'total', label: 'Total Updates', value: total, tone: 'info' },
      { key: 'published', label: 'Published', value: published, tone: 'success' },
      { key: 'inReview', label: 'In Review', value: inReview, tone: 'warning' },
      { key: 'draft', label: 'Draft', value: draft, tone: 'warning' },
      { key: 'high', label: 'High Impact', value: high, tone: 'violet' },
    ];
  }
  if (screenKey === 'Applicability') {
    const categories = new Set(
      rows.map((r) => str(p(r).employeeCategory, '')).filter((v) => v && v !== '—'),
    ).size;
    const structures = new Set(
      rows.map((r) => str(p(r).salaryStructure, '')).filter((v) => v && v !== '—'),
    ).size;
    const scopes = new Set(
      rows.map((r) => str(p(r).applicabilityScope, '')).filter((v) => v && v !== '—'),
    ).size;
    return [
      { key: 'total', label: 'Total Rules', value: total, tone: 'info' },
      { key: 'active', label: 'Active', value: active, tone: 'success' },
      { key: 'draft', label: 'Draft', value: draft, tone: 'warning' },
      { key: 'categories', label: 'Employee Categories', value: categories, tone: 'violet' },
      { key: 'structures', label: 'Salary Structures', value: structures, tone: 'info' },
      { key: 'scopes', label: 'Scopes', value: scopes, tone: 'primary' },
    ];
  }
  if (screenKey === 'TaxableEarnings') {
    const earnings = rows.filter((r) => /earning/i.test(str(p(r).componentType, ''))).length;
    const deductions = rows.filter((r) => /deduction/i.test(str(p(r).componentType, ''))).length;
    const fullyTaxable = rows.filter((r) =>
      /fullytaxable|fully taxable/i.test(str(p(r).taxTreatment, '')),
    ).length;
    const partiallyTaxable = rows.filter((r) =>
      /partiallytaxable|partially taxable/i.test(str(p(r).taxTreatment, '')),
    ).length;
    const exemptLimit = rows.filter((r) =>
      /exemptuptothreshold|exempt \(limit\)/i.test(str(p(r).taxTreatment, '')),
    ).length;
    return [
      { key: 'total', label: 'Total Components', value: total, tone: 'info' },
      { key: 'earnings', label: 'Earnings', value: earnings, tone: 'success' },
      { key: 'deductions', label: 'Deductions', value: deductions, tone: 'danger' },
      { key: 'fully', label: 'Fully Taxable', value: fullyTaxable, tone: 'violet' },
      { key: 'partial', label: 'Partially Taxable', value: partiallyTaxable, tone: 'info' },
      { key: 'exempt', label: 'Exempt (Limit)', value: exemptLimit, tone: 'success' },
    ];
  }
  if (draft > 0) {
    return [
      { key: 'total', label: 'All', value: total, tone: 'info' },
      { key: 'active', label: 'Active', value: active, tone: 'success' },
      { key: 'draft', label: 'Draft', value: draft, tone: 'warning' },
    ];
  }
  return base;
}

function period(r: TaxConfigRecord) {
  if (!r.effectiveFrom && !r.effectiveTo) return '—';
  return `${r.effectiveFrom ?? '…'} – ${r.effectiveTo ?? '…'}`;
}

function countryLabel(code: string | null | undefined) {
  const map: Record<string, string> = {
    IND: 'India',
    USA: 'United States',
    MUS: 'Mauritius',
    ARE: 'United Arab Emirates',
    GBR: 'United Kingdom',
  };
  if (!code) return '—';
  return map[code] ?? code;
}

function formatUpdateType(raw: string) {
  if (!raw || raw === '—') return '—';
  const map: Record<string, string> = {
    TaxRateChange: 'Tax Rate Change',
    SlabRevision: 'Slab Revision',
    WithholdingTable: 'Withholding Table Update',
    ThresholdChange: 'Threshold Change',
    ReliefChange: 'Relief Change',
    Compliance: 'Compliance / Filing',
    Other: 'Other',
  };
  return map[raw] ?? raw;
}

function formatFiscalYearType(raw: string) {
  if (!raw || raw === '—') return '—';
  const map: Record<string, string> = {
    AprMar: 'Financial Year (Apr–Mar)',
    FY: 'Financial Year (Apr–Mar)',
    JanDec: 'Calendar Year (Jan–Dec)',
    CY: 'Calendar Year (Jan–Dec)',
    JulJun: 'Jul–Jun',
    Other: 'Other',
  };
  return map[raw] ?? raw;
}

function formatApplicabilityScope(raw: string) {
  if (!raw || raw === '—') return '—';
  const map: Record<string, string> = {
    CompanyWide: 'Company Wide',
    LegalEntity: 'Legal Entity',
    Location: 'Location',
    PayrollGroup: 'Payroll Group',
  };
  return map[raw] ?? raw;
}

function formatTaxTreatment(raw: string) {
  if (!raw || raw === '—') return '—';
  const map: Record<string, string> = {
    FullyTaxable: 'Fully Taxable',
    PartiallyTaxable: 'Partially Taxable',
    FullyExempt: 'Fully Exempt',
    ExemptUpToThreshold: 'Exempt (Limit)',
    TaxableAboveThreshold: 'Taxable Above Threshold',
    Deductible: 'Deductible',
    Excluded: 'Excluded',
  };
  return map[raw] ?? raw;
}

export { countryLabel };
