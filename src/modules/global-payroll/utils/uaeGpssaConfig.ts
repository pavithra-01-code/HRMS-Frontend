export type UaeGpssaSchemeKey = 'OLD_LAW_7_1999' | 'NEW_LAW_57_2023';

export interface UaeGpssaSchemeConfig {
  schemeName: string;
  effectiveFrom: string;
  effectiveTo: string;
  employeeRate: number | null;
  employerRate: number | null;
  governmentSupportRate: number | null;
  governmentSupportEnabled: boolean;
  governmentSupportMaxSalary: number | null;
  minContributionSalary: number | null;
  maxContributionSalary: number | null;
  applyFloor: boolean;
  applyCeiling: boolean;
  privateSectorApplicable: boolean;
  contributionSalaryBasis: string;
}

export const UAE_GPSSA_COMPONENT_CATALOG: Array<{
  code: string;
  label: string;
  defaultIncluded: boolean;
}> = [
  { code: 'BASIC', label: 'Basic Salary', defaultIncluded: true },
  { code: 'HOUSING', label: 'Housing Allowance', defaultIncluded: true },
  { code: 'TRANSPORT', label: 'Transport Allowance', defaultIncluded: true },
  { code: 'COST_OF_LIVING', label: 'Cost of Living Allowance', defaultIncluded: false },
  { code: 'CHILD_ALLOWANCE', label: 'Child / Social Allowance', defaultIncluded: false },
  { code: 'OTHER_ALLOWANCE', label: 'Other Fixed Allowance', defaultIncluded: false },
];

export interface UaeGpssaConfig {
  activeScheme: UaeGpssaSchemeKey;
  contributionSalaryBasis: string;
  pensionableComponents: string[];
  privateSectorApplicable: boolean;
  requiresRegistration: boolean;
  eligibleNationalities: string[];
  legalReference: string;
  verified: boolean;
  verificationDate: string;
  schemes: Record<UaeGpssaSchemeKey, UaeGpssaSchemeConfig>;
}

export function isGpssaRuleType(ruleType?: string | null, code?: string | null): boolean {
  const rt = (ruleType ?? '').trim().toUpperCase();
  const c = (code ?? '').trim().toUpperCase();
  return rt === 'GPSSA' || c.includes('GPSSA');
}

export function createDefaultUaeGpssaConfig(): UaeGpssaConfig {
  return {
    activeScheme: 'NEW_LAW_57_2023',
    contributionSalaryBasis: 'PensionableSalary',
    pensionableComponents: ['BASIC', 'HOUSING', 'TRANSPORT'],
    privateSectorApplicable: true,
    requiresRegistration: true,
    eligibleNationalities: ['AE'],
    legalReference: 'Federal Law No. 7 of 1999 & Federal Decree-Law No. 57 of 2023 (GPSSA)',
    verified: false,
    verificationDate: '',
    schemes: {
      OLD_LAW_7_1999: {
        schemeName: 'Old Scheme – Federal Law No. 7 of 1999',
        effectiveFrom: '1999-05-01',
        effectiveTo: '2023-10-30',
        employeeRate: 5,
        employerRate: 12.5,
        governmentSupportRate: 2.5,
        governmentSupportEnabled: true,
        governmentSupportMaxSalary: null,
        minContributionSalary: null,
        maxContributionSalary: 50000,
        applyFloor: false,
        applyCeiling: true,
        privateSectorApplicable: true,
        contributionSalaryBasis: 'PensionableSalary',
      },
      NEW_LAW_57_2023: {
        schemeName: 'New Scheme – Federal Decree-Law No. 57 of 2023',
        effectiveFrom: '2023-10-31',
        effectiveTo: '',
        employeeRate: 11,
        employerRate: 15,
        governmentSupportRate: 2.5,
        governmentSupportEnabled: true,
        governmentSupportMaxSalary: 20000,
        minContributionSalary: 3000,
        maxContributionSalary: 70000,
        applyFloor: true,
        applyCeiling: true,
        privateSectorApplicable: true,
        contributionSalaryBasis: 'PensionableSalary',
      },
    },
  };
}

function toNumOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function parseScheme(
  raw: Record<string, unknown> | undefined,
  fallback: UaeGpssaSchemeConfig,
): UaeGpssaSchemeConfig {
  if (!raw) return { ...fallback };
  return {
    schemeName: typeof raw.schemeName === 'string' && raw.schemeName ? raw.schemeName : fallback.schemeName,
    effectiveFrom: typeof raw.effectiveFrom === 'string' ? raw.effectiveFrom : fallback.effectiveFrom,
    effectiveTo: typeof raw.effectiveTo === 'string' ? raw.effectiveTo : fallback.effectiveTo,
    employeeRate: 'employeeRate' in raw ? toNumOrNull(raw.employeeRate) : fallback.employeeRate,
    employerRate: 'employerRate' in raw ? toNumOrNull(raw.employerRate) : fallback.employerRate,
    governmentSupportRate:
      'governmentSupportRate' in raw ? toNumOrNull(raw.governmentSupportRate) : fallback.governmentSupportRate,
    governmentSupportEnabled:
      typeof raw.governmentSupportEnabled === 'boolean'
        ? raw.governmentSupportEnabled
        : fallback.governmentSupportEnabled,
    governmentSupportMaxSalary:
      'governmentSupportMaxSalary' in raw
        ? toNumOrNull(raw.governmentSupportMaxSalary)
        : fallback.governmentSupportMaxSalary,
    minContributionSalary:
      'minContributionSalary' in raw ? toNumOrNull(raw.minContributionSalary) : fallback.minContributionSalary,
    maxContributionSalary:
      'maxContributionSalary' in raw ? toNumOrNull(raw.maxContributionSalary) : fallback.maxContributionSalary,
    applyFloor: typeof raw.applyFloor === 'boolean' ? raw.applyFloor : fallback.applyFloor,
    applyCeiling: typeof raw.applyCeiling === 'boolean' ? raw.applyCeiling : fallback.applyCeiling,
    privateSectorApplicable:
      typeof raw.privateSectorApplicable === 'boolean'
        ? raw.privateSectorApplicable
        : fallback.privateSectorApplicable,
    contributionSalaryBasis:
      typeof raw.contributionSalaryBasis === 'string' && raw.contributionSalaryBasis
        ? raw.contributionSalaryBasis
        : fallback.contributionSalaryBasis,
  };
}

export function parseUaeGpssaRatesJson(ratesJson?: string | null): UaeGpssaConfig {
  const defaults = createDefaultUaeGpssaConfig();
  if (!ratesJson?.trim()) return defaults;
  try {
    const parsed = JSON.parse(ratesJson) as Record<string, unknown>;
    const rawSchemes = (parsed.schemes ?? {}) as Record<string, Record<string, unknown>>;
    const oldRaw = rawSchemes.OLD_LAW_7_1999 ?? rawSchemes.LEGACY_LAW_7_1999;
    const newRaw = rawSchemes.NEW_LAW_57_2023 ?? rawSchemes.LAW_57_2023;
    const rawActive = String(parsed.scheme ?? '').toUpperCase();
    const activeScheme: UaeGpssaSchemeKey =
      rawActive.includes('OLD') || rawActive.includes('1999') ? 'OLD_LAW_7_1999' : 'NEW_LAW_57_2023';

    return {
      activeScheme,
      contributionSalaryBasis:
        typeof parsed.contributionSalaryBasis === 'string' && parsed.contributionSalaryBasis
          ? parsed.contributionSalaryBasis
          : defaults.contributionSalaryBasis,
      pensionableComponents:
        Array.isArray(parsed.pensionableComponents) && parsed.pensionableComponents.length > 0
          ? parsed.pensionableComponents.map((x) => String(x).toUpperCase())
          : defaults.pensionableComponents,
      privateSectorApplicable:
        typeof parsed.privateSectorApplicable === 'boolean'
          ? parsed.privateSectorApplicable
          : defaults.privateSectorApplicable,
      requiresRegistration:
        typeof parsed.requiresRegistration === 'boolean'
          ? parsed.requiresRegistration
          : defaults.requiresRegistration,
      eligibleNationalities: Array.isArray(parsed.eligibleNationalities)
        ? parsed.eligibleNationalities.map((x) => String(x).toUpperCase())
        : defaults.eligibleNationalities,
      legalReference:
        typeof parsed.legalReference === 'string' && parsed.legalReference
          ? parsed.legalReference
          : typeof parsed.source === 'string' && parsed.source
            ? parsed.source
            : defaults.legalReference,
      verified: typeof parsed.verified === 'boolean' ? parsed.verified : defaults.verified,
      verificationDate:
        typeof parsed.verificationDate === 'string' ? parsed.verificationDate : defaults.verificationDate,
      schemes: {
        OLD_LAW_7_1999: parseScheme(oldRaw, defaults.schemes.OLD_LAW_7_1999),
        NEW_LAW_57_2023: parseScheme(newRaw, defaults.schemes.NEW_LAW_57_2023),
      },
    };
  } catch {
    return defaults;
  }
}

