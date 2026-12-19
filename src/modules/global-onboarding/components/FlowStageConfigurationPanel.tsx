import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Layers,
  Plus,
  Save,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/utils/cn';

import { STAGE_OWNER_OPTIONS } from '../constants/globalOnboarding.constants';
import {
  isActivityConfigured,
  resolveStageActivitiesFromConfig,
} from '../constants/stageActivityRegistry';
import {
  useGobStageConfiguration,
  useSaveGobStageConfiguration,
} from '../hooks/useGlobalOnboarding';
import type { GobStage } from '../types/globalOnboarding.types';
import {
  createEmptyStructuredConfig,
  STAGE_TYPE_OPTIONS,
  type GobStructuredStageConfig,
} from '../types/stageConfiguration.types';
import { DocumentRequirementsEditor } from './configure-pack/DocumentRequirementsEditor';
import { DynamicFormBuilder } from './configure-pack/DynamicFormBuilder';
import { StageActivityConfigurationPanel } from './configure-pack/StageActivityConfigurationPanel';
import {
  ApprovalsEditor,
  CompletionCriteriaEditor,
  ConditionsBuilder,
  DependenciesEditor,
  InstructionsEditor,
  ValidationRulesEditor,
} from './configure-pack/StageRuleEditors';
import { StageIcon } from './StageIcon';

const FORMAT_PRESETS = [
  { label: 'JPG, PNG, PDF', value: ['JPG', 'PNG', 'PDF'] },
  { label: 'PDF Only', value: ['PDF'] },
  { label: 'JPG, PNG', value: ['JPG', 'PNG'] },
  { label: 'PDF, JPG, JPEG, PNG, DOC, DOCX', value: ['PDF', 'JPG', 'JPEG', 'PNG', 'DOC', 'DOCX'] },
];

export interface GobVisibleMappedSections {
  showForms: boolean;
  showDocuments: boolean;
  showActivities: boolean;
}

/**
 * Determines which mapped configuration blocks should be displayed immediately
 * inside the unified Right Stage Configuration Drawer (no 10-tab bar).
 */
export function resolveVisibleMappedSections(
  stageCode: string,
  stageType: string,
  config: GobStructuredStageConfig,
): GobVisibleMappedSections {
  const code = (stageCode || '').toUpperCase();
  const type = (stageType || '').toLowerCase();

  const hasFormFields = (config.formFields ?? []).length > 0;
  const hasDocuments = (config.documents ?? []).length > 0;
  const caps = config.capabilities ?? {};
  const hasAnyCapability = Boolean(
    caps.policies?.enabled ||
      caps.videos?.enabled ||
      caps.quiz?.enabled ||
      caps.acknowledgement?.enabled ||
      caps.eSign?.enabled ||
      caps.photo?.enabled ||
      caps.verification?.enabled ||
      caps.tasks?.enabled ||
      caps.integration?.enabled ||
      caps.customActivity?.enabled,
  );

  const showForms =
    hasFormFields ||
    code === 'CANDIDATE_REGISTRATION' ||
    code === 'IDENTITY_DOCUMENTS' ||
    code === 'EDUCATION' ||
    code === 'EMPLOYMENT' ||
    code === 'PAYROLL_SETUP' ||
    code === 'INDUCTION' ||
    type === 'form' ||
    type.includes('induction');

  const showDocuments =
    hasDocuments ||
    code === 'IDENTITY_DOCUMENTS' ||
    code === 'EDUCATION' ||
    code === 'EMPLOYMENT' ||
    code === 'PCC_CONDITIONAL' ||
    code === 'OFFER_ROLLOUT' ||
    type.includes('document');

  const showActivities =
    hasAnyCapability ||
    code === 'INDUCTION' ||
    code === 'PHOTO_CAPTURE' ||
    code === 'ESIGN' ||
    code === 'OFFER_ACCEPTANCE' ||
    code === 'FINAL_CHECKLIST' ||
    code === 'CREDIT_CHECK_CIBIL' ||
    code === 'AECB_OPTIONAL' ||
    code === 'COMPLIANCE' ||
    code === 'BACKGROUND_VERIFICATION' ||
    code === 'IT_INFRASTRUCTURE' ||
    code === 'ADMINISTRATION' ||
    code === 'EMPLOYEE_ID' ||
    code === 'PROTECTION' ||
    code === 'SHORTLISTING' ||
    code === 'OFFER_ROLLOUT' ||
    code === 'PAYROLL_SETUP' ||
    code === 'PCC_CONDITIONAL' ||
    type.includes('photo') ||
    type === 'esign' ||
    (!showForms && !showDocuments);

  return { showForms, showDocuments, showActivities };
}

