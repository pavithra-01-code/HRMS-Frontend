/**
 * Feature flag catalog and product defaults.
 * Product flags (commercial packaging) are permanent; release flags must be removed after rollout.
 */
export const FEATURE_FLAGS = {
  payroll: true,
  /** Multi-country Global Payroll hub (independent of India V1 payroll). */
  globalPayroll: true,
  /** Configurable multi-country Global Onboarding (independent of existing Onboarding). */
  globalOnboarding: true,
  statutory: true,
  recruitment: true,
  onboarding: true,
  offboarding: true,
  performance: false,
  training: false,
  expense: true,
  travel: false,
  timesheet: false,
  shifts: true,
  workforcePlanning: false,
  documents: true,
  policies: true,
  assets: true,
  helpdesk: false,
  announcements: true,
  analytics: false,
  advancedReports: false,
  aiAssistant: false,
  bulkEmployeeImport: true,
  geoFencedAttendance: false,
  /** Company loan payroll recovery UI. Enabled for UAT and module activation. */
  companyLoanPayrollRecovery: true,
  /** Global Tax Configuration workspace (15 screens). */
  globalTaxConfiguration: false,
  /** Global Tax Withholding live integration (controlled rollout). */
  globalTaxWithholding: false,
  /** UAE statutory compliance UAT workspace (Stage 5). */
  uaeStatutoryCompliance: false,
} as const satisfies Record<string, boolean>;

export type FeatureFlagKey = keyof typeof FEATURE_FLAGS;

export type ResolvedFeatureFlags = Record<FeatureFlagKey, boolean>;

export const FEATURE_FLAG_KEYS = Object.keys(FEATURE_FLAGS) as FeatureFlagKey[];

export function isFeatureFlagKey(key: string): key is FeatureFlagKey {
  return key in FEATURE_FLAGS;
}

/** Parses "aiAssistant=true,analytics=false" into a partial flag map, ignoring unknown keys. */
export function parseFeatureOverrides(raw: string): Partial<ResolvedFeatureFlags> {
  const overrides: Partial<ResolvedFeatureFlags> = {};
  for (const pair of raw.split(',')) {
    const [key, value] = pair.split('=').map((part) => part.trim());
    if (key && isFeatureFlagKey(key) && (value === 'true' || value === 'false')) {
      overrides[key] = value === 'true';
    }
  }
  return overrides;
}

/** Later layers win: product defaults ← client ← runtime ← dev overrides. */
export function resolveFeatureFlags(
  ...layers: Array<Partial<ResolvedFeatureFlags> | undefined>
): ResolvedFeatureFlags {
  return Object.assign({}, FEATURE_FLAGS, ...layers.filter(Boolean));
}