export function serializeUaeGpssaRatesJson(cfg: UaeGpssaConfig): string {
  const active = cfg.schemes[cfg.activeScheme];
  return JSON.stringify({
    scheme: cfg.activeScheme,
    linkedComponent: 'GPSSA',
    contributionSalaryBasis: cfg.contributionSalaryBasis,
    pensionableComponents: cfg.pensionableComponents,
    privateSectorApplicable: cfg.privateSectorApplicable,
    employeeRate: active.employeeRate,
    employerRate: active.employerRate,
    governmentSupportRate: active.governmentSupportRate ?? 0,
    governmentSupportMaxSalary: active.governmentSupportMaxSalary,
    minContributionSalary: active.minContributionSalary,
    maxContributionSalary: active.maxContributionSalary,
    schemes: {
      OLD_LAW_7_1999: {
        ...cfg.schemes.OLD_LAW_7_1999,
        effectiveFrom: cfg.schemes.OLD_LAW_7_1999.effectiveFrom || null,
        effectiveTo: cfg.schemes.OLD_LAW_7_1999.effectiveTo || null,
      },
      NEW_LAW_57_2023: {
        ...cfg.schemes.NEW_LAW_57_2023,
        effectiveFrom: cfg.schemes.NEW_LAW_57_2023.effectiveFrom || null,
        effectiveTo: cfg.schemes.NEW_LAW_57_2023.effectiveTo || null,
      },
    },
    eligibleNationalities: cfg.eligibleNationalities,
    requiresRegistration: cfg.requiresRegistration,
    legalReference: cfg.legalReference,
    source: cfg.legalReference,
    verified: cfg.verified,
    verificationDate: cfg.verificationDate || null,
  });
}

export interface GpssaPreviewResult {
  contributionSalary: number;
  employeeContribution: number;
  employerContribution: number;
  governmentSupport: number;
}

export function computeGpssaPreview(
  scheme: UaeGpssaSchemeConfig,
  eligibleSalary: number,
  privateSector = true,
): GpssaPreviewResult {
  let base = Math.max(0, eligibleSalary);
  if (scheme.minContributionSalary && scheme.minContributionSalary > 0 && base > 0 && base < scheme.minContributionSalary) {
    base = scheme.minContributionSalary;
  }
  if (scheme.maxContributionSalary && scheme.maxContributionSalary > 0 && base > scheme.maxContributionSalary) {
    base = scheme.maxContributionSalary;
  }

  const round2 = (n: number) => Math.round(n * 100) / 100;
  const employeeContribution = scheme.employeeRate != null ? round2((base * scheme.employeeRate) / 100) : 0;
  const employerContribution = scheme.employerRate != null ? round2((base * scheme.employerRate) / 100) : 0;
  const govEligible =
    privateSector &&
    scheme.privateSectorApplicable &&
    scheme.governmentSupportEnabled &&
    (scheme.governmentSupportRate ?? 0) > 0 &&
    base > 0 &&
    (scheme.governmentSupportMaxSalary == null ||
      scheme.governmentSupportMaxSalary <= 0 ||
      base < scheme.governmentSupportMaxSalary);
  const governmentSupport = govEligible ? round2((base * (scheme.governmentSupportRate ?? 0)) / 100) : 0;

  return {
    contributionSalary: round2(base),
    employeeContribution,
    employerContribution,
    governmentSupport,
  };
}
