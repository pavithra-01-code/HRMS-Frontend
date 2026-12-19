import type { ReactNode } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { cn } from '@/utils/cn';

import type {
  GobCreditScoreRule,
  GobStructuredStageConfig,
  GobVerificationCapability,
  GobVerificationCheckConfig,
} from '../../types/stageConfiguration.types';

const CMA_ROLE_PRESETS = [
  'Finance',
  'Treasury',
  'CMA',
  'Credit',
  'Compliance',
  'Regulated Finance',
] as const;

const APPROVER_ROLE_OPTIONS = [
  'Authorized MD / Compliance approver',
  'Compliance Team',
  'HR Manager',
  'Recruiter / Compliance',
] as const;

const EVIDENCE_OPTIONS = [
  'Email / PDF attachment required',
  'PDF attachment required',
  'Email approval required',
  'Internal note only',
] as const;

const DEFAULT_AECB_INSTRUCTION =
  'Please upload the official AECB credit report in PDF format. Ensure the report is issued by the Al Etihad Credit Bureau (AECB) and contains your credit score and report details.';

/** Default UAE CMA eligibility rules — used when a credit check has none persisted yet. */
export const DEFAULT_AECB_SCORE_RULES: GobCreditScoreRule[] = [
  {
    id: 'rule-ge-700',
    priority: 1,
    name: 'Score >= 700',
    conditionType: 'GreaterOrEqual',
    minScore: 700,
    maxScore: null,
    eligibilityResult: 'CLEAR',
    active: true,
  },
  {
    id: 'rule-eq-0',
    priority: 2,
    name: 'Score = 0',
    conditionType: 'Equals',
    minScore: 0,
    maxScore: 0,
    eligibilityResult: 'CLEAR',
    active: true,
  },
  {
    id: 'rule-1-699',
    priority: 3,
    name: 'Score 1–699',
    conditionType: 'Between',
    minScore: 1,
    maxScore: 699,
    eligibilityResult: 'REVIEW',
    active: true,
  },
  {
    id: 'rule-missing',
    priority: 4,
    name: 'Score unavailable / uncertain',
    conditionType: 'MissingOrUncertain',
    minScore: null,
    maxScore: null,
    eligibilityResult: 'MANUAL_REVIEW',
    active: true,
  },
];

function defaultCreditCheck(): GobVerificationCheckConfig {
  return {
    id: 'chk-credit',
    code: 'CREDIT_REPORT',
    name: 'AECB Credit Report Verification',
    category: 'Credit',
    mandatory: true,
    autoClearMinScore: 700,
    allowZeroScoreClear: true,
    requireMdApprovalOnException: true,
    blockEmployeeConversion: false,
    automaticExtractionEnabled: true,
    pdfTextExtractionEnabled: true,
    ocrFallbackEnabled: true,
    manualReviewFallbackEnabled: true,
    notifyRecruiterOnUpload: true,
    cmaRequirement: true,
    legalComplianceApprovalRequired: true,
    candidateReportUploadRequired: true,
    applicableRoles: [...CMA_ROLE_PRESETS],
    scoreRules: DEFAULT_AECB_SCORE_RULES.map((r) => ({ ...r })),
  };
}

function seedCreditCheck(check: GobVerificationCheckConfig): GobVerificationCheckConfig {
  const isCredit =
    check.code.toUpperCase().includes('CREDIT') ||
    check.category.toUpperCase().includes('CREDIT') ||
    (check.scoreRules?.length ?? 0) > 0;
  if (!isCredit) return check;

  const hasRules = (check.scoreRules?.length ?? 0) > 0;
  return {
    ...check,
    autoClearMinScore: check.autoClearMinScore ?? 700,
    allowZeroScoreClear: check.allowZeroScoreClear ?? true,
    requireMdApprovalOnException: check.requireMdApprovalOnException ?? true,
    blockEmployeeConversion: check.blockEmployeeConversion ?? false,
    automaticExtractionEnabled: check.automaticExtractionEnabled ?? true,
    pdfTextExtractionEnabled: check.pdfTextExtractionEnabled ?? true,
    ocrFallbackEnabled: check.ocrFallbackEnabled ?? true,
    manualReviewFallbackEnabled: check.manualReviewFallbackEnabled ?? true,
    notifyRecruiterOnUpload: check.notifyRecruiterOnUpload ?? true,
    cmaRequirement: check.cmaRequirement ?? true,
    legalComplianceApprovalRequired: check.legalComplianceApprovalRequired ?? true,
    candidateReportUploadRequired: check.candidateReportUploadRequired ?? true,
    applicableRoles:
      check.applicableRoles?.length ? check.applicableRoles : [...CMA_ROLE_PRESETS],
    scoreRules: hasRules
      ? check.scoreRules!.map((r) => ({ ...r }))
      : DEFAULT_AECB_SCORE_RULES.map((r) => ({ ...r })),
  };
}

