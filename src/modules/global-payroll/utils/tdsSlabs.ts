/** India TDS progressive slab configuration (Old & New Regimes) for Global Payroll Statutory Rules. */

import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

export type TdsRegimeKey = 'New' | 'Old';
export type TdsAgeProfileKey = 'Below60' | 'Senior' | 'SuperSenior';

export type TdsSlabRow = {
  id: string;
  min: string;
  max: string; // empty = open-ended (above)
  ratePercent: string;
  label?: string;
};

export type TdsAgeProfileConfig = {
  profileCode: TdsAgeProfileKey;
  label: string;
  minAge: number;
  maxAge: number | null;
  slabs: TdsSlabRow[];
};

export type TdsRebateConfig = {
  enabled: boolean;
  maxTaxableIncome: string;
  maxRebateAmount: string;
  sectionRef?: string;
};

export type TdsMarginalReliefConfig = {
  enabled: boolean;
  thresholdIncome: string;
  capIncome: string;
};

export type TdsRegimeConfig = {
  regimeCode: TdsRegimeKey;
  standardDeduction: string;
  slabs: TdsSlabRow[];
  ageProfiles?: TdsAgeProfileConfig[];
  rebate: TdsRebateConfig;
  marginalRelief: TdsMarginalReliefConfig;
  cessPercent: string;
  allowChapterViaDeductions: boolean;
};

export type TdsConfigDocument = {
  financialYear: string;
  defaultRegime: TdsRegimeKey;
  selectedAgeProfile: TdsAgeProfileKey;
  requiresLegalVerification: boolean;
  newRegime: TdsRegimeConfig;
  oldRegime: TdsRegimeConfig;
};

export const TDS_FINANCIAL_YEARS = ['FY 2026-27', 'FY 2025-26', 'FY 2024-25'] as const;

export const TDS_DISCLAIMER =
  'Development template — not legally certified. Verify applicable official financial-year Finance Act rules before any statutory filing.';