type AdvancedRuleKey =
  | 'instructions'
  | 'validation'
  | 'conditions'
  | 'dependencies'
  | 'approvals'
  | 'completion';

interface FlowStageConfigurationPanelProps {
  configurationId: string;
  countryName: string;
  stage: GobStage;
  allStages: GobStage[];
  onDirtyChange?: (dirty: boolean) => void;
  onClose: () => void;
}

export function FlowStageConfigurationPanel({
  configurationId,
  countryName,
  stage,
  allStages,
  onDirtyChange,
  onClose,
}: FlowStageConfigurationPanelProps) {
  const [name, setName] = useState(stage.name);
  const [stageType, setStageType] = useState(stage.stageType);
  const [description, setDescription] = useState(stage.description);
  const [iconKey, setIconKey] = useState(stage.iconKey);
  const [stageOwner, setStageOwner] = useState(stage.stageOwner);
  const [isEnabled, setIsEnabled] = useState(stage.isEnabled);
  const [isMandatory, setIsMandatory] = useState(stage.isMandatory);
  const [candidateVisible, setCandidateVisible] = useState(stage.candidateVisible);
  const [config, setConfig] = useState<GobStructuredStageConfig>(() =>
    createEmptyStructuredConfig(),
  );
  const [dirty, setDirty] = useState(false);

  // Allow HR to optionally reveal Forms or Documents block on stages that don't start with them
  const [forceShowForms, setForceShowForms] = useState(false);
  const [forceShowDocuments, setForceShowDocuments] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [activeAdvancedRule, setActiveAdvancedRule] = useState<AdvancedRuleKey>('instructions');

  const formsSectionRef = useRef<HTMLDivElement | null>(null);
  const docsSectionRef = useRef<HTMLDivElement | null>(null);

  const stageConfigQuery = useGobStageConfiguration(configurationId, stage.id);
  const saveMut = useSaveGobStageConfiguration();

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    setForceShowForms(false);
    setForceShowDocuments(false);
    setAdvancedOpen(false);
  }, [stage.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (dirty && !window.confirm('You have unsaved stage changes. Discard them and close?')) {
          return;
        }
        setDirty(false);
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [dirty, onClose]);

  // Hydrate full structured config from backend
  useEffect(() => {
    const data = stageConfigQuery.data;
    if (!data) return;
    const defaults = createEmptyStructuredConfig();
    setName(data.name);
    setStageType(data.stageType);
    setDescription(data.description);
    setIconKey(data.iconKey || stage.iconKey);
    setStageOwner(data.stageOwner || 'HR Admin');
    setIsEnabled(data.isEnabled);
    setIsMandatory(data.isMandatory);
    setCandidateVisible(data.candidateVisible);
    setConfig({
      ...defaults,
      ...(data.config ?? defaults),
      documentRules: data.config?.documentRules ?? defaults.documentRules,
      completionCriteria: data.config?.completionCriteria ?? defaults.completionCriteria,
    });
    setDirty(false);
  }, [stageConfigQuery.data, stage.iconKey]);

  function patchConfig(patch: Partial<GobStructuredStageConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  }

  async function handleSave(closeAfter: boolean) {
    if (!name.trim()) {
      toast.error('Stage Name is required.');
      return;
    }
    try {
      await saveMut.mutateAsync({
        configurationId,
        stageId: stage.id,
        payload: {
          name: name.trim(),
          description: description.trim(),
          stageType,
          iconKey,
          isEnabled,
          isMandatory,
          isConditional: (config.conditions?.rules?.length ?? 0) > 0,
          conditionSummary: config.conditions?.summary ?? null,
          candidateVisible,
          stageOwner,
          instructions: config.instructions?.duringStage ?? null,
          config,
        },
      });
      setDirty(false);
      toast.success(`Saved configuration for "${name.trim()}"`);
      if (closeAfter) onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save stage configuration.');
    }
  }

  function handleRequestClose() {
    if (dirty) {
      const ok = window.confirm('You have unsaved stage changes. Discard them and close?');
      if (!ok) return;
    }
    setDirty(false);
    onClose();
  }

  const stageTypeOptions = useMemo(
    () => Array.from(new Set([...STAGE_TYPE_OPTIONS, stageType].filter(Boolean))),
    [stageType],
  );

  const docRules = config.documentRules ?? {
    allowMultipleUploads: config.basic.allowMultipleUploads,
    defaultMaxFileSizeMb: 5,
    defaultAllowedFormats: ['JPG', 'PNG', 'PDF'],
  };

  const completionCriteria =
    config.completionCriteria ?? createEmptyStructuredConfig().completionCriteria!;

  const resolvedActivities = useMemo(
    () => resolveStageActivitiesFromConfig(stage.stageCode, stageType, config, candidateVisible),
    [stage.stageCode, stageType, config, candidateVisible],
  );
  const enabledActivities = useMemo(
    () => resolvedActivities.filter((a) => a.enabled),
    [resolvedActivities],
  );
  const configuredActivitiesCount = useMemo(
    () =>
      enabledActivities.filter(
        (a) => isActivityConfigured(a.activityType, config).configured,
      ).length,
    [enabledActivities, config],
  );
  const stageConfigStatus = !isEnabled
    ? 'Disabled'
    : enabledActivities.length > 0 && configuredActivitiesCount === enabledActivities.length
      ? 'Configured'
      : enabledActivities.length > 0
        ? 'Needs Setup'
        : 'Configured';
  const visibleSections = useMemo(
    () => resolveVisibleMappedSections(stage.stageCode, stageType, config),
    [stage.stageCode, stageType, config],
  );

  const showForms = visibleSections.showForms || forceShowForms;
  const showDocuments = visibleSections.showDocuments || forceShowDocuments;
  const showActivities = visibleSections.showActivities;

  const advancedRulesSummaryCount =
    config.validationRules.length +
    config.conditions.rules.length +
    config.dependencies.dependsOnStageIds.length +
    (config.approvals.approvalRequired ? 1 : 0);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[1px]"
      onClick={handleRequestClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Stage Configuration – ${name || stage.name}`}
        onClick={(e) => e.stopPropagation()}
        className="gob-theme flex h-full w-full max-w-[660px] flex-col border-l border-[var(--gob-gold-soft-border)] bg-[var(--gob-bg-panel)] shadow-2xl"
      >
        {/* Sticky Drawer Header */}
        <div className="border-b border-[var(--gob-border)] px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="gob-icon-badge mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg">
                <StageIcon iconKey={iconKey} className="size-4" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-[var(--gob-text-primary)]">
                  {name || stage.name}
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--gob-text-secondary)]">
                  <span className="rounded bg-[var(--gob-bg-secondary)] px-1.5 py-0 font-mono text-[10px] text-[var(--gob-gold-light)]">
                    {stage.stageCode}
                  </span>
                  <span>·</span>
                  <span>{countryName}</span>
                  <span>·</span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0 text-[10px] font-medium',
                      stageConfigStatus === 'Configured'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : stageConfigStatus === 'Disabled'
                          ? 'bg-[var(--gob-bg-card-hover)] text-[var(--gob-text-secondary)]'
                          : 'bg-amber-500/15 text-amber-300',
                    )}
                  >
                    {stageConfigStatus}
                  </span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0 text-[10px] font-medium',
                      isMandatory
                        ? 'bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                        : 'bg-[var(--gob-bg-secondary)] text-[var(--gob-text-muted)]',
                    )}
                  >
                    {isMandatory ? 'Mandatory' : 'Optional'}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Close Stage Configuration"
              className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-gold-soft-border)] hover:text-[var(--gob-text-primary)]"
            >
              <X className="size-3.5" />
            </button>
          </div>

          {/* Stage config counts (legacy "Mapped: …" labels removed from UI) */}
          <div className="mt-2 flex flex-wrap items-center justify-end gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)]/50 px-2.5 py-1.5 text-[11px]">
            <span className="text-[10px] text-[var(--gob-text-secondary)]">
              {config.formSections.length} sec · {config.formFields.length} fields ·{' '}
              {config.documents.length} docs · {enabledActivities.length} activities
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[11px]">
              {dirty ? (
                <span className="font-medium text-amber-300">● Unsaved changes</span>
              ) : (
                <span className="text-emerald-300/80">✓ Synced with database</span>
              )}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[var(--gob-text-primary)]">
                Enable Stage
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isEnabled}
                data-checked={isEnabled ? 'true' : 'false'}
                onClick={() => {
                  setIsEnabled((v) => !v);
                  setDirty(true);
                }}
                className="gob-switch"
              >
                <span className="gob-switch-thumb" />
              </button>
            </div>
          </div>
        </div>

        {/* Unified Single Configuration Body (No 10-Tab Bar) */}
        <div className="gob-scrollbar flex-1 space-y-4 overflow-y-auto p-4">
          {stageConfigQuery.isLoading ? (
            <div className="space-y-3">
              <div className="h-12 animate-pulse rounded-lg bg-[var(--gob-bg-card)]" />
              <div className="h-32 animate-pulse rounded-lg bg-[var(--gob-bg-card)]" />
              <div className="h-32 animate-pulse rounded-lg bg-[var(--gob-bg-card)]" />
            </div>
          ) : (
            <>
              {/* 1. Compact Stage Settings Strip */}
              <section className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-3.5 space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                      Stage Name *
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setDirty(true);
                      }}
                      className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                      Stage Owner
                    </label>
                    <select
                      value={stageOwner}
                      onChange={(e) => {
                        setStageOwner(e.target.value);
                        setDirty(true);
                      }}
                      className="gob-input h-8 w-full rounded-lg px-2 text-xs"
                    >
                      {STAGE_OWNER_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gob-border)] pt-2.5">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--gob-text-primary)]">
                      <input
                        type="checkbox"
                        checked={isMandatory}
                        onChange={(e) => {
                          setIsMandatory(e.target.checked);
                          setDirty(true);
                        }}
                        className="accent-[#D4AF37]"
                      />
                      Mandatory
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--gob-text-primary)]">
                      <input
                        type="checkbox"
                        checked={candidateVisible}
                        onChange={(e) => {
                          setCandidateVisible(e.target.checked);
                          setDirty(true);
                        }}
                        className="accent-[#D4AF37]"
                      />
                      Candidate Visible
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--gob-text-primary)]">
                      <input
                        type="checkbox"
                        checked={config.basic.requireHrReview}
                        onChange={(e) =>
                          patchConfig({
                            basic: { ...config.basic, requireHrReview: e.target.checked },
                          })
                        }
                        className="accent-[#D4AF37]"
                      />
                      HR Review Required
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[var(--gob-text-muted)]">SLA:</span>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={config.basic.dueDays ?? ''}
                      placeholder="Days"
                      onChange={(e) =>
                        patchConfig({
                          basic: {
                            ...config.basic,
                            dueDays: e.target.value ? Number(e.target.value) : null,
                          },
                        })
                      }
                      className="gob-input h-7 w-16 rounded-md px-2 text-xs"
                    />
                  </div>
                </div>
              </section>

              {/* 2. Mapped Form Sections & Fields (Directly Displayed) */}
              {showForms && (
                <section
                  ref={formsSectionRef}
                  className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--gob-border)] pb-2">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="size-4 text-[var(--gob-gold)]" />
                      <div>
                        <h3 className="text-xs font-semibold text-[var(--gob-text-primary)]">
                          Mapped Form Sections &amp; Fields
                        </h3>
                        <p className="text-[10px] text-[var(--gob-text-muted)]">
                          {config.formSections.length} section(s) · {config.formFields.length}{' '}
                          field(s) mapped to this stage
                        </p>
                      </div>
                    </div>
                  </div>
                  <DynamicFormBuilder
                    fields={config.formFields}
                    sections={config.formSections}
                    sectionConfigs={config.formSectionConfigs}
                    onChangeFields={(fields) => patchConfig({ formFields: fields })}
                    onChangeSections={(sections) => patchConfig({ formSections: sections })}
                    onChangeSectionConfigs={(formSectionConfigs) =>
                      patchConfig({ formSectionConfigs })
                    }
                  />
                </section>
              )}

              {/* 3. Mapped Document Requirements (Directly Displayed) */}
              {showDocuments && (
                <section
                  ref={docsSectionRef}
                  className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--gob-border)] pb-2">
                    <div className="flex items-center gap-2">
                      <FileText className="size-4 text-[var(--gob-gold)]" />
                      <div>
                        <h3 className="text-xs font-semibold text-[var(--gob-text-primary)]">
                          Mapped Document Requirements
                        </h3>
                        <p className="text-[10px] text-[var(--gob-text-muted)]">
                          {config.documents.length} document requirement(s) configured for{' '}
                          {countryName}
                        </p>
                      </div>
                    </div>
                  </div>

                  <DocumentRequirementsEditor
                    documents={config.documents}
                    onChange={(documents) => patchConfig({ documents })}
                  />

                  <div className="grid gap-2.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
                        Default Max File Size
                      </label>
                      <select
                        value={docRules.defaultMaxFileSizeMb}
                        onChange={(e) =>
                          patchConfig({
                            documentRules: {
                              ...docRules,
                              defaultMaxFileSizeMb: Number(e.target.value),
                            },
                          })
                        }
                        className="gob-input h-7 w-full rounded-md px-2 text-xs"
                      >
                        {[2, 5, 10, 15, 25, 50].map((mb) => (
                          <option key={mb} value={mb}>
                            {mb} MB
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
                        Allowed File Formats
                      </label>
                      <select
                        value={(docRules.defaultAllowedFormats ?? ['JPG', 'PNG', 'PDF']).join(', ')}
                        onChange={(e) => {
                          const found = FORMAT_PRESETS.find(
                            (p) => p.value.join(', ') === e.target.value,
                          );
                          patchConfig({
                            documentRules: {
                              ...docRules,
                              defaultAllowedFormats: found?.value ?? ['JPG', 'PNG', 'PDF'],
                            },
                          });
                        }}
                        className="gob-input h-7 w-full rounded-md px-2 text-xs"
                      >
                        {FORMAT_PRESETS.map((p) => (
                          <option key={p.label} value={p.value.join(', ')}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>
              )}

              {/* 4. Mapped Stage Activities & Capabilities (Directly Displayed) */}
              {showActivities && (
                <section className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--gob-border)] pb-2">
                    <div className="flex items-center gap-2">
                      <Layers className="size-4 text-[var(--gob-gold)]" />
                      <div>
                        <h3 className="text-xs font-semibold text-[var(--gob-text-primary)]">
                          Mapped Stage Activities
                        </h3>
                        <p className="text-[10px] text-[var(--gob-text-muted)]">
                          {enabledActivities.length} active activity mapping(s) on this stage
                        </p>
                      </div>
                    </div>
                  </div>
                  <StageActivityConfigurationPanel
                    stageName={name}
                    stageCode={stage.stageCode}
                    stageType={stageType}
                    stageOwner={stageOwner}
                    isMandatory={isMandatory}
                    candidateVisible={candidateVisible}
                    config={config}
                    inlineEditorsByDefault
                    hideFormAndDocCards={showForms || showDocuments}
                    onChangeConfig={(nextCfg) => {
                      setConfig(nextCfg);
                      setDirty(true);
                    }}
                    onNavigateTab={(target) => {
                      if (target === 'forms') {
                        setForceShowForms(true);
                        setTimeout(
                          () => formsSectionRef.current?.scrollIntoView({ behavior: 'smooth' }),
                          50,
                        );
                      } else if (target === 'documents') {
                        setForceShowDocuments(true);
                        setTimeout(
                          () => docsSectionRef.current?.scrollIntoView({ behavior: 'smooth' }),
                          50,
                        );
                      }
                    }}
                  />
                </section>
              )}

              {/* Quick-add buttons if HR wants to attach Forms or Documents to a stage that doesn't have them yet */}
              {(!showForms || !showDocuments) && (
                <div className="flex flex-wrap items-center gap-2">
                  {!showForms && (
                    <button
                      type="button"
                      onClick={() => setForceShowForms(true)}
                      className="gob-btn-ghost inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--gob-border)] px-2.5 text-[11px]"
                    >
                      <Plus className="size-3 text-[var(--gob-gold)]" />
                      Add Form Sections / Fields
                    </button>
                  )}
                  {!showDocuments && (
                    <button
                      type="button"
                      onClick={() => setForceShowDocuments(true)}
                      className="gob-btn-ghost inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--gob-border)] px-2.5 text-[11px]"
                    >
                      <Plus className="size-3 text-[var(--gob-gold)]" />
                      Add Document Requirements
                    </button>
                  )}
                </div>
              )}

              {/* 5. Collapsed Advanced Rules Accordion (Preserves all existing JSON rules cleanly) */}
              <section className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)]">
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((v) => !v)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--gob-text-secondary)]">
                    <SlidersHorizontal className="size-3.5 text-[var(--gob-gold)]" />
                    Advanced Stage Rules
                    {advancedRulesSummaryCount > 0 && (
                      <span className="rounded bg-[var(--gob-gold-soft)] px-1.5 py-0 text-[10px] text-[var(--gob-gold-light)]">
                        {advancedRulesSummaryCount} configured
                      </span>
                    )}
                  </span>
                  {advancedOpen ? (
                    <ChevronDown className="size-4 text-[var(--gob-text-muted)]" />
                  ) : (
                    <ChevronRight className="size-4 text-[var(--gob-text-muted)]" />
                  )}
                </button>

                {advancedOpen && (
                  <div className="space-y-3 border-t border-[var(--gob-border)] p-3.5">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
                          Stage Type
                        </label>
                        <select
                          value={stageType}
                          onChange={(e) => {
                            setStageType(e.target.value);
                            setDirty(true);
                          }}
                          className="gob-input h-8 w-full rounded-lg px-2 text-xs"
                        >
                          {stageTypeOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
                          Rule Section
                        </label>
                        <select
                          value={activeAdvancedRule}
                          onChange={(e) =>
                            setActiveAdvancedRule(e.target.value as AdvancedRuleKey)
                          }
                          className="gob-input h-8 w-full rounded-lg px-2 text-xs"
                        >
                          <option value="instructions">Candidate &amp; HR Instructions</option>
                          <option value="validation">
                            Validation Rules ({config.validationRules.length})
                          </option>
                          <option value="conditions">
                            Conditions ({config.conditions.rules.length})
                          </option>
                          <option value="dependencies">
                            Dependencies ({config.dependencies.dependsOnStageIds.length})
                          </option>
                          <option value="approvals">
                            Approvals ({config.approvals.approvalRequired ? 'Enabled' : 'Off'})
                          </option>
                          <option value="completion">Completion Criteria</option>
                        </select>
                      </div>
                    </div>

                    {activeAdvancedRule === 'instructions' && (
                      <InstructionsEditor
                        instructions={config.instructions}
                        onChange={(instructions) => patchConfig({ instructions })}
                      />
                    )}
                    {activeAdvancedRule === 'validation' && (
                      <ValidationRulesEditor
                        rules={config.validationRules}
                        onChange={(rules) => patchConfig({ validationRules: rules })}
                      />
                    )}
                    {activeAdvancedRule === 'conditions' && (
                      <ConditionsBuilder
                        conditions={config.conditions}
                        customFieldNames={config.formFields.map((f) => f.label)}
                        onChange={(conditions) => patchConfig({ conditions })}
                      />
                    )}
                    {activeAdvancedRule === 'dependencies' && (
                      <DependenciesEditor
                        currentStageId={stage.id}
                        allStages={allStages}
                        dependencies={config.dependencies}
                        onChange={(dependencies) => patchConfig({ dependencies })}
                      />
                    )}
                    {activeAdvancedRule === 'approvals' && (
                      <ApprovalsEditor
                        approvals={config.approvals}
                        onChange={(approvals) => patchConfig({ approvals })}
                      />
                    )}
                    {activeAdvancedRule === 'completion' && (
                      <CompletionCriteriaEditor
                        criteria={completionCriteria}
                        onChange={(next) => patchConfig({ completionCriteria: next })}
                      />
                    )}
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        {/* Sticky Drawer Footer: Cancel | Save | Save & Close */}
        <div className="flex items-center justify-end gap-2 border-t border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-4 py-3">
          <button
            type="button"
            onClick={handleRequestClose}
            className="gob-btn-ghost h-8 rounded-lg px-3.5 text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saveMut.isPending}
            onClick={() => void handleSave(false)}
            className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium disabled:opacity-40"
          >
            <Save className="size-3.5" />
            {saveMut.isPending ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            disabled={saveMut.isPending}
            onClick={() => void handleSave(true)}
            className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs disabled:opacity-40"
          >
            <Check className="size-3.5 stroke-[2.5]" />
            Save &amp; Close
          </button>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