/**
 * Ensures AECB verification + credit score rules are present in structured config.
 * Safe for hydrate/display and for save payloads (persists seeded defaults).
 */
export function normalizeAecbStructuredConfig(
  config: GobStructuredStageConfig,
): GobStructuredStageConfig {
  const verification = ensureVerification(config);
  return {
    ...config,
    basic: {
      ...config.basic,
      mandatoryMode: config.basic.mandatoryMode || 'Conditional',
    },
    instructions: {
      ...(config.instructions ?? {}),
      duringStage:
        config.instructions?.duringStage?.trim() || DEFAULT_AECB_INSTRUCTION,
    },
    capabilities: {
      ...(config.capabilities ?? {}),
      verification,
    },
  };
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-2">
      <span className="text-[11px] font-medium text-[var(--gob-text-primary)]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        data-checked={checked ? 'true' : 'false'}
        onClick={() => onChange(!checked)}
        className="gob-switch shrink-0"
      >
        <span className="gob-switch-thumb" />
      </button>
    </label>
  );
}

function SectionCard({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--gob-border)] pb-2">
        <div>
          <h3 className="text-xs font-semibold text-[var(--gob-gold-light)]">{title}</h3>
          {description ? (
            <p className="mt-0.5 text-[10px] text-[var(--gob-text-muted)]">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function resultBadgeClass(result: string) {
  const r = result.toUpperCase();
  if (r === 'CLEAR') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  if (r === 'REVIEW') return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
  return 'border-violet-500/40 bg-violet-500/15 text-violet-300';
}

function ensureVerification(config: GobStructuredStageConfig): GobVerificationCapability {
  const existing = config.capabilities?.verification;
  if (existing) {
    const seededChecks = (existing.checks?.length ? existing.checks : [defaultCreditCheck()]).map(
      seedCreditCheck,
    );
    // Guarantee at least one credit check after seeding empty/non-credit lists.
    const hasCredit = seededChecks.some(
      (c) =>
        c.code.toUpperCase().includes('CREDIT') || (c.scoreRules?.length ?? 0) > 0,
    );
    return {
      ...existing,
      enabled: true,
      required: existing.required ?? true,
      providerType: existing.providerType || 'Manual',
      providerName:
        existing.providerName ||
        'AECB (Al Etihad Credit Bureau — Upload + Extraction)',
      requireCandidateConsent: existing.requireCandidateConsent ?? true,
      allowExceptionOverride: existing.allowExceptionOverride ?? true,
      requireMdApprovalForException: existing.requireMdApprovalForException ?? true,
      enforceCountryConvertGate: existing.enforceCountryConvertGate ?? true,
      checks: hasCredit ? seededChecks : [...seededChecks, defaultCreditCheck()],
    };
  }

  return {
    enabled: true,
    required: true,
    order: 1,
    providerType: 'Manual',
    providerName: 'AECB (Al Etihad Credit Bureau — Upload + Extraction)',
    requireCandidateConsent: true,
    consentText:
      'I consent to Al Etihad Credit Bureau (AECB) credit verification for the permitted purpose associated with my role/policy, and authorize processing of my uploaded credit report.',
    allowExceptionOverride: true,
    requireMdApprovalForException: true,
    enforceCountryConvertGate: true,
    checks: [defaultCreditCheck()],
  };
}

function syncJobRoleCondition(
  config: GobStructuredStageConfig,
  roles: string[],
): GobStructuredStageConfig['conditions'] {
  const rules = [...(config.conditions?.rules ?? [])];
  const roleIdx = rules.findIndex(
    (r) => r.field === 'Job Role' || r.field.toLowerCase().includes('job role'),
  );
  const value = roles.join(',');
  if (roles.length === 0) {
    return {
      combinator: config.conditions?.combinator ?? 'AND',
      rules: rules.filter((_, i) => i !== roleIdx),
      summary:
        roleIdx >= 0
          ? 'Conditional — role list cleared'
          : (config.conditions?.summary ?? null),
    };
  }
  const nextRule = {
    id: roleIdx >= 0 ? rules[roleIdx].id : `cond-ae-aecb-role-${Date.now()}`,
    field: 'Job Role',
    operator: 'In',
    value,
  };
  if (roleIdx >= 0) rules[roleIdx] = nextRule;
  else rules.push(nextRule);
  return {
    combinator: config.conditions?.combinator ?? 'AND',
    rules,
    summary: `Conditional — enabled for ${roles.join(', ')}`,
  };
}

function syncAecbReportFormats(
  config: GobStructuredStageConfig,
  formats: string[],
): GobStructuredStageConfig['documents'] {
  const docs = [...(config.documents ?? [])];
  const idx = docs.findIndex((d) => d.code.toUpperCase() === 'AECB_REPORT');
  if (idx < 0) return docs;
  docs[idx] = { ...docs[idx], allowedFormats: formats };
  return docs;
}

type ConfigUpdater =
  | GobStructuredStageConfig
  | ((prev: GobStructuredStageConfig) => GobStructuredStageConfig);

interface AecbCreditCheckConfigPanelProps {
  config: GobStructuredStageConfig;
  candidateVisible: boolean;
  onCandidateVisibleChange: (visible: boolean) => void;
  onChange: (next: ConfigUpdater) => void;
}

export function AecbCreditCheckConfigPanel({
  config,
  candidateVisible,
  onCandidateVisibleChange,
  onChange,
}: AecbCreditCheckConfigPanelProps) {
  const verification = ensureVerification(config);
  const checkIdx = Math.max(
    0,
    verification.checks.findIndex((c) => c.code.toUpperCase().includes('CREDIT')),
  );
  const check: GobVerificationCheckConfig =
    verification.checks[checkIdx] ?? verification.checks[0];

  function commitVerification(
    nextVerification: GobVerificationCapability,
    extras?: Partial<GobStructuredStageConfig>,
  ) {
    onChange((prev) => ({
      ...prev,
      ...extras,
      capabilities: {
        ...(prev.capabilities ?? {}),
        verification: nextVerification,
      },
    }));
  }

  function patchVerification(patch: Partial<GobVerificationCapability>) {
    onChange((prev) => {
      const current = ensureVerification(prev);
      return {
        ...prev,
        capabilities: {
          ...(prev.capabilities ?? {}),
          verification: { ...current, ...patch },
        },
      };
    });
  }

  function patchCheck(patch: Partial<GobVerificationCheckConfig>) {
    onChange((prev) => {
      const current = ensureVerification(prev);
      const idx = Math.max(
        0,
        current.checks.findIndex((c) => c.code.toUpperCase().includes('CREDIT')),
      );
      const currentCheck = current.checks[idx] ?? current.checks[0] ?? defaultCreditCheck();
      const checks = [...current.checks];
      if (checks.length === 0) checks.push(defaultCreditCheck());
      checks[idx] = { ...currentCheck, ...patch };

      let extras: Partial<GobStructuredStageConfig> = {};
      if (patch.applicableRoles) {
        extras = {
          conditions: syncJobRoleCondition(prev, patch.applicableRoles),
          basic: {
            ...prev.basic,
            mandatoryMode:
              prev.basic.mandatoryMode === 'Mandatory'
                ? prev.basic.mandatoryMode
                : 'Conditional',
          },
        };
      }

      return {
        ...prev,
        ...extras,
        capabilities: {
          ...(prev.capabilities ?? {}),
          verification: { ...current, checks },
        },
      };
    });
  }

  function patchRules(rules: GobCreditScoreRule[]) {
    patchCheck({ scoreRules: rules });
  }

  const roles = check.applicableRoles?.length
    ? check.applicableRoles
    : [...CMA_ROLE_PRESETS];
  const scoreRules = [...(check.scoreRules ?? [])].sort((a, b) => a.priority - b.priority);
  const aecbDoc = (config.documents ?? []).find((d) => d.code.toUpperCase() === 'AECB_REPORT');
  const fileFormats = aecbDoc?.allowedFormats?.length ? aecbDoc.allowedFormats : ['PDF'];
  const evidenceLabel =
    verification.requireMdApprovalForException || check.requireMdApprovalOnException
      ? EVIDENCE_OPTIONS[0]
      : EVIDENCE_OPTIONS[3];

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)]/35 px-3.5 py-2.5">
        <p className="text-xs font-semibold text-[var(--gob-gold-light)]">AECB Configuration</p>
        <p className="mt-0.5 text-[10px] text-[var(--gob-text-secondary)]">
          Configure UAE Al Etihad Credit Bureau stage applicability, PDF extraction, CMA score
          rules, exception approvals, and conversion gating.
        </p>
      </div>

      <SectionCard
        title="1. Stage & Applicability"
        description="When AECB is required and which roles can see / complete it."
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
              Stage requirement
            </label>
            <select
              value={config.basic.mandatoryMode || 'Conditional'}
              onChange={(e) => {
                const mode = e.target.value;
                onChange((prev) => ({
                  ...prev,
                  basic: { ...prev.basic, mandatoryMode: mode },
                  capabilities: {
                    ...(prev.capabilities ?? {}),
                    verification: ensureVerification(prev),
                  },
                }));
              }}
              className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
            >
              <option value="Conditional">Conditional</option>
              <option value="Mandatory">Mandatory</option>
              <option value="Optional">Optional</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
              Applicable employee category / role
            </label>
            <select
              value={roles.join(',')}
              onChange={(e) => {
                const selected = e.target.value
                  .split(',')
                  .map((x) => x.trim())
                  .filter(Boolean);
                patchCheck({
                  applicableRoles: selected,
                  cmaRequirement: selected.some((r) =>
                    ['CMA', 'Finance', 'Treasury', 'Credit', 'Compliance', 'Regulated Finance'].includes(
                      r,
                    ),
                  ),
                });
              }}
              className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
            >
              <option value={CMA_ROLE_PRESETS.join(',')}>
                CMA – Applicable Roles (e.g., Finance, Treasury)
              </option>
              <option value="Finance,Treasury,CMA">Finance / Treasury / CMA</option>
              <option value="Compliance">Compliance only</option>
              <option value={CMA_ROLE_PRESETS.join(',')}>All CMA-regulated roles</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CMA_ROLE_PRESETS.map((role) => {
            const on = roles.includes(role);
            return (
              <button
                key={role}
                type="button"
                onClick={() => {
                  const next = on ? roles.filter((r) => r !== role) : [...roles, role];
                  patchCheck({
                    applicableRoles: next,
                    cmaRequirement: next.length > 0,
                  });
                }}
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[10px] font-medium',
                  on
                    ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                    : 'border-[var(--gob-border)] text-[var(--gob-text-muted)]',
                )}
              >
                {role}
              </button>
            );
          })}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle
            label="Candidate can see this stage"
            checked={candidateVisible}
            onChange={onCandidateVisibleChange}
          />
          <Toggle
            label="Candidate consent required"
            checked={verification.requireCandidateConsent}
            onChange={(v) => patchVerification({ requireCandidateConsent: v })}
          />
          <Toggle
            label="Report upload required"
            checked={check.candidateReportUploadRequired ?? true}
            onChange={(v) => patchCheck({ candidateReportUploadRequired: v })}
          />
          <Toggle
            label="Legal / Compliance approval"
            checked={check.legalComplianceApprovalRequired ?? false}
            onChange={(v) => patchCheck({ legalComplianceApprovalRequired: v })}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="2. Report Processing"
        description="PDF extraction path used when the candidate uploads an AECB report."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle
            label="Automatic PDF extraction"
            checked={check.automaticExtractionEnabled ?? false}
            onChange={(v) => patchCheck({ automaticExtractionEnabled: v })}
          />
          <Toggle
            label="OCR fallback (for scanned PDFs)"
            checked={check.ocrFallbackEnabled ?? false}
            onChange={(v) => patchCheck({ ocrFallbackEnabled: v })}
          />
          <Toggle
            label="Manual review fallback"
            checked={check.manualReviewFallbackEnabled ?? true}
            onChange={(v) => patchCheck({ manualReviewFallbackEnabled: v })}
          />
          <Toggle
            label="Notify recruiter after upload"
            checked={check.notifyRecruiterOnUpload ?? true}
            onChange={(v) => patchCheck({ notifyRecruiterOnUpload: v })}
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
              Provider
            </label>
            <select
              value={
                verification.providerType === 'API'
                  ? 'api'
                  : check.automaticExtractionEnabled
                    ? 'pdf-ocr'
                    : 'manual'
              }
              onChange={(e) => {
                const v = e.target.value;
                const checks = [...verification.checks];
                if (v === 'pdf-ocr') {
                  checks[checkIdx] = {
                    ...check,
                    automaticExtractionEnabled: true,
                    pdfTextExtractionEnabled: true,
                    ocrFallbackEnabled: true,
                  };
                  commitVerification({
                    ...verification,
                    providerType: 'Manual',
                    providerName: 'AECB (Al Etihad Credit Bureau — Upload + Extraction)',
                    checks,
                  });
                } else if (v === 'api') {
                  commitVerification({
                    ...verification,
                    providerType: 'API',
                    providerName: 'AECB Authorized Adapter',
                  });
                } else {
                  checks[checkIdx] = {
                    ...check,
                    automaticExtractionEnabled: false,
                  };
                  commitVerification({
                    ...verification,
                    providerType: 'Manual',
                    providerName: 'AECB Manual Review',
                    checks,
                  });
                }
              }}
              className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
            >
              <option value="pdf-ocr">PDF extraction + OCR fallback</option>
              <option value="api">Authorized AECB API adapter</option>
              <option value="manual">Manual review only</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
              Supported file types
            </label>
            <select
              value={fileFormats.join(',')}
              onChange={(e) => {
                const formats =
                  e.target.value === 'PDF'
                    ? ['PDF']
                    : e.target.value.split(',').map((x) => x.trim());
                onChange((prev) => ({
                  ...prev,
                  documents: syncAecbReportFormats(prev, formats),
                  documentRules: {
                    ...(prev.documentRules ?? {
                      allowMultipleUploads: false,
                      defaultMaxFileSizeMb: 5,
                      defaultAllowedFormats: formats,
                    }),
                    defaultAllowedFormats: formats,
                  },
                  capabilities: {
                    ...(prev.capabilities ?? {}),
                    verification: ensureVerification(prev),
                  },
                }));
              }}
              className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
            >
              <option value="PDF">PDF</option>
              <option value="PDF,JPG,PNG">PDF, JPG, PNG</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-[11px] text-[var(--gob-text-secondary)]">
          <input
            type="checkbox"
            className="accent-[var(--gob-gold)]"
            checked={check.pdfTextExtractionEnabled ?? true}
            onChange={(e) => patchCheck({ pdfTextExtractionEnabled: e.target.checked })}
          />
          Enable native PDF text extraction before OCR
        </label>
      </SectionCard>

      <SectionCard
        title="3. Credit score eligibility rules"
        description="Rules are evaluated top to bottom (priority). First match wins."
        action={
          <button
            type="button"
            onClick={() => {
              const rules = [...scoreRules];
              rules.push({
                id: `rule-${Date.now()}`,
                priority: rules.length + 1,
                name: 'New Rule',
                conditionType: 'GreaterOrEqual',
                minScore: 700,
                maxScore: null,
                eligibilityResult: 'CLEAR',
                active: true,
              });
              patchRules(rules);
            }}
            className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px]"
          >
            <Plus className="size-3" /> Add Rule
          </button>
        }
      >
        <div className="gob-scrollbar overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-[var(--gob-border)] text-left text-[10px] text-[var(--gob-text-muted)]">
                <th className="px-1.5 py-1.5">Priority</th>
                <th className="px-1.5 py-1.5">When credit score</th>
                <th className="px-1.5 py-1.5">Threshold</th>
                <th className="px-1.5 py-1.5">System result</th>
                <th className="px-1.5 py-1.5 text-center">Active</th>
                <th className="px-1.5 py-1.5" />
              </tr>
            </thead>
            <tbody>
              {scoreRules.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-2 py-6 text-center text-[var(--gob-text-muted)]"
                  >
                    No rules yet. Add CMA defaults with + Add Rule.
                  </td>
                </tr>
              ) : (
                scoreRules.map((rule, rIdx) => (
                  <tr key={rule.id} className="border-b border-[var(--gob-border)]/70">
                    <td className="px-1.5 py-1.5">
                      <input
                        type="number"
                        min={1}
                        value={rule.priority}
                        onChange={(e) => {
                          const rules = [...scoreRules];
                          rules[rIdx] = {
                            ...rule,
                            priority: Number(e.target.value) || 1,
                          };
                          patchRules(rules);
                        }}
                        className="gob-input h-7 w-14 rounded-md px-1.5"
                      />
                    </td>
                    <td className="px-1.5 py-1.5">
                      <select
                        value={rule.conditionType}
                        onChange={(e) => {
                          const rules = [...scoreRules];
                          rules[rIdx] = { ...rule, conditionType: e.target.value };
                          patchRules(rules);
                        }}
                        className="gob-input h-7 rounded-md px-1.5"
                      >
                        <option value="GreaterOrEqual">Greater than or equal to</option>
                        <option value="Equals">Equal to</option>
                        <option value="Between">Between</option>
                        <option value="MissingOrUncertain">
                          Score unavailable / extraction uncertain
                        </option>
                      </select>
                    </td>
                    <td className="px-1.5 py-1.5">
                      {rule.conditionType === 'MissingOrUncertain' ? (
                        <span className="text-[10px] text-[var(--gob-text-muted)]">—</span>
                      ) : rule.conditionType === 'Between' ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={rule.minScore ?? ''}
                            onChange={(e) => {
                              const rules = [...scoreRules];
                              rules[rIdx] = {
                                ...rule,
                                minScore: e.target.value ? Number(e.target.value) : null,
                              };
                              patchRules(rules);
                            }}
                            className="gob-input h-7 w-16 rounded-md px-1.5"
                          />
                          <span className="text-[var(--gob-text-muted)]">to</span>
                          <input
                            type="number"
                            value={rule.maxScore ?? ''}
                            onChange={(e) => {
                              const rules = [...scoreRules];
                              rules[rIdx] = {
                                ...rule,
                                maxScore: e.target.value ? Number(e.target.value) : null,
                              };
                              patchRules(rules);
                            }}
                            className="gob-input h-7 w-16 rounded-md px-1.5"
                          />
                        </div>
                      ) : (
                        <input
                          type="number"
                          value={rule.minScore ?? ''}
                          onChange={(e) => {
                            const rules = [...scoreRules];
                            const val = e.target.value ? Number(e.target.value) : null;
                            rules[rIdx] = {
                              ...rule,
                              minScore: val,
                              maxScore:
                                rule.conditionType === 'Equals' ? val : rule.maxScore,
                            };
                            patchRules(rules);
                          }}
                          className="gob-input h-7 w-20 rounded-md px-1.5"
                        />
                      )}
                    </td>
                    <td className="px-1.5 py-1.5">
                      <select
                        value={rule.eligibilityResult}
                        onChange={(e) => {
                          const rules = [...scoreRules];
                          rules[rIdx] = { ...rule, eligibilityResult: e.target.value };
                          patchRules(rules);
                        }}
                        className={cn(
                          'h-7 rounded-md border px-1.5 font-semibold',
                          resultBadgeClass(rule.eligibilityResult),
                        )}
                      >
                        <option value="CLEAR">CLEAR</option>
                        <option value="REVIEW">REVIEW</option>
                        <option value="MANUAL_REVIEW">MANUAL REVIEW</option>
                      </select>
                    </td>
                    <td className="px-1.5 py-1.5 text-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={rule.active ?? true}
                        data-checked={(rule.active ?? true) ? 'true' : 'false'}
                        onClick={() => {
                          const rules = [...scoreRules];
                          rules[rIdx] = { ...rule, active: !(rule.active ?? true) };
                          patchRules(rules);
                        }}
                        className="gob-switch mx-auto"
                      >
                        <span className="gob-switch-thumb" />
                      </button>
                    </td>
                    <td className="px-1.5 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => patchRules(scoreRules.filter((r) => r.id !== rule.id))}
                        className="text-red-400 hover:text-red-300"
                        aria-label="Delete rule"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard
        title="4. Exception & approval"
        description="MD / Compliance override when score rules do not auto-clear."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle
            label="Allow exception"
            checked={verification.allowExceptionOverride}
            onChange={(v) =>
              patchVerification({
                allowExceptionOverride: v,
              })
            }
          />
          <Toggle
            label="Approval required"
            checked={
              (verification.requireMdApprovalForException ?? true) ||
              (check.requireMdApprovalOnException ?? true)
            }
            onChange={(v) => {
              const checks = [...verification.checks];
              checks[checkIdx] = { ...check, requireMdApprovalOnException: v };
              commitVerification({
                ...verification,
                requireMdApprovalForException: v,
                checks,
              });
            }}
          />
          <Toggle
            label="Reason mandatory"
            checked={config.basic.allowExceptions || config.approvals.requireCommentsOnReject}
            onChange={(v) =>
              onChange((prev) => ({
                ...prev,
                basic: { ...prev.basic, allowExceptions: v },
                approvals: {
                  ...prev.approvals,
                  allowExceptionApproval: v || prev.approvals.allowExceptionApproval,
                  requireCommentsOnReject: v,
                },
                capabilities: {
                  ...(prev.capabilities ?? {}),
                  verification: ensureVerification(prev),
                },
              }))
            }
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
              Approval evidence
            </label>
            <select
              value={evidenceLabel}
              onChange={(e) => {
                const requiresEvidence = e.target.value !== EVIDENCE_OPTIONS[3];
                const checks = [...verification.checks];
                checks[checkIdx] = {
                  ...check,
                  requireMdApprovalOnException: requiresEvidence,
                };
                commitVerification({
                  ...verification,
                  requireMdApprovalForException: requiresEvidence,
                  checks,
                });
              }}
              className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
            >
              {EVIDENCE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
              Approver role
            </label>
            <select
              value={
                config.basic.exceptionApprover ||
                config.approvals.exceptionApproverRole ||
                APPROVER_ROLE_OPTIONS[0]
              }
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  basic: {
                    ...prev.basic,
                    allowExceptions: true,
                    exceptionApprover: e.target.value,
                  },
                  approvals: {
                    ...prev.approvals,
                    allowExceptionApproval: true,
                    exceptionApproverRole: e.target.value,
                  },
                  capabilities: {
                    ...(prev.capabilities ?? {}),
                    verification: ensureVerification(prev),
                  },
                }))
              }
              className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
            >
              {APPROVER_ROLE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="5. Employee conversion gate"
        description="Whether AECB clearance blocks Convert to Employee for CMA-required roles."
      >
        <Toggle
          label="Gate employee conversion"
          checked={check.blockEmployeeConversion ?? false}
          onChange={(v) =>
            patchCheck({
              blockEmployeeConversion: v,
            })
          }
        />
        <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200/90">
          ON for applicable CMA-required roles. When AECB is not required for the role, this gate is
          not applied. UAE packs still use BGV as the primary conversion gate unless this toggle is
          enabled for AECB.
        </div>
        <label className="flex items-center gap-2 text-[11px] text-[var(--gob-text-secondary)]">
          <input
            type="checkbox"
            className="accent-[var(--gob-gold)]"
            checked={verification.enforceCountryConvertGate ?? true}
            onChange={(e) =>
              patchVerification({ enforceCountryConvertGate: e.target.checked })
            }
          />
          Enforce country convert-gate policy for verification checks
        </label>
      </SectionCard>

      <SectionCard
        title="6. Candidate instructions"
        description="Shown to the candidate on the AECB portal stage."
      >
        <textarea
          rows={4}
          value={config.instructions?.duringStage ?? DEFAULT_AECB_INSTRUCTION}
          onChange={(e) =>
            onChange((prev) => ({
              ...prev,
              instructions: {
                ...(prev.instructions ?? {}),
                duringStage: e.target.value,
                uploadInstructions: e.target.value,
              },
              capabilities: {
                ...(prev.capabilities ?? {}),
                verification: ensureVerification(prev),
              },
            }))
          }
          className="gob-input min-h-[96px] w-full rounded-lg px-3 py-2 text-xs leading-relaxed"
          placeholder={DEFAULT_AECB_INSTRUCTION}
        />
        {verification.requireCandidateConsent && (
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
              Consent text
            </label>
            <textarea
              rows={2}
              value={verification.consentText ?? ''}
              onChange={(e) => patchVerification({ consentText: e.target.value })}
              className="gob-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>
        )}
      </SectionCard>
    </div>
  );
}
