import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams } from 'react-router';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Eye,
  GripVertical,
  MoreVertical,
  Plus,
  Rocket,
  Save,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/utils/cn';

import { AddStageDialog } from '../components/AddStageDialog';
import { DocumentRequirementsEditor } from '../components/configure-pack/DocumentRequirementsEditor';
import { DynamicFormBuilder } from '../components/configure-pack/DynamicFormBuilder';
import {
  ApprovalsEditor,
  ConditionsBuilder,
  DependenciesEditor,
  InstructionsEditor,
  ValidationRulesEditor,
} from '../components/configure-pack/StageRuleEditors';
import { FlowPreviewDialog } from '../components/FlowPreviewDialog';
import { FlowValidationPanel } from '../components/FlowValidationPanel';
import { GlobalOnboardingLayout } from '../components/GlobalOnboardingLayout';
import { CountryFlagIcon, PackStatusBadge } from '../components/PackStatusBadge';
import { PublishConfirmationDialog } from '../components/PublishConfirmationDialog';
import { StageIcon } from '../components/StageIcon';
import {
  GLOBAL_ONBOARDING_ROUTES,
  STAGE_OWNER_OPTIONS,
} from '../constants/globalOnboarding.constants';
import {
  useAddGobStage,
  useDeleteGobStage,
  useDuplicateGobStage,
  useGobConfiguration,
  useGobPackFacets,
  useGobStageConfiguration,
  useGobStageLibrary,
  usePublishGobConfiguration,
  useReorderGobStages,
  useSaveGobStageConfiguration,
  useUpdateGobConfiguration,
  useUpdateGobStage,
  useValidateGobConfiguration,
} from '../hooks/useGlobalOnboarding';
import type { GobStage, GobValidationResult } from '../types/globalOnboarding.types';
import {
  createEmptyStructuredConfig,
  STAGE_TYPE_OPTIONS,
  type GobStructuredStageConfig,
} from '../types/stageConfiguration.types';

type WizardStep = 1 | 2 | 3;
type ConfigTabKey =
  | 'basic'
  | 'documents'
  | 'forms'
  | 'validation'
  | 'conditions'
  | 'dependencies'
  | 'approvals'
  | 'instructions';

const CONFIG_TABS: Array<{ key: ConfigTabKey; label: string }> = [
  { key: 'basic', label: 'Basic Configuration' },
  { key: 'documents', label: 'Documents' },
  { key: 'forms', label: 'Forms & Fields' },
  { key: 'validation', label: 'Validation Rules' },
  { key: 'conditions', label: 'Conditions' },
  { key: 'dependencies', label: 'Dependencies' },
  { key: 'approvals', label: 'Approvals' },
  { key: 'instructions', label: 'Instructions' },
];

function getErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return 'Something went wrong while saving configuration.';
}