function newId(prefix = 'tds'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function toNum(value: string): number | null {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function defaultNewRegimeSlabs(): TdsSlabRow[] {
  return [
    { id: newId('nr'), min: '0', max: '400000', ratePercent: '0', label: 'Up to ₹4,00,000' },
    { id: newId('nr'), min: '400000', max: '800000', ratePercent: '5', label: '₹4,00,000 – ₹8,00,000' },
    { id: newId('nr'), min: '800000', max: '1200000', ratePercent: '10', label: '₹8,00,000 – ₹12,00,000' },
    { id: newId('nr'), min: '1200000', max: '1600000', ratePercent: '15', label: '₹12,00,000 – ₹16,00,000' },
    { id: newId('nr'), min: '1600000', max: '2000000', ratePercent: '20', label: '₹16,00,000 – ₹20,00,000' },
    { id: newId('nr'), min: '2000000', max: '2400000', ratePercent: '25', label: '₹20,00,000 – ₹24,00,000' },
    { id: newId('nr'), min: '2400000', max: '', ratePercent: '30', label: 'Above ₹24,00,000' },
  ];
}

export function defaultOldRegimeAgeProfiles(): TdsAgeProfileConfig[] {
  return [
    {
      profileCode: 'Below60',
      label: 'Below 60 years',
      minAge: 0,
      maxAge: 59,
      slabs: [
        { id: newId('or60'), min: '0', max: '250000', ratePercent: '0', label: 'Up to ₹2,50,000' },
        { id: newId('or60'), min: '250000', max: '500000', ratePercent: '5', label: '₹2,50,000 – ₹5,00,000' },
        { id: newId('or60'), min: '500000', max: '1000000', ratePercent: '20', label: '₹5,00,000 – ₹10,00,000' },
        { id: newId('or60'), min: '1000000', max: '', ratePercent: '30', label: 'Above ₹10,00,000' },
      ],
    },
    {
      profileCode: 'Senior',
      label: 'Senior Citizen (60–79)',
      minAge: 60,
      maxAge: 79,
      slabs: [
        { id: newId('orsr'), min: '0', max: '300000', ratePercent: '0', label: 'Up to ₹3,00,000' },
        { id: newId('orsr'), min: '300000', max: '500000', ratePercent: '5', label: '₹3,00,000 – ₹5,00,000' },
        { id: newId('orsr'), min: '500000', max: '1000000', ratePercent: '20', label: '₹5,00,000 – ₹10,00,000' },
        { id: newId('orsr'), min: '1000000', max: '', ratePercent: '30', label: 'Above ₹10,00,000' },
      ],
    },
    {
      profileCode: 'SuperSenior',
      label: 'Super Senior Citizen (80+)',
      minAge: 80,
      maxAge: null,
      slabs: [
        { id: newId('orss'), min: '0', max: '500000', ratePercent: '0', label: 'Up to ₹5,00,000' },
        { id: newId('orss'), min: '500000', max: '1000000', ratePercent: '20', label: '₹5,00,000 – ₹10,00,000' },
        { id: newId('orss'), min: '1000000', max: '', ratePercent: '30', label: 'Above ₹10,00,000' },
      ],
    },
  ];
}

export function createDefaultTdsConfig(financialYear = 'FY 2026-27'): TdsConfigDocument {
  const oldProfiles = defaultOldRegimeAgeProfiles();
  return {
    financialYear,
    defaultRegime: 'New',
    selectedAgeProfile: 'Below60',
    requiresLegalVerification: true,
    newRegime: {
      regimeCode: 'New',
      standardDeduction: '75000',
      slabs: defaultNewRegimeSlabs(),
      rebate: {
        enabled: true,
        maxTaxableIncome: '1200000',
        maxRebateAmount: '60000',
        sectionRef: 'Sec 87A',
      },
      marginalRelief: {
        enabled: true,
        thresholdIncome: '1200000',
        capIncome: '1275000',
      },
      cessPercent: '4',
      allowChapterViaDeductions: false,
    },
    oldRegime: {
      regimeCode: 'Old',
      standardDeduction: '50000',
      slabs: oldProfiles[0].slabs,
      ageProfiles: oldProfiles,
      rebate: {
        enabled: true,
        maxTaxableIncome: '500000',
        maxRebateAmount: '12500',
        sectionRef: 'Sec 87A',
      },
      marginalRelief: {
        enabled: false,
        thresholdIncome: '500000',
        capIncome: '512500',
      },
      cessPercent: '4',
      allowChapterViaDeductions: true,
    },
  };
}

export function emptyTdsSlabRow(): TdsSlabRow {
  return { id: newId('band'), min: '', max: '', ratePercent: '' };
}

export function isTdsRuleType(ruleType: string, code?: string): boolean {
  const type = ruleType.trim().toUpperCase();
  const c = (code ?? '').trim().toUpperCase();
  return type === 'TDS' || c === 'TDS' || c.startsWith('TDS-') || c.startsWith('TDS_');
}

function mapRawSlabs(raw: unknown): TdsSlabRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => {
    const r = (item ?? {}) as Record<string, unknown>;
    return {
      id: `loaded-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      min: r.min == null || r.min === '' ? '0' : String(r.min),
      max: r.max == null || r.max === '' ? '' : String(r.max),
      ratePercent: r.ratePercent == null || r.ratePercent === '' ? '0' : String(r.ratePercent),
      label: typeof r.label === 'string' ? r.label : undefined,
    };
  });
}

function mapRawRegime(raw: unknown, fallback: TdsRegimeConfig): TdsRegimeConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as Record<string, unknown>;
  const slabs = mapRawSlabs(r.slabs);
  const rawProfiles = Array.isArray(r.ageProfiles) ? r.ageProfiles : null;
  const ageProfiles: TdsAgeProfileConfig[] | undefined = rawProfiles
    ? rawProfiles.map((p, idx) => {
        const pr = (p ?? {}) as Record<string, unknown>;
        const code = (pr.profileCode as TdsAgeProfileKey) || (['Below60', 'Senior', 'SuperSenior'][idx] as TdsAgeProfileKey) || 'Below60';
        const fbProfile = fallback.ageProfiles?.find((fp) => fp.profileCode === code) ?? fallback.ageProfiles?.[0];
        const parsedSlabs = mapRawSlabs(pr.slabs);
        return {
          profileCode: code,
          label: typeof pr.label === 'string' ? pr.label : fbProfile?.label ?? code,
          minAge: typeof pr.minAge === 'number' ? pr.minAge : fbProfile?.minAge ?? 0,
          maxAge: typeof pr.maxAge === 'number' ? pr.maxAge : fbProfile?.maxAge ?? null,
          slabs: parsedSlabs.length > 0 ? parsedSlabs : fbProfile?.slabs ?? [],
        };
      })
    : fallback.ageProfiles;

  const rawRebate = (r.rebate ?? {}) as Record<string, unknown>;
  const rawMr = (r.marginalRelief ?? {}) as Record<string, unknown>;

  return {
    regimeCode: fallback.regimeCode,
    standardDeduction:
      r.standardDeduction == null ? fallback.standardDeduction : String(r.standardDeduction),
    slabs: slabs.length > 0 ? slabs : fallback.slabs,
    ageProfiles,
    rebate: {
      enabled: typeof rawRebate.enabled === 'boolean' ? rawRebate.enabled : fallback.rebate.enabled,
      maxTaxableIncome:
        rawRebate.maxTaxableIncome == null
          ? fallback.rebate.maxTaxableIncome
          : String(rawRebate.maxTaxableIncome),
      maxRebateAmount:
        rawRebate.maxRebateAmount == null
          ? fallback.rebate.maxRebateAmount
          : String(rawRebate.maxRebateAmount),
      sectionRef:
        typeof rawRebate.sectionRef === 'string'
          ? rawRebate.sectionRef
          : fallback.rebate.sectionRef,
    },
    marginalRelief: {
      enabled:
        typeof rawMr.enabled === 'boolean' ? rawMr.enabled : fallback.marginalRelief.enabled,
      thresholdIncome:
        rawMr.thresholdIncome == null
          ? fallback.marginalRelief.thresholdIncome
          : String(rawMr.thresholdIncome),
      capIncome:
        rawMr.capIncome == null ? fallback.marginalRelief.capIncome : String(rawMr.capIncome),
    },
    cessPercent: r.cessPercent == null ? fallback.cessPercent : String(r.cessPercent),
    allowChapterViaDeductions:
      typeof r.allowChapterViaDeductions === 'boolean'
        ? r.allowChapterViaDeductions
        : fallback.allowChapterViaDeductions,
  };
}

export function parseTdsConfigJson(slabsJson?: string | null): TdsConfigDocument {
  const fallback = createDefaultTdsConfig();
  if (!slabsJson?.trim()) return fallback;
  try {
    const parsed = JSON.parse(slabsJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;
    if (!parsed.newRegime && !parsed.oldRegime) return fallback;
    return {
      financialYear:
        typeof parsed.financialYear === 'string' && parsed.financialYear.trim()
          ? parsed.financialYear
          : fallback.financialYear,
      defaultRegime: parsed.defaultRegime === 'Old' ? 'Old' : 'New',
      selectedAgeProfile:
        parsed.selectedAgeProfile === 'Senior' || parsed.selectedAgeProfile === 'SuperSenior'
          ? parsed.selectedAgeProfile
          : 'Below60',
      requiresLegalVerification:
        typeof parsed.requiresLegalVerification === 'boolean'
          ? parsed.requiresLegalVerification
          : true,
      newRegime: mapRawRegime(parsed.newRegime, fallback.newRegime),
      oldRegime: mapRawRegime(parsed.oldRegime, fallback.oldRegime),
    };
  } catch {
    return fallback;
  }
}

function serializeSlabs(rows: TdsSlabRow[]) {
  return rows.map((row) => ({
    min: toNum(row.min) ?? 0,
    max: toNum(row.max),
    ratePercent: toNum(row.ratePercent) ?? 0,
    label: formatTdsSlabRange(row),
  }));
}

export function serializeTdsConfigJson(doc: TdsConfigDocument): string {
  const oldProfiles = doc.oldRegime.ageProfiles ?? defaultOldRegimeAgeProfiles();
  const payload = {
    financialYear: doc.financialYear,
    defaultRegime: doc.defaultRegime,
    selectedAgeProfile: doc.selectedAgeProfile,
    requiresLegalVerification: doc.requiresLegalVerification,
    newRegime: {
      regimeCode: 'New',
      standardDeduction: toNum(doc.newRegime.standardDeduction) ?? 0,
      slabs: serializeSlabs(doc.newRegime.slabs),
      ageProfiles: null,
      rebate: {
        enabled: doc.newRegime.rebate.enabled,
        maxTaxableIncome: toNum(doc.newRegime.rebate.maxTaxableIncome) ?? 0,
        maxRebateAmount: toNum(doc.newRegime.rebate.maxRebateAmount) ?? 0,
        sectionRef: doc.newRegime.rebate.sectionRef || 'Sec 87A',
      },
      marginalRelief: {
        enabled: doc.newRegime.marginalRelief.enabled,
        thresholdIncome: toNum(doc.newRegime.marginalRelief.thresholdIncome) ?? 0,
        capIncome: toNum(doc.newRegime.marginalRelief.capIncome) ?? 0,
      },
      surchargeTiers: [],
      cessPercent: toNum(doc.newRegime.cessPercent) ?? 4,
      allowChapterViaDeductions: doc.newRegime.allowChapterViaDeductions,
    },
    oldRegime: {
      regimeCode: 'Old',
      standardDeduction: toNum(doc.oldRegime.standardDeduction) ?? 0,
      slabs: serializeSlabs(oldProfiles[0]?.slabs ?? doc.oldRegime.slabs),
      ageProfiles: oldProfiles.map((p) => ({
        profileCode: p.profileCode,
        label: p.label,
        minAge: p.minAge,
        maxAge: p.maxAge,
        slabs: serializeSlabs(p.slabs),
      })),
      rebate: {
        enabled: doc.oldRegime.rebate.enabled,
        maxTaxableIncome: toNum(doc.oldRegime.rebate.maxTaxableIncome) ?? 0,
        maxRebateAmount: toNum(doc.oldRegime.rebate.maxRebateAmount) ?? 0,
        sectionRef: doc.oldRegime.rebate.sectionRef || 'Sec 87A',
      },
      marginalRelief: {
        enabled: doc.oldRegime.marginalRelief.enabled,
        thresholdIncome: toNum(doc.oldRegime.marginalRelief.thresholdIncome) ?? 0,
        capIncome: toNum(doc.oldRegime.marginalRelief.capIncome) ?? 0,
      },
      surchargeTiers: [],
      cessPercent: toNum(doc.oldRegime.cessPercent) ?? 4,
      allowChapterViaDeductions: doc.oldRegime.allowChapterViaDeductions,
    },
  };
  return JSON.stringify(payload);
}

export function serializeTdsRatesJson(doc: TdsConfigDocument): string {
  return JSON.stringify({
    financialYear: doc.financialYear,
    calculationMethod: 'ProgressiveAnnualizedTds',
    defaultRegime: doc.defaultRegime,
    cessPercent: toNum(doc.newRegime.cessPercent) ?? 4,
    requiresLegalVerification: true,
  });
}

export function formatTdsSlabRange(row: TdsSlabRow): string {
  const min = toNum(row.min) ?? 0;
  const max = toNum(row.max);
  if (max == null) return `Above ₹${min.toLocaleString('en-IN')}`;
  if (min <= 0) return `Up to ₹${max.toLocaleString('en-IN')}`;
  return `₹${min.toLocaleString('en-IN')} – ₹${max.toLocaleString('en-IN')}`;
}

function validateSlabs(context: string, rows: TdsSlabRow[], errors: string[]) {
  if (rows.length === 0) {
    errors.push(`${context}: At least one tax slab is required.`);
    return;
  }
  const parsed = rows
    .map((r, i) => ({
      idx: i + 1,
      min: toNum(r.min),
      max: toNum(r.max),
      rate: toNum(r.ratePercent),
    }))
    .sort((a, b) => (a.min ?? 0) - (b.min ?? 0));

  for (let i = 0; i < parsed.length; i++) {
    const b = parsed[i];
    if (b.min == null || b.min < 0) {
      errors.push(`${context} slab #${b.idx}: Minimum income must be >= 0.`);
    }
    if (b.rate == null || b.rate < 0 || b.rate > 100) {
      errors.push(`${context} slab #${b.idx}: Tax rate must be between 0% and 100%.`);
    }
    if (b.max != null && b.min != null && b.max <= b.min) {
      errors.push(`${context} slab #${b.idx}: Maximum income must be greater than minimum income.`);
    }
    if (i === 0) continue;
    const prev = parsed[i - 1];
    if (prev.max == null) {
      errors.push(`${context} slab #${prev.idx}: Open-ended slab must be the last slab.`);
      continue;
    }
    if (b.min != null && b.min < prev.max) {
      errors.push(`${context} slab #${b.idx}: Overlaps previous slab (${b.min} < ${prev.max}).`);
    } else if (b.min != null && b.min > prev.max) {
      errors.push(`${context} slab #${b.idx}: Gap after previous slab (${prev.max} → ${b.min}).`);
    }
  }
}

export function validateTdsConfig(
  doc: TdsConfigDocument,
  effectiveFrom?: string,
  effectiveTo?: string,
): string[] {
  const errors: string[] = [];
  if (effectiveFrom && effectiveTo && effectiveTo < effectiveFrom) {
    errors.push('Effective To cannot be earlier than Effective From.');
  }
  validateSlabs('New Regime', doc.newRegime.slabs, errors);
  const profiles = doc.oldRegime.ageProfiles ?? [];
  if (profiles.length > 0) {
    for (const p of profiles) {
      validateSlabs(`Old Regime (${p.label})`, p.slabs, errors);
    }
  } else {
    validateSlabs('Old Regime', doc.oldRegime.slabs, errors);
  }
  for (const [label, r] of [
    ['New Regime', doc.newRegime],
    ['Old Regime', doc.oldRegime],
  ] as const) {
    const std = toNum(r.standardDeduction);
    if (std == null || std < 0) errors.push(`${label}: Standard deduction cannot be negative.`);
    const cess = toNum(r.cessPercent);
    if (cess == null || cess < 0 || cess > 100)
      errors.push(`${label}: Cess % must be between 0 and 100.`);
    if (r.marginalRelief.enabled) {
      const th = toNum(r.marginalRelief.thresholdIncome) ?? 0;
      const cap = toNum(r.marginalRelief.capIncome) ?? 0;
      if (cap < th) errors.push(`${label}: Marginal relief cap must be >= threshold.`);
    }
  }
  return errors;
}

export type TdsPreviewSlabLine = {
  label: string;
  ratePercent: number;
  taxableAmount: number;
  taxAmount: number;
};

export type TdsPreviewResult = {
  selectedRegime: TdsRegimeKey;
  ageProfile: string;
  monthlyGross: number;
  annualGross: number;
  standardDeduction: number;
  eligibleDeductions: number;
  taxableAnnualIncome: number;
  slabBreakdown: TdsPreviewSlabLine[];
  taxBeforeRebateAndRelief: number;
  rebate: number;
  marginalRelief: number;
  taxAfterRelief: number;
  cessPercent: number;
  cess: number;
  totalAnnualTax: number;
  previousTds: number;
  remainingAnnualLiability: number;
  remainingMonths: number;
  monthlyTds: number;
};

export function calculateTdsPreview(
  doc: TdsConfigDocument,
  params: {
    regime: TdsRegimeKey;
    ageProfile: TdsAgeProfileKey;
    monthlyGross: number;
    exemptionsDeductions: number;
    previousEmployerIncome: number;
    previousTds: number;
    remainingMonths: number;
  },
): TdsPreviewResult {
  const regime = params.regime === 'Old' ? doc.oldRegime : doc.newRegime;
  const activeSlabs =
    params.regime === 'Old' && regime.ageProfiles?.length
      ? (regime.ageProfiles.find((p) => p.profileCode === params.ageProfile)?.slabs ??
        regime.ageProfiles[0].slabs)
      : regime.slabs;

  const remainingMonths = Math.max(1, Math.min(12, Math.floor(params.remainingMonths || 12)));
  const monthlyGross = Math.max(0, round2(params.monthlyGross || 0));
  const prevEmpIncome = Math.max(0, round2(params.previousEmployerIncome || 0));
  const annualGross = round2(monthlyGross * remainingMonths + prevEmpIncome);

  const stdDed = Math.min(annualGross, Math.max(0, toNum(regime.standardDeduction) ?? 0));
  const eligibleDeductions = regime.allowChapterViaDeductions
    ? Math.max(0, round2(params.exemptionsDeductions || 0))
    : 0;
  const taxableAnnualIncome = Math.max(0, round2(annualGross - stdDed - eligibleDeductions));

  const ordered = [...activeSlabs].sort((a, b) => (toNum(a.min) ?? 0) - (toNum(b.min) ?? 0));
  const slabBreakdown: TdsPreviewSlabLine[] = [];
  let taxBefore = 0;
  for (const band of ordered) {
    const min = toNum(band.min) ?? 0;
    const max = toNum(band.max);
    const rate = Math.max(0, toNum(band.ratePercent) ?? 0);
    const upper = max ?? Number.POSITIVE_INFINITY;
    const slice = taxableAnnualIncome > min ? round2(Math.min(taxableAnnualIncome, upper) - min) : 0;
    const tax = round2((slice * rate) / 100);
    taxBefore = round2(taxBefore + tax);
    slabBreakdown.push({
      label: formatTdsSlabRange(band),
      ratePercent: rate,
      taxableAmount: Math.max(0, slice),
      taxAmount: tax,
    });
  }

  let rebate = 0;
  if (regime.rebate.enabled) {
    const maxInc = toNum(regime.rebate.maxTaxableIncome) ?? 0;
    const maxAmt = toNum(regime.rebate.maxRebateAmount) ?? 0;
    if (taxableAnnualIncome <= maxInc) {
      rebate = round2(Math.min(taxBefore, maxAmt));
    }
  }
  const taxAfterRebate = Math.max(0, round2(taxBefore - rebate));

  let marginalRelief = 0;
  if (regime.marginalRelief.enabled) {
    const threshold = toNum(regime.marginalRelief.thresholdIncome) ?? 0;
    const cap = toNum(regime.marginalRelief.capIncome) ?? 0;
    if (taxableAnnualIncome > threshold && taxableAnnualIncome <= cap) {
      const excess = taxableAnnualIncome - threshold;
      if (taxAfterRebate > excess) {
        marginalRelief = round2(taxAfterRebate - excess);
      }
    }
  }
  const taxAfterRelief = Math.max(0, round2(taxAfterRebate - marginalRelief));
  const cessPercent = Math.max(0, toNum(regime.cessPercent) ?? 4);
  const cess = round2((taxAfterRelief * cessPercent) / 100);
  const totalAnnualTax = round2(taxAfterRelief + cess);

  const previousTds = Math.max(0, round2(params.previousTds || 0));
  const remainingAnnualLiability = Math.max(0, round2(totalAnnualTax - previousTds));
  const monthlyTds =
    remainingAnnualLiability <= 0 ? 0 : round2(remainingAnnualLiability / remainingMonths);

  return {
    selectedRegime: params.regime,
    ageProfile: params.regime === 'Old' ? params.ageProfile : 'Standard',
    monthlyGross,
    annualGross,
    standardDeduction: stdDed,
    eligibleDeductions,
    taxableAnnualIncome,
    slabBreakdown,
    taxBeforeRebateAndRelief: taxBefore,
    rebate,
    marginalRelief,
    taxAfterRelief,
    cessPercent,
    cess,
    totalAnnualTax,
    previousTds,
    remainingAnnualLiability,
    remainingMonths,
    monthlyTds,
  };
}

export type IndiaTdsEmployeeCategoryOption = {
  code: string;
  label: string;
  defaultTaxable: boolean;
  applicabilityNote: string;
};

export const INDIA_TDS_EMPLOYEE_CATEGORIES: readonly IndiaTdsEmployeeCategoryOption[] = [
  {
    code: 'REGULAR',
    label: 'Regular / Permanent Salaried',
    defaultTaxable: true,
    applicabilityNote: 'Subject to Sec 192 salary TDS based on annualized taxable income & selected regime.',
  },
  {
    code: 'PROBATION',
    label: 'Probation Employee',
    defaultTaxable: true,
    applicabilityNote: 'Taxable as salaried income; never auto-exempt by probation status.',
  },
  {
    code: 'FIXED_TERM',
    label: 'Fixed-Term / Contract Salaried',
    defaultTaxable: true,
    applicabilityNote: 'Subject to salary TDS over active contract months in the tax year.',
  },
  {
    code: 'PART_TIME',
    label: 'Part-Time Salaried',
    defaultTaxable: true,
    applicabilityNote: 'Evaluated against annual taxable slab thresholds; zero TDS only if taxable income is below threshold/rebate.',
  },
  {
    code: 'INTERN',
    label: 'Intern / Trainee (Stipend)',
    defaultTaxable: true,
    applicabilityNote: 'Evaluated on taxable stipend/earnings; never auto-exempt solely by category label.',
  },
] as const;

export type IndiaTdsComponentTaxMapping = {
  code: string;
  name: string;
  taxTreatment: 'Taxable' | 'Partially Exempt (Old Regime)' | 'Taxable (Variable / Annualized)';
  oldRegimeRule: string;
  newRegimeRule: string;
};

export const INDIA_TDS_TAXABLE_COMPONENTS: readonly IndiaTdsComponentTaxMapping[] = [
  {
    code: 'BASIC',
    name: 'Basic Salary',
    taxTreatment: 'Taxable',
    oldRegimeRule: '100% taxable & projected annually',
    newRegimeRule: '100% taxable & projected annually',
  },
  {
    code: 'HRA',
    name: 'House Rent Allowance',
    taxTreatment: 'Partially Exempt (Old Regime)',
    oldRegimeRule: 'Exempt u/s 10(13A) based on rent/metro rules; remainder taxable',
    newRegimeRule: 'Fully taxable (HRA exemption not available)',
  },
  {
    code: 'SPECIAL',
    name: 'Special Allowance',
    taxTreatment: 'Taxable',
    oldRegimeRule: '100% taxable & projected annually',
    newRegimeRule: '100% taxable & projected annually',
  },
  {
    code: 'LTA',
    name: 'Leave Travel Allowance',
    taxTreatment: 'Partially Exempt (Old Regime)',
    oldRegimeRule: 'Exempt u/s 10(5) on approved bills; unclaimed balance taxable',
    newRegimeRule: 'Fully taxable',
  },
  {
    code: 'BONUS',
    name: 'Bonus / Performance Pay',
    taxTreatment: 'Taxable (Variable / Annualized)',
    oldRegimeRule: '100% taxable in projection & payout period',
    newRegimeRule: '100% taxable in projection & payout period',
  },
  {
    code: 'VARIABLE_PAY',
    name: 'Variable Pay / Sales Incentives / Arrears',
    taxTreatment: 'Taxable (Variable / Annualized)',
    oldRegimeRule: '100% taxable; recalculates remaining-month TDS',
    newRegimeRule: '100% taxable; recalculates remaining-month TDS',
  },
] as const;

export function isIndiaTdsComponent(
  countryCode?: string | null,
  componentCode?: string | null,
  formulaCode?: string | null,
  statutoryRuleCode?: string | null,
): boolean {
  if ((countryCode ?? '').trim().toUpperCase() !== 'IN') return false;
  return (
    isTdsRuleType('', componentCode ?? '') ||
    isTdsRuleType('', formulaCode ?? '') ||
    isTdsRuleType('', statutoryRuleCode ?? '')
  );
}

export type TdsRegimeComparisonPreview = {
  oldRegime: TdsPreviewResult;
  newRegime: TdsPreviewResult;
  annualTaxDifference: number;
  monthlyTdsDifference: number;
  lowerTaxRegime: 'Old' | 'New' | 'Equal';
};

export function compareTdsRegimesPreview(
  doc: TdsConfigDocument,
  params: {
    ageProfile: TdsAgeProfileKey;
    monthlyGross: number;
    annualGrossOverride?: number;
    exemptionsDeductions: number;
    previousEmployerIncome: number;
    previousTds: number;
    tdsAlreadyDeducted?: number;
    remainingMonths: number;
  },
): TdsRegimeComparisonPreview {
  const effectivePrevTds = round2((params.previousTds || 0) + (params.tdsAlreadyDeducted || 0));
  const remMonths = Math.max(1, Math.min(12, Math.floor(params.remainingMonths || 12)));
  const effectivePrevIncome =
    params.annualGrossOverride && params.annualGrossOverride > 0
      ? Math.max(0, round2(params.annualGrossOverride - (params.monthlyGross || 0) * remMonths))
      : params.previousEmployerIncome;

  const oldRegime = calculateTdsPreview(doc, {
    regime: 'Old',
    ageProfile: params.ageProfile,
    monthlyGross: params.monthlyGross,
    exemptionsDeductions: params.exemptionsDeductions,
    previousEmployerIncome: effectivePrevIncome,
    previousTds: effectivePrevTds,
    remainingMonths: remMonths,
  });
  const newRegime = calculateTdsPreview(doc, {
    regime: 'New',
    ageProfile: params.ageProfile,
    monthlyGross: params.monthlyGross,
    exemptionsDeductions: params.exemptionsDeductions,
    previousEmployerIncome: effectivePrevIncome,
    previousTds: effectivePrevTds,
    remainingMonths: remMonths,
  });

  const annualTaxDifference = round2(oldRegime.totalAnnualTax - newRegime.totalAnnualTax);
  const monthlyTdsDifference = round2(oldRegime.monthlyTds - newRegime.monthlyTds);
  const lowerTaxRegime: 'Old' | 'New' | 'Equal' =
    annualTaxDifference > 0 ? 'New' : annualTaxDifference < 0 ? 'Old' : 'Equal';

  return {
    oldRegime,
    newRegime,
    annualTaxDifference,
    monthlyTdsDifference,
    lowerTaxRegime,
  };
}

export function buildIndiaTdsAst(): FormulaAstNode {
  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '>',
      left: { kind: 'variable', name: 'Config.TDS.RemainingLiability' },
      right: { kind: 'literal', number: 0 },
    },
    then: {
      kind: 'function',
      name: 'ROUND',
      arguments: [
        {
          kind: 'binary',
          operator: '/',
          left: { kind: 'variable', name: 'Config.TDS.RemainingLiability' },
          right: {
            kind: 'function',
            name: 'MAX',
            arguments: [
              { kind: 'literal', number: 1 },
              { kind: 'variable', name: 'Config.TDS.RemainingMonths' },
            ],
          },
        },
        { kind: 'literal', number: 2 },
      ],
    },
    else: { kind: 'literal', number: 0 },
  };
}

export function buildIndiaTdsReadableFormula(doc: TdsConfigDocument): string {
  const defaultRegime = doc.defaultRegime === 'Old' ? doc.oldRegime : doc.newRegime;
  const stdDed = Number(defaultRegime.standardDeduction || 0).toLocaleString('en-IN');
  const cess = defaultRegime.cessPercent || '4';
  return `Taxable Income = Annual Gross − ₹${stdDed} Std Ded${doc.defaultRegime === 'Old' ? ' − Eligible Exemptions/80C' : ''} | Annual Tax = Progressive Slabs − Rebate − Relief + Surcharge + ${cess}% Cess | Monthly TDS = Max(0, Annual Tax − Prior & YTD TDS) ÷ Remaining Months`;
}