export default function ConfigurePackPage() {
  const { configurationId } = useParams<{ configurationId: string }>();
  const navigate = useNavigate();

  const [wizardStep, setWizardStep] = useState<WizardStep>(2);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ConfigTabKey>('basic');

  // Pack Metadata editable state
  const [packName, setPackName] = useState('');
  const [packDescription, setPackDescription] = useState('');
  const [legalEntityName, setLegalEntityName] = useState('');
  const [departmentScope, setDepartmentScope] = useState('');
  const [employeeTypeScope, setEmployeeTypeScope] = useState('');
  const [jobRoleScope, setJobRoleScope] = useState('');
  const [workLocationScope, setWorkLocationScope] = useState('');
  const [packDirty, setPackDirty] = useState(false);

  // Stage editable state
  const [stageName, setStageName] = useState('');
  const [stageType, setStageType] = useState('Document Collection');
  const [stageDescription, setStageDescription] = useState('');
  const [stageOwner, setStageOwner] = useState('HR Admin');
  const [stageEnabled, setStageEnabled] = useState(true);
  const [stageMandatory, setStageMandatory] = useState(true);
  const [candidateVisible, setCandidateVisible] = useState(true);
  const [structuredConfig, setStructuredConfig] = useState<GobStructuredStageConfig>(() =>
    createEmptyStructuredConfig(),
  );
  const [stageDirty, setStageDirty] = useState(false);

  // Drag-and-drop & overflow menu
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [optimisticStages, setOptimisticStages] = useState<GobStage[] | null>(null);
  const [openMenuStage, setOpenMenuStage] = useState<GobStage | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);

  // Modals / Drawers
  const [addStageOpen, setAddStageOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [validationResult, setValidationResult] = useState<GobValidationResult | null>(null);

  // Queries
  const configQuery = useGobConfiguration('', configurationId ?? null);
  const facetsQuery = useGobPackFacets();
  const libraryQuery = useGobStageLibrary();
  const stageConfigQuery = useGobStageConfiguration(configurationId ?? null, selectedStageId);

  // Mutations
  const updatePack = useUpdateGobConfiguration();
  const saveStageConfig = useSaveGobStageConfiguration();
  const updateStageQuick = useUpdateGobStage();
  const addStage = useAddGobStage();
  const duplicateStage = useDuplicateGobStage();
  const deleteStage = useDeleteGobStage();
  const reorderStages = useReorderGobStages();
  const validatePack = useValidateGobConfiguration();
  const publishPack = usePublishGobConfiguration();

  const configuration = configQuery.data;
  const stages = optimisticStages ?? configuration?.stages ?? [];
  const companyLabel = facetsQuery.data?.companies[0]?.label ?? 'Active Company';

  // Hydrate pack metadata when loaded
  useEffect(() => {
    if (!configuration) return;
    setPackName(configuration.name);
    setPackDescription(configuration.description ?? '');
    setLegalEntityName(configuration.legalEntityName ?? '');
    setDepartmentScope(configuration.departmentScope ?? '');
    setEmployeeTypeScope(configuration.employeeTypeScope ?? '');
    setJobRoleScope(configuration.jobRoleScope ?? '');
    setWorkLocationScope(configuration.workLocationScope ?? '');
    setPackDirty(false);
    setOptimisticStages(null);

    if (!selectedStageId && configuration.stages.length > 0) {
      const identityStage = configuration.stages.find(
        (s) => s.stageCode.toUpperCase() === 'IDENTITY_DOCUMENTS',
      );
      setSelectedStageId(identityStage?.id ?? configuration.stages[0]!.id);
    }
  }, [configuration, selectedStageId]);

  // Hydrate selected stage structured configuration when loaded
  useEffect(() => {
    const data = stageConfigQuery.data;
    if (!data) return;
    setStageName(data.name);
    setStageType(data.stageType);
    setStageDescription(data.description);
    setStageOwner(data.stageOwner || 'HR Admin');
    setStageEnabled(data.isEnabled);
    setStageMandatory(data.isMandatory);
    setCandidateVisible(data.candidateVisible);
    setStructuredConfig(data.config ?? createEmptyStructuredConfig());
    setStageDirty(false);
  }, [stageConfigQuery.data]);

  // Close row menu on outside click / scroll / escape
  useEffect(() => {
    if (!openMenuStage) return;
    const close = () => setOpenMenuStage(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [openMenuStage]);

  const selectedStage = useMemo(
    () => stages.find((s) => s.id === selectedStageId) ?? null,
    [stages, selectedStageId],
  );

  const isSaving = updatePack.isPending || saveStageConfig.isPending;
  const hasUnsaved = packDirty || stageDirty;

  async function persistCurrentWork(silent = false): Promise<boolean> {
    if (!configuration) return false;
    try {
      if (packDirty) {
        if (!packName.trim()) {
          toast.error('Pack Name is required.');
          return false;
        }
        await updatePack.mutateAsync({
          id: configuration.id,
          payload: {
            name: packName.trim(),
            description: packDescription.trim() || null,
            legalEntityName: legalEntityName.trim() || null,
            departmentScope: departmentScope.trim() || null,
            employeeTypeScope: employeeTypeScope.trim() || null,
            jobRoleScope: jobRoleScope.trim() || null,
            workLocationScope: workLocationScope.trim() || null,
            metadataJson: configuration.metadataJson,
          },
        });
        setPackDirty(false);
      }

      if (stageDirty && selectedStageId) {
        if (!stageName.trim()) {
          toast.error('Stage Name is required.');
          return false;
        }
        await saveStageConfig.mutateAsync({
          configurationId: configuration.id,
          stageId: selectedStageId,
          payload: {
            name: stageName.trim(),
            description: stageDescription.trim(),
            stageType,
            isEnabled: stageEnabled,
            isMandatory: stageMandatory,
            isConditional: (structuredConfig.conditions?.rules?.length ?? 0) > 0,
            conditionSummary: structuredConfig.conditions?.summary ?? null,
            candidateVisible,
            stageOwner,
            instructions: structuredConfig.instructions?.duringStage ?? null,
            config: structuredConfig,
          },
        });
        setStageDirty(false);
      }

      if (!silent) toast.success('Onboarding pack saved as draft');
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  }

  async function handleSelectStage(nextStageId: string) {
    if (nextStageId === selectedStageId) return;
    if (stageDirty) {
      const ok = await persistCurrentWork(true);
      if (!ok) return;
      toast.success('Previous stage changes auto-saved');
    }
    setSelectedStageId(nextStageId);
    setActiveTab('basic');
  }

  async function handleSaveAndContinue() {
    const ok = await persistCurrentWork(true);
    if (!ok || !configuration) return;

    if (wizardStep === 1) {
      setWizardStep(2);
      return;
    }

    if (wizardStep === 2) {
      try {
        const result = await validatePack.mutateAsync(configuration.id);
        setValidationResult(result);
        setWizardStep(3);
        if (!result.isValid) {
          toast.error(`Pack saved, but validation found ${result.errors.length} issue(s) to resolve.`);
        } else {
          toast.success('Configuration saved and validated');
        }
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
      return;
    }

    // Step 3 -> open publish confirmation
    setPublishOpen(true);
  }

  async function handleReorder(fromIdx: number, toIdx: number) {
    if (!configuration || fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= stages.length) {
      return;
    }
    const next = [...stages];
    const [moved] = next.splice(fromIdx, 1);
    if (!moved) return;
    next.splice(toIdx, 0, moved);
    setOptimisticStages(next.map((s, idx) => ({ ...s, sortOrder: idx + 1 })));
    try {
      await reorderStages.mutateAsync({
        configurationId: configuration.id,
        orderedStageIds: next.map((s) => s.id),
      });
      toast.success('Stage order updated');
    } catch (err) {
      setOptimisticStages(null);
      toast.error(getErrorMessage(err));
    }
  }

  async function handleToggleStage(stage: GobStage, enabled: boolean) {
    if (!configuration) return;
    setOptimisticStages(stages.map((s) => (s.id === stage.id ? { ...s, isEnabled: enabled } : s)));
    if (stage.id === selectedStageId) setStageEnabled(enabled);
    try {
      await updateStageQuick.mutateAsync({
        configurationId: configuration.id,
        stageId: stage.id,
        payload: { isEnabled: enabled },
      });
    } catch (err) {
      setOptimisticStages(null);
      toast.error(getErrorMessage(err));
    }
  }

  function updateConfigPatch(patch: Partial<GobStructuredStageConfig>) {
    setStructuredConfig((prev) => ({ ...prev, ...patch }));
    setStageDirty(true);
  }

  const showInlineDocumentsInBasic =
    structuredConfig.documents.length > 0 ||
    stageType.toLowerCase().includes('document') ||
    selectedStage?.stageCode.toUpperCase() === 'IDENTITY_DOCUMENTS';

  const stageTypeOptions = useMemo(
    () => Array.from(new Set([...STAGE_TYPE_OPTIONS, stageType].filter(Boolean))),
    [stageType],
  );

  return (
    <GlobalOnboardingLayout>
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--gob-text-secondary)]"
      >
        <Link
          to={GLOBAL_ONBOARDING_ROUTES.packs}
          className="hover:text-[var(--gob-gold-light)]"
        >
          People &amp; Onboarding
        </Link>
        <ChevronRight className="size-3 opacity-60" />
        <Link
          to={GLOBAL_ONBOARDING_ROUTES.packs}
          className="hover:text-[var(--gob-gold-light)]"
        >
          Global Onboarding
        </Link>
        <ChevronRight className="size-3 opacity-60" />
        <span className="font-medium text-[var(--gob-gold-light)]">Create / Configure Pack</span>
      </nav>

      {/* Compact Page Header */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <button
            type="button"
            onClick={() => navigate(GLOBAL_ONBOARDING_ROUTES.packs)}
            aria-label="Back to Onboarding Packs"
            className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--gob-border-strong)] bg-[var(--gob-bg-panel)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-gold-soft-border)] hover:text-[var(--gob-gold-light)]"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-[var(--gob-text-primary)]">
                Create / Configure Onboarding Pack
              </h1>
              {configuration && <PackStatusBadge status={configuration.status} />}
            </div>
            <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
              Build a reusable onboarding pack with configurable stages, documents, rules and
              approvals.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--gob-text-muted)]">
            {isSaving ? (
              <span className="text-[var(--gob-gold-light)]">Saving changes...</span>
            ) : hasUnsaved ? (
              <span className="text-amber-300">● Unsaved changes</span>
            ) : (
              <span className="text-emerald-300/85">✓ All changes saved</span>
            )}
          </span>
          <button
            type="button"
            disabled={!configuration}
            onClick={() => setPreviewOpen(true)}
            className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium disabled:opacity-40"
          >
            <Eye className="size-3.5 text-[var(--gob-gold)]" />
            Preview
          </button>
        </div>
      </header>

      {/* Horizontal 3-Step Wizard Progress matching Reference */}
      <div className="flex items-center justify-center gap-2 py-1 sm:gap-4">
        {[
          { step: 1 as WizardStep, label: 'Pack Details' },
          { step: 2 as WizardStep, label: 'Configure Flow' },
          { step: 3 as WizardStep, label: 'Review & Publish' },
        ].map((item, idx) => {
          const isCompleted = wizardStep > item.step;
          const isActive = wizardStep === item.step;
          return (
            <div key={item.step} className="flex items-center gap-2 sm:gap-4">
              <button
                type="button"
                onClick={async () => {
                  if (item.step === wizardStep) return;
                  if (hasUnsaved) {
                    const ok = await persistCurrentWork(true);
                    if (!ok) return;
                  }
                  if (item.step === 3 && configuration) {
                    try {
                      const res = await validatePack.mutateAsync(configuration.id);
                      setValidationResult(res);
                    } catch {
                      // allow opening step 3
                    }
                  }
                  setWizardStep(item.step);
                }}
                className="flex items-center gap-2 transition-opacity hover:opacity-90"
              >
                <span
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full border text-xs font-semibold',
                    isCompleted || isActive
                      ? 'border-[var(--gob-gold)] bg-[var(--gob-gold)] text-[#0B0B0D]'
                      : 'border-[var(--gob-border-strong)] bg-[var(--gob-bg-panel)] text-[var(--gob-text-secondary)]',
                  )}
                >
                  {isCompleted ? <Check className="size-3.5 stroke-[2.5]" /> : item.step}
                </span>
                <span
                  className={cn(
                    'text-xs font-medium',
                    isActive
                      ? 'text-[var(--gob-gold-light)]'
                      : isCompleted
                        ? 'text-[var(--gob-text-primary)]'
                        : 'text-[var(--gob-text-secondary)]',
                  )}
                >
                  {item.label}
                </span>
              </button>
              {idx < 2 && (
                <div
                  className={cn(
                    'hidden h-px w-16 sm:block md:w-28',
                    wizardStep > item.step ? 'bg-[var(--gob-gold)]' : 'bg-[var(--gob-border-strong)]',
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Loading / Error State */}
      {configQuery.isLoading ? (
        <div className="space-y-3">
          <div className="h-16 animate-pulse rounded-xl bg-[var(--gob-bg-panel)]" />
          <div className="grid gap-4 lg:grid-cols-[310px_minmax(0,1fr)]">
            <div className="h-[520px] animate-pulse rounded-xl bg-[var(--gob-bg-panel)]" />
            <div className="h-[520px] animate-pulse rounded-xl bg-[var(--gob-bg-panel)]" />
          </div>
        </div>
      ) : configQuery.isError || !configuration ? (
        <div className="gob-panel rounded-xl p-8 text-center">
          <p className="text-sm font-medium text-red-300">
            Could not load onboarding pack configuration.
          </p>
          <button
            type="button"
            onClick={() => navigate(GLOBAL_ONBOARDING_ROUTES.packs)}
            className="gob-btn-outline-gold mt-4 h-8 rounded-lg px-4 text-xs font-medium"
          >
            Back to Onboarding Packs
          </button>
        </div>
      ) : (
        <>
          {/* STEP 1: Full Pack Details & Applicability */}
          {wizardStep === 1 && (
            <section className="gob-panel space-y-4 rounded-xl p-5">
              <div>
                <h2 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                  Pack Details &amp; Applicability Scope
                </h2>
                <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
                  Define pack metadata and applicability rules for company, legal entity,
                  department, employee type, and job role.
                </p>
              </div>

              <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Pack Name *
                  </label>
                  <input
                    type="text"
                    value={packName}
                    onChange={(e) => {
                      setPackName(e.target.value);
                      setPackDirty(true);
                    }}
                    className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Pack Code
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={configuration.code}
                    className="gob-input h-9 w-full rounded-lg px-3 font-mono text-xs opacity-75"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Country
                  </label>
                  <div className="gob-input flex h-9 items-center gap-2 rounded-lg px-3 text-xs">
                    <CountryFlagIcon countryCode={configuration.countryCode} />
                    <span>
                      {configuration.countryName} ({configuration.countryCode})
                    </span>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Legal Entity
                  </label>
                  <input
                    type="text"
                    value={legalEntityName}
                    onChange={(e) => {
                      setLegalEntityName(e.target.value);
                      setPackDirty(true);
                    }}
                    placeholder="Optional legal entity"
                    className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Department Scope
                  </label>
                  <input
                    type="text"
                    value={departmentScope}
                    onChange={(e) => {
                      setDepartmentScope(e.target.value);
                      setPackDirty(true);
                    }}
                    placeholder="All Departments"
                    className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Employee Type
                  </label>
                  <input
                    type="text"
                    value={employeeTypeScope}
                    onChange={(e) => {
                      setEmployeeTypeScope(e.target.value);
                      setPackDirty(true);
                    }}
                    placeholder="Full-Time, Contract, Intern..."
                    className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Job Role Scope
                  </label>
                  <input
                    type="text"
                    value={jobRoleScope}
                    onChange={(e) => {
                      setJobRoleScope(e.target.value);
                      setPackDirty(true);
                    }}
                    placeholder="Optional job role"
                    className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Work Location
                  </label>
                  <input
                    type="text"
                    value={workLocationScope}
                    onChange={(e) => {
                      setWorkLocationScope(e.target.value);
                      setPackDirty(true);
                    }}
                    placeholder="Optional location"
                    className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={packDescription}
                  onChange={(e) => {
                    setPackDescription(e.target.value);
                    setPackDirty(true);
                  }}
                  className="gob-input w-full rounded-lg px-3 py-2 text-xs"
                />
              </div>
            </section>
          )}

          {/* STEP 2: EXACT SCREENSHOT LAYOUT — Pack Details Strip + 2-Column Workspace */}
          {wizardStep === 2 && (
            <>
              {/* Compact Horizontal Pack Details Strip */}
              <section className="gob-panel flex flex-col gap-3 rounded-xl px-4 py-3 lg:flex-row lg:items-center">
                <span className="shrink-0 text-xs font-semibold text-[var(--gob-text-primary)] lg:w-24">
                  Pack Details
                </span>
                <div className="grid flex-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.85fr_0.95fr_1.5fr]">
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
                      Pack Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={packName}
                      onChange={(e) => {
                        setPackName(e.target.value);
                        setPackDirty(true);
                      }}
                      className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
                      Country <span className="text-red-400">*</span>
                    </label>
                    <div className="gob-input flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs">
                      <CountryFlagIcon countryCode={configuration.countryCode} />
                      <span className="truncate">{configuration.countryName}</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
                      Company <span className="text-red-400">*</span>
                    </label>
                    <div className="gob-input flex h-8 items-center rounded-lg px-2.5 text-xs text-[var(--gob-text-primary)]">
                      <span className="truncate">{companyLabel}</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium text-[var(--gob-text-secondary)]">
                      Description
                    </label>
                    <input
                      type="text"
                      value={packDescription}
                      onChange={(e) => {
                        setPackDescription(e.target.value);
                        setPackDirty(true);
                      }}
                      placeholder="Short policy description..."
                      className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                    />
                  </div>
                </div>
              </section>

              {/* Main 2-Column Workspace (~29% Left Flow List | ~71% Right Stage Config) */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[310px_minmax(0,1fr)]">
                {/* LEFT COLUMN: Onboarding Flow Stage List */}
                <aside className="gob-panel flex flex-col rounded-xl p-3.5 lg:max-h-[calc(100vh-16rem)]">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-[var(--gob-text-primary)]">
                      Onboarding Flow{' '}
                      <span className="font-normal text-[var(--gob-text-secondary)]">
                        ({stages.length} Stages)
                      </span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setAddStageOpen(true)}
                      className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium"
                    >
                      <Plus className="size-3" />
                      Add Stage
                    </button>
                  </div>

                  <div className="gob-scrollbar flex-1 space-y-1.5 overflow-y-auto pr-0.5">
                    {stages.map((st, idx) => {
                      const isSelected = st.id === selectedStageId;
                      return (
                        <div
                          key={st.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('application/x-gob-stage-id', st.id);
                            setDraggingId(st.id);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dropTargetId !== st.id) setDropTargetId(st.id);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDropTargetId(null);
                            const fromId =
                              draggingId || e.dataTransfer.getData('application/x-gob-stage-id');
                            setDraggingId(null);
                            const fromIdx = stages.findIndex((x) => x.id === fromId);
                            if (fromIdx >= 0 && fromIdx !== idx) {
                              void handleReorder(fromIdx, idx);
                            }
                          }}
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDropTargetId(null);
                          }}
                          onClick={() => void handleSelectStage(st.id)}
                          className={cn(
                            'flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-all',
                            isSelected
                              ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)]'
                              : 'border-[var(--gob-border)] bg-[var(--gob-bg-card)] hover:border-[var(--gob-border-strong)] hover:bg-[var(--gob-bg-card-hover)]',
                            dropTargetId === st.id && draggingId !== st.id && 'gob-card-drop-target',
                            !st.isEnabled && 'opacity-55',
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <GripVertical className="size-3.5 shrink-0 cursor-grab text-[var(--gob-text-muted)]" />
                            <StageIcon
                              iconKey={st.iconKey}
                              className={cn(
                                'size-3.5 shrink-0',
                                isSelected ? 'text-[var(--gob-gold-light)]' : 'text-[var(--gob-gold)]',
                              )}
                            />
                            <span
                              className={cn(
                                'truncate text-xs font-medium',
                                isSelected
                                  ? 'text-[var(--gob-gold-light)]'
                                  : 'text-[var(--gob-text-primary)]',
                              )}
                            >
                              {st.name}
                            </span>
                          </div>

                          <div
                            className="flex shrink-0 items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              role="switch"
                              aria-checked={st.isEnabled}
                              aria-label={`Toggle ${st.name}`}
                              data-checked={st.isEnabled ? 'true' : 'false'}
                              onClick={() => void handleToggleStage(st, !st.isEnabled)}
                              className="gob-switch"
                            >
                              <span className="gob-switch-thumb" />
                            </button>

                            <button
                              type="button"
                              aria-label={`More actions for ${st.name}`}
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setMenuPos({
                                  top: Math.min(window.innerHeight - 190, rect.bottom + 4),
                                  left: Math.max(8, rect.right - 160),
                                });
                                setOpenMenuStage(st);
                              }}
                              className="flex size-6 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-secondary)] hover:text-[var(--gob-text-primary)]"
                            >
                              <MoreVertical className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </aside>

                {/* RIGHT COLUMN: Dynamic Stage Configuration Workspace */}
                <section className="gob-panel flex min-w-0 flex-col rounded-xl p-4 sm:p-5">
                  {!selectedStage ? (
                    <div className="flex flex-1 items-center justify-center py-16 text-xs text-[var(--gob-text-muted)]">
                      Select a stage from the left workflow list to configure it.
                    </div>
                  ) : (
                    <>
                      {/* Stage Config Header */}
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="gob-icon-badge flex size-7 shrink-0 items-center justify-center rounded-md">
                            <StageIcon iconKey={selectedStage.iconKey} className="size-4" />
                          </div>
                          <h2 className="truncate text-[15px] font-semibold text-[var(--gob-text-primary)]">
                            Stage Configuration – {stageName || selectedStage.name}
                          </h2>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={stageEnabled}
                            data-checked={stageEnabled ? 'true' : 'false'}
                            onClick={() => {
                              setStageEnabled((v) => !v);
                              setStageDirty(true);
                            }}
                            className="gob-switch"
                          >
                            <span className="gob-switch-thumb" />
                          </button>
                          <span className="text-xs font-medium text-[var(--gob-text-primary)]">
                            Enable Stage
                          </span>
                        </div>
                      </div>

                      {/* 8 Horizontal Configuration Tabs */}
                      <div
                        role="tablist"
                        className="gob-scrollbar mb-4 flex gap-4 overflow-x-auto border-b border-[var(--gob-border)]"
                      >
                        {CONFIG_TABS.map((tab) => {
                          const isActive = activeTab === tab.key;
                          const badgeCount =
                            tab.key === 'documents'
                              ? structuredConfig.documents.length
                              : tab.key === 'forms'
                                ? structuredConfig.formFields.length
                                : tab.key === 'validation'
                                  ? structuredConfig.validationRules.length
                                  : tab.key === 'conditions'
                                    ? structuredConfig.conditions.rules.length
                                    : tab.key === 'dependencies'
                                      ? structuredConfig.dependencies.dependsOnStageIds.length
                                      : 0;
                          return (
                            <button
                              key={tab.key}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              onClick={() => setActiveTab(tab.key)}
                              className={cn(
                                'relative shrink-0 pb-2 text-xs font-medium transition-colors',
                                isActive
                                  ? 'text-[var(--gob-gold-light)]'
                                  : 'text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]',
                              )}
                            >
                              <span>{tab.label}</span>
                              {badgeCount > 0 && (
                                <span className="ml-1 rounded bg-[var(--gob-gold-soft)] px-1 py-0 text-[10px] text-[var(--gob-gold-light)]">
                                  {badgeCount}
                                </span>
                              )}
                              {isActive && (
                                <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[var(--gob-gold)]" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Tab Content */}
                      {stageConfigQuery.isLoading ? (
                        <div className="space-y-3 py-4">
                          <div className="h-10 animate-pulse rounded-lg bg-[var(--gob-bg-card)]" />
                          <div className="h-24 animate-pulse rounded-lg bg-[var(--gob-bg-card)]" />
                          <div className="h-44 animate-pulse rounded-lg bg-[var(--gob-bg-card)]" />
                        </div>
                      ) : (
                        <div className="flex-1 space-y-4">
                          {activeTab === 'basic' && (
                            <>
                              <div className="grid gap-3 md:grid-cols-2">
                                <div className="space-y-1">
                                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                                    Stage Name <span className="text-red-400">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={stageName}
                                    onChange={(e) => {
                                      setStageName(e.target.value);
                                      setStageDirty(true);
                                    }}
                                    className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                                    Stage Type
                                  </label>
                                  <select
                                    value={stageType}
                                    onChange={(e) => {
                                      setStageType(e.target.value);
                                      setStageDirty(true);
                                    }}
                                    className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                                  >
                                    {stageTypeOptions.map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              {/* Compact Toggles matching Reference */}
                              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2">
                                  <span className="text-xs font-medium text-[var(--gob-text-primary)]">
                                    Mandatory for Pack
                                  </span>
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={stageMandatory}
                                    data-checked={stageMandatory ? 'true' : 'false'}
                                    onClick={() => {
                                      setStageMandatory((v) => !v);
                                      setStageDirty(true);
                                    }}
                                    className="gob-switch"
                                  >
                                    <span className="gob-switch-thumb" />
                                  </button>
                                </div>

                                <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2">
                                  <span className="text-xs font-medium text-[var(--gob-text-primary)]">
                                    Allow Multiple Uploads
                                  </span>
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={structuredConfig.basic.allowMultipleUploads}
                                    data-checked={
                                      structuredConfig.basic.allowMultipleUploads ? 'true' : 'false'
                                    }
                                    onClick={() =>
                                      updateConfigPatch({
                                        basic: {
                                          ...structuredConfig.basic,
                                          allowMultipleUploads:
                                            !structuredConfig.basic.allowMultipleUploads,
                                        },
                                      })
                                    }
                                    className="gob-switch"
                                  >
                                    <span className="gob-switch-thumb" />
                                  </button>
                                </div>

                                <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2">
                                  <span className="text-xs font-medium text-[var(--gob-text-primary)]">
                                    Require HR Review
                                  </span>
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={structuredConfig.basic.requireHrReview}
                                    data-checked={
                                      structuredConfig.basic.requireHrReview ? 'true' : 'false'
                                    }
                                    onClick={() =>
                                      updateConfigPatch({
                                        basic: {
                                          ...structuredConfig.basic,
                                          requireHrReview: !structuredConfig.basic.requireHrReview,
                                        },
                                      })
                                    }
                                    className="gob-switch"
                                  >
                                    <span className="gob-switch-thumb" />
                                  </button>
                                </div>
                              </div>

                              <div className="grid gap-3 sm:grid-cols-3">
                                <div className="space-y-1">
                                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                                    Stage Owner
                                  </label>
                                  <select
                                    value={stageOwner}
                                    onChange={(e) => {
                                      setStageOwner(e.target.value);
                                      setStageDirty(true);
                                    }}
                                    className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                                  >
                                    {STAGE_OWNER_OPTIONS.map((o) => (
                                      <option key={o} value={o}>
                                        {o}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                                    Due Days (SLA)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={180}
                                    value={structuredConfig.basic.dueDays ?? ''}
                                    onChange={(e) =>
                                      updateConfigPatch({
                                        basic: {
                                          ...structuredConfig.basic,
                                          dueDays: e.target.value ? Number(e.target.value) : null,
                                        },
                                      })
                                    }
                                    placeholder="e.g. 5"
                                    className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                                  />
                                </div>
                                <div className="flex items-end">
                                  <div className="flex h-8 w-full items-center justify-between rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3">
                                    <span className="text-xs text-[var(--gob-text-primary)]">
                                      Candidate Visible
                                    </span>
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={candidateVisible}
                                      data-checked={candidateVisible ? 'true' : 'false'}
                                      onClick={() => {
                                        setCandidateVisible((v) => !v);
                                        setStageDirty(true);
                                      }}
                                      className="gob-switch"
                                    >
                                      <span className="gob-switch-thumb" />
                                    </button>
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-1">
                                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                                  Stage Description
                                </label>
                                <textarea
                                  rows={2}
                                  value={stageDescription}
                                  onChange={(e) => {
                                    setStageDescription(e.target.value);
                                    setStageDirty(true);
                                  }}
                                  className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                                />
                              </div>

                              {/* Inline Required Documents Table (matching Reference Screenshot!) */}
                              {showInlineDocumentsInBasic && (
                                <DocumentRequirementsEditor
                                  title={`Required Documents (${configuration.countryName})`}
                                  documents={structuredConfig.documents}
                                  compact
                                  onChange={(nextDocs) => updateConfigPatch({ documents: nextDocs })}
                                />
                              )}
                            </>
                          )}

                          {activeTab === 'documents' && (
                            <DocumentRequirementsEditor
                              title={`Required Documents (${configuration.countryName})`}
                              documents={structuredConfig.documents}
                              onChange={(nextDocs) => updateConfigPatch({ documents: nextDocs })}
                            />
                          )}

                          {activeTab === 'forms' && (
                            <DynamicFormBuilder
                              fields={structuredConfig.formFields}
                              sections={structuredConfig.formSections}
                              sectionConfigs={structuredConfig.formSectionConfigs}
                              onChangeFields={(nextFields) =>
                                updateConfigPatch({ formFields: nextFields })
                              }
                              onChangeSections={(nextSections) =>
                                updateConfigPatch({ formSections: nextSections })
                              }
                              onChangeSectionConfigs={(nextSectionConfigs) =>
                                updateConfigPatch({ formSectionConfigs: nextSectionConfigs })
                              }
                            />
                          )}

                          {activeTab === 'validation' && (
                            <ValidationRulesEditor
                              rules={structuredConfig.validationRules}
                              onChange={(nextRules) =>
                                updateConfigPatch({ validationRules: nextRules })
                              }
                            />
                          )}

                          {activeTab === 'conditions' && (
                            <ConditionsBuilder
                              conditions={structuredConfig.conditions}
                              customFieldNames={structuredConfig.formFields.map((f) => f.label)}
                              onChange={(nextCond) => updateConfigPatch({ conditions: nextCond })}
                            />
                          )}

                          {activeTab === 'dependencies' && (
                            <DependenciesEditor
                              currentStageId={selectedStage.id}
                              allStages={stages}
                              dependencies={structuredConfig.dependencies}
                              onChange={(nextDeps) => updateConfigPatch({ dependencies: nextDeps })}
                            />
                          )}

                          {activeTab === 'approvals' && (
                            <ApprovalsEditor
                              approvals={structuredConfig.approvals}
                              onChange={(nextAppr) => updateConfigPatch({ approvals: nextAppr })}
                            />
                          )}

                          {activeTab === 'instructions' && (
                            <InstructionsEditor
                              instructions={structuredConfig.instructions}
                              onChange={(nextInst) =>
                                updateConfigPatch({ instructions: nextInst })
                              }
                            />
                          )}
                        </div>
                      )}
                    </>
                  )}
                </section>
              </div>
            </>
          )}

          {/* STEP 3: Review & Publish */}
          {wizardStep === 3 && (
            <section className="space-y-4">
              {validationResult && (
                <FlowValidationPanel
                  validation={validationResult}
                  onDismiss={() => setValidationResult(null)}
                />
              )}

              <div className="gob-panel space-y-4 rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--gob-border)] pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--gob-text-primary)]">
                      Review &amp; Publish – {packName}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
                      Verify pack stages, applicability, and validation status before publishing an
                      immutable version snapshot.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
                    >
                      <Eye className="size-3.5" />
                      Preview Flow
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await validatePack.mutateAsync(configuration.id);
                        setValidationResult(res);
                        setPublishOpen(true);
                      }}
                      className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs"
                    >
                      <Rocket className="size-3.5" />
                      Publish Pack
                    </button>
                  </div>
                </div>

                {/* Summary Metrics */}
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="gob-card rounded-xl p-3">
                    <p className="text-[11px] text-[var(--gob-text-secondary)]">Country / Company</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--gob-text-primary)]">
                      <CountryFlagIcon countryCode={configuration.countryCode} />
                      {configuration.countryName} · {companyLabel}
                    </p>
                  </div>
                  <div className="gob-card rounded-xl p-3">
                    <p className="text-[11px] text-[var(--gob-text-secondary)]">Enabled Stages</p>
                    <p className="mt-1 text-base font-semibold text-[var(--gob-gold-light)]">
                      {stages.filter((s) => s.isEnabled).length} / {stages.length}
                    </p>
                  </div>
                  <div className="gob-card rounded-xl p-3">
                    <p className="text-[11px] text-[var(--gob-text-secondary)]">Mandatory Stages</p>
                    <p className="mt-1 text-base font-semibold text-[var(--gob-text-primary)]">
                      {stages.filter((s) => s.isEnabled && s.isMandatory).length}
                    </p>
                  </div>
                  <div className="gob-card rounded-xl p-3">
                    <p className="text-[11px] text-[var(--gob-text-secondary)]">Conditional Stages</p>
                    <p className="mt-1 text-base font-semibold text-amber-300">
                      {stages.filter((s) => s.isEnabled && s.isConditional).length}
                    </p>
                  </div>
                </div>

                {/* Stage Review List */}
                <div className="space-y-1.5">
                  {stages.map((st, idx) => (
                    <div
                      key={st.id}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs ${
                        st.isEnabled
                          ? 'border-[var(--gob-border)] bg-[var(--gob-bg-card)]'
                          : 'border-dashed border-[var(--gob-border)] bg-[var(--gob-bg-primary)] opacity-55'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="font-mono text-[10px] text-[var(--gob-gold)]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <StageIcon iconKey={st.iconKey} className="size-3.5 text-[var(--gob-gold)]" />
                        <span className="truncate font-medium text-[var(--gob-text-primary)]">
                          {st.name}
                        </span>
                        {st.isConditional && (
                          <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0 text-[9px] text-amber-300">
                            Conditional
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2 text-[11px] text-[var(--gob-text-secondary)]">
                        <span>{st.stageOwner}</span>
                        <span
                          className={
                            st.isEnabled ? 'text-emerald-300' : 'text-[var(--gob-text-muted)]'
                          }
                        >
                          {st.isEnabled ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Bottom Action Bar matching Reference */}
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gob-border)] pt-3">
            <button
              type="button"
              onClick={() => navigate(GLOBAL_ONBOARDING_ROUTES.packs)}
              className="gob-btn-ghost h-9 rounded-lg px-4 text-xs font-medium"
            >
              Cancel
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void persistCurrentWork(false)}
                className="gob-btn-ghost inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-medium disabled:opacity-40"
              >
                <Save className="size-3.5 text-[var(--gob-gold)]" />
                {isSaving ? 'Saving...' : 'Save as Draft'}
              </button>

              <button
                type="button"
                disabled={isSaving || validatePack.isPending}
                onClick={() => void handleSaveAndContinue()}
                className="gob-btn-gold inline-flex h-9 items-center gap-1.5 rounded-lg px-5 text-xs"
              >
                {wizardStep === 3 ? (
                  <>
                    <CheckCircle2 className="size-3.5" />
                    Publish Flow
                  </>
                ) : (
                  <>
                    Save &amp; Continue
                    <ArrowRight className="size-3.5" />
                  </>
                )}
              </button>
            </div>
          </footer>
        </>
      )}

      {/* Portal-mounted Stage Row Overflow Menu */}
      {openMenuStage &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="menu"
            style={{ top: menuPos.top, left: menuPos.left }}
            onMouseLeave={() => setOpenMenuStage(null)}
            className="gob-theme fixed z-[9999] w-40 rounded-xl border border-[var(--gob-border-strong)] bg-[var(--gob-bg-panel)] p-1 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => {
                const target = openMenuStage;
                setOpenMenuStage(null);
                void handleSelectStage(target.id);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              Configure
            </button>
            <button
              type="button"
              onClick={async () => {
                const target = openMenuStage;
                setOpenMenuStage(null);
                if (!configuration) return;
                try {
                  await duplicateStage.mutateAsync({
                    configurationId: configuration.id,
                    stageId: target.id,
                  });
                  toast.success(`Duplicated "${target.name}"`);
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <Copy className="size-3" />
              Duplicate
            </button>
            <button
              type="button"
              onClick={() => {
                const idx = stages.findIndex((s) => s.id === openMenuStage.id);
                setOpenMenuStage(null);
                void handleReorder(idx, idx - 1);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <ArrowUp className="size-3" />
              Move Up
            </button>
            <button
              type="button"
              onClick={() => {
                const idx = stages.findIndex((s) => s.id === openMenuStage.id);
                setOpenMenuStage(null);
                void handleReorder(idx, idx + 1);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <ArrowDown className="size-3" />
              Move Down
            </button>
            <div className="my-1 border-t border-[var(--gob-border)]" />
            <button
              type="button"
              onClick={async () => {
                const target = openMenuStage;
                setOpenMenuStage(null);
                if (!configuration) return;
                try {
                  await deleteStage.mutateAsync({
                    configurationId: configuration.id,
                    stageId: target.id,
                  });
                  if (selectedStageId === target.id) setSelectedStageId(null);
                  toast.success(`Removed "${target.name}"`);
                } catch (err) {
                  toast.error(getErrorMessage(err));
                }
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="size-3" />
              Remove
            </button>
          </div>,
          document.body,
        )}

      {/* Reused Phase 1 Drawers & Dialogs */}
      <AddStageDialog
        open={addStageOpen}
        library={libraryQuery.data ?? []}
        presetLibraryItem={null}
        isSubmitting={addStage.isPending}
        onClose={() => setAddStageOpen(false)}
        onSubmit={async (payload) => {
          if (!configuration) return;
          try {
            const updated = await addStage.mutateAsync({
              configurationId: configuration.id,
              payload,
            });
            setAddStageOpen(false);
            const added = updated.stages[updated.stages.length - 1];
            if (added) setSelectedStageId(added.id);
            toast.success(`Added stage "${payload.name}"`);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <FlowPreviewDialog
        configurationId={configuration?.id ?? null}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
      />

      <PublishConfirmationDialog
        open={publishOpen}
        configuration={configuration}
        validation={validationResult}
        isValidating={validatePack.isPending}
        isPublishing={publishPack.isPending}
        onClose={() => setPublishOpen(false)}
        onConfirmPublish={async (changeSummary) => {
          if (!configuration) return;
          try {
            const published = await publishPack.mutateAsync({
              configurationId: configuration.id,
              changeSummary,
            });
            setPublishOpen(false);
            toast.success(
              `Published "${published.configuration.name}" as v${published.publishedVersion.versionNumber}.0`,
            );
            navigate(GLOBAL_ONBOARDING_ROUTES.packs);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />
    </GlobalOnboardingLayout>
  );
}
