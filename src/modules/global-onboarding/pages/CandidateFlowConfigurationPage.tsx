import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import {
  CheckCircle2,
  Copy,
  Eye,
  FileText,
  Plus,
  RefreshCw,
  Rocket,
  RotateCcw,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/utils/cn';

import { AddStageDialog } from '../components/AddStageDialog';
import { CountryFlowTabs } from '../components/CountryFlowTabs';
import { FlowPreviewDialog } from '../components/FlowPreviewDialog';
import { FlowStageConfigurationPanel } from '../components/FlowStageConfigurationPanel';
import { FlowValidationPanel } from '../components/FlowValidationPanel';
import { GlobalOnboardingLayout } from '../components/GlobalOnboardingLayout';
import { GlobalOnboardingStageTable } from '../components/GlobalOnboardingStageTable';
import { ClonePackDialog, CreatePackDialog, ResetFlowDialog } from '../components/PackDialogs';
import { PublishConfirmationDialog } from '../components/PublishConfirmationDialog';
import {
  useAddGobStage,
  useCloneGobConfiguration,
  useCreateGobConfiguration,
  useDeleteGobStage,
  useDuplicateGobStage,
  useGobConfiguration,
  useGobConfigurations,
  useGobCountries,
  useGobStageLibrary,
  usePublishGobConfiguration,
  useReorderGobStages,
  useResetGobConfiguration,
  useSyncGobLegacyMapping,
  useUpdateGobStage,
  useValidateGobConfiguration,
} from '../hooks/useGlobalOnboarding';
import type {
  GobStage,
  GobStageLibraryItem,
  GobValidationResult,
} from '../types/globalOnboarding.types';

function getErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return 'Something went wrong while saving Global Onboarding configuration.';
}

export default function CandidateFlowConfigurationPage() {
  const { configurationId } = useParams<{ configurationId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCountry = (searchParams.get('country') || 'IN').toUpperCase();
  const initialPackId = configurationId || searchParams.get('packId');

  const [selectedCountry, setSelectedCountry] = useState(initialCountry);
  const [selectedPackId, setSelectedPackId] = useState<string | null>(initialPackId);

  // Table search & filters
  const [stageSearch, setStageSearch] = useState('');
  const [stageTypeFilter, setStageTypeFilter] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [mandatoryFilter, setMandatoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [optimisticStages, setOptimisticStages] = useState<GobStage[] | null>(null);

  // Contextual Right-Side Drawer state
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [drawerDirty, setDrawerDirty] = useState(false);

  // Dialog states
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addPresetItem, setAddPresetItem] = useState<GobStageLibraryItem | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [createPackOpen, setCreatePackOpen] = useState(false);
  const [clonePackOpen, setClonePackOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [validationResult, setValidationResult] = useState<GobValidationResult | null>(null);

  useEffect(() => {
    if (configurationId && configurationId !== selectedPackId) {
      setSelectedPackId(configurationId);
    }
  }, [configurationId, selectedPackId]);

  const countriesQuery = useGobCountries();
  const libraryQuery = useGobStageLibrary();
  const packsQuery = useGobConfigurations({ countryCode: selectedCountry });
  const configQuery = useGobConfiguration(selectedCountry, selectedPackId);

  const addStage = useAddGobStage();
  const updateStage = useUpdateGobStage();
  const duplicateStage = useDuplicateGobStage();
  const deleteStage = useDeleteGobStage();
  const reorderStages = useReorderGobStages();
  const resetConfig = useResetGobConfiguration();
  const syncLegacy = useSyncGobLegacyMapping();
  const validateConfig = useValidateGobConfiguration();
  const publishConfig = usePublishGobConfiguration();
  const createPack = useCreateGobConfiguration();
  const clonePack = useCloneGobConfiguration();

  const configuration = configQuery.data;
  const stages = optimisticStages ?? configuration?.stages ?? [];

  useEffect(() => {
    setOptimisticStages(null);
  }, [configuration?.id, configuration?.stages]);

  const selectedStage = useMemo(
    () => stages.find((s) => s.id === selectedStageId) ?? null,
    [stages, selectedStageId],
  );

  const stageTypeOptions = useMemo(
    () => Array.from(new Set(stages.map((s) => s.stageType).filter(Boolean))).sort(),
    [stages],
  );

  const ownerOptions = useMemo(
    () => Array.from(new Set(stages.map((s) => s.stageOwner).filter(Boolean))).sort(),
    [stages],
  );

  const filteredStages = useMemo(() => {
    const q = stageSearch.trim().toLowerCase();
    return stages.filter((s) => {
      if (q) {
        const match =
          s.name.toLowerCase().includes(q) ||
          s.stageCode.toLowerCase().includes(q) ||
          s.stageType.toLowerCase().includes(q) ||
          (s.description ?? '').toLowerCase().includes(q);
        if (!match) return false;
      }
      if (stageTypeFilter && s.stageType !== stageTypeFilter) return false;
      if (ownerFilter && s.stageOwner !== ownerFilter) return false;
      if (mandatoryFilter === 'mandatory' && (!s.isMandatory || s.isConditional)) return false;
      if (mandatoryFilter === 'optional' && (s.isMandatory || s.isConditional)) return false;
      if (mandatoryFilter === 'conditional' && !s.isConditional) return false;
      if (statusFilter === 'enabled' && !s.isEnabled) return false;
      if (statusFilter === 'disabled' && s.isEnabled) return false;
      return true;
    });
  }, [stages, stageSearch, stageTypeFilter, ownerFilter, mandatoryFilter, statusFilter]);

  const hasFilters = Boolean(
    stageSearch || stageTypeFilter || ownerFilter || mandatoryFilter || statusFilter,
  );

  function confirmDiscardIfDirty(): boolean {
    if (!drawerDirty) return true;
    return window.confirm('You have unsaved stage changes. Discard them and continue?');
  }

  function handleSelectCountry(code: string) {
    if (!confirmDiscardIfDirty()) return;
    setSelectedCountry(code);
    setSelectedPackId(null);
    setSelectedStageId(null);
    setDrawerDirty(false);
    setValidationResult(null);
    setSearchParams({ country: code });
  }

  function handleSelectPack(packId: string) {
    if (!confirmDiscardIfDirty()) return;
    setSelectedPackId(packId || null);
    setSelectedStageId(null);
    setDrawerDirty(false);
    setValidationResult(null);
    if (packId) {
      setSearchParams({ country: selectedCountry, packId });
    } else {
      setSearchParams({ country: selectedCountry });
    }
  }

  function handleSelectStage(stage: GobStage) {
    if (stage.id === selectedStageId) return;
    if (!confirmDiscardIfDirty()) return;
    setDrawerDirty(false);
    setSelectedStageId(stage.id);
  }

  async function handleToggleStage(stage: GobStage, enabled: boolean) {
    if (!configuration) return;
    setOptimisticStages(stages.map((s) => (s.id === stage.id ? { ...s, isEnabled: enabled } : s)));
    try {
      await updateStage.mutateAsync({
        configurationId: configuration.id,
        stageId: stage.id,
        payload: { isEnabled: enabled },
      });
      toast.success(`${enabled ? 'Enabled' : 'Disabled'} "${stage.name}"`);
    } catch (err) {
      setOptimisticStages(null);
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDuplicateStage(stage: GobStage) {
    if (!configuration) return;
    try {
      await duplicateStage.mutateAsync({
        configurationId: configuration.id,
        stageId: stage.id,
      });
      toast.success(`Duplicated "${stage.name}"`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDeleteStage(stage: GobStage) {
    if (!configuration) return;
    const confirmed = window.confirm(
      `Remove stage "${stage.name}" from "${configuration.name}"? This action is audit logged.`,
    );
    if (!confirmed) return;
    try {
      await deleteStage.mutateAsync({
        configurationId: configuration.id,
        stageId: stage.id,
      });
      if (selectedStageId === stage.id) {
        setSelectedStageId(null);
        setDrawerDirty(false);
      }
      toast.success(`Removed "${stage.name}"`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleReorderStages(fromIdx: number, toIdx: number) {
    if (!configuration || fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    // Map filtered indices back to full stage list when filters are active
    const fromStage = filteredStages[fromIdx];
    const toStage = filteredStages[toIdx];
    if (!fromStage || !toStage) return;

    const fullFrom = stages.findIndex((s) => s.id === fromStage.id);
    const fullTo = stages.findIndex((s) => s.id === toStage.id);
    if (fullFrom < 0 || fullTo < 0 || fullFrom === fullTo) return;

    const next = [...stages];
    const [moved] = next.splice(fullFrom, 1);
    if (!moved) return;
    next.splice(fullTo, 0, moved);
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

  async function handleValidate() {
    if (!configuration) return;
    try {
      const res = await validateConfig.mutateAsync(configuration.id);
      setValidationResult(res);
      if (res.isValid) {
        toast.success(`Validation passed (${res.enabledStageCount} active stages)`);
      } else {
        toast.error(`Validation found ${res.errors.length} issue(s)`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleOpenPublish() {
    if (!configuration) return;
    if (!confirmDiscardIfDirty()) return;
    setPublishOpen(true);
    try {
      const res = await validateConfig.mutateAsync(configuration.id);
      setValidationResult(res);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const lastUpdatedLabel = configuration?.modifiedDate
    ? new Date(configuration.modifiedDate).toLocaleString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Just now';

  return (
    <GlobalOnboardingLayout>
      {/* Top Page Header */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--gob-text-primary)]">
            Candidate Flow Configuration
          </h1>
          <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
            Configure and customize the end-to-end candidate onboarding flow by country, company,
            employee type and hiring policy.
          </p>
        </div>

        {/* Top-Right Pack Actions matching Reference */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCreatePackOpen(true)}
            className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
          >
            <Plus className="size-3.5 text-[var(--gob-gold)]" />
            New Pack
          </button>

          <button
            type="button"
            disabled={!configuration}
            onClick={() => setClonePackOpen(true)}
            className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium disabled:opacity-40"
          >
            <Copy className="size-3.5 text-[var(--gob-gold)]" />
            Clone
          </button>

          <button
            type="button"
            disabled={!configuration}
            onClick={() => void handleOpenPublish()}
            className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs disabled:opacity-40"
          >
            <Rocket className="size-3.5" />
            Publish Flow
          </button>
        </div>
      </header>

      {/* Country Tabs & Pack Selector */}
      <CountryFlowTabs
        countries={countriesQuery.data ?? []}
        selectedCountryCode={selectedCountry}
        onSelectCountry={handleSelectCountry}
        countryPacks={packsQuery.data ?? []}
        selectedPackId={configuration?.id ?? selectedPackId}
        onSelectPack={handleSelectPack}
        isLoading={countriesQuery.isLoading}
      />

      {/* Inline Validation Results Panel */}
      {validationResult && (
        <FlowValidationPanel
          validation={validationResult}
          onDismiss={() => setValidationResult(null)}
        />
      )}

      {/* MAIN FULL-WIDTH STAGE TABLE (never squeezed when right drawer opens!) */}
      <section className="gob-panel flex min-w-0 flex-col overflow-hidden rounded-xl">
          {/* Flow Header Bar matching Reference */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--gob-border)] px-4 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <FileText className="size-4 shrink-0 text-[var(--gob-gold)]" />
                <h2 className="truncate text-sm font-semibold text-[var(--gob-text-primary)]">
                  {configuration?.name ?? `Onboarding Flow – ${selectedCountry}`}
                </h2>
                {configuration && (
                  <>
                    <span className="rounded bg-[var(--gob-bg-secondary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--gob-text-secondary)]">
                      {configuration.code}
                    </span>
                    <span
                      className={cn(
                        'rounded-md border px-2 py-0.5 text-[10px] font-semibold',
                        configuration.status === 'Published'
                          ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                          : 'border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]',
                      )}
                    >
                      {configuration.status} v
                      {configuration.publishedVersionNumber ?? configuration.currentVersionNumber}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
                {configuration?.countryName ?? selectedCountry} · {stages.length} Stages ·{' '}
                {stages.filter((s) => s.isEnabled).length} Enabled · Last Updated:{' '}
                {lastUpdatedLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={!configuration || validateConfig.isPending}
                onClick={() => void handleValidate()}
                className="gob-btn-ghost inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium disabled:opacity-40"
              >
                <CheckCircle2 className="size-3.5 text-[var(--gob-gold)]" />
                Validate
              </button>

              <button
                type="button"
                disabled={!configuration}
                onClick={() => setPreviewOpen(true)}
                className="gob-btn-ghost inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium disabled:opacity-40"
              >
                <Eye className="size-3.5 text-[var(--gob-gold)]" />
                Preview Flow
              </button>

              <button
                type="button"
                disabled={!configuration}
                onClick={() => {
                  setAddPresetItem(null);
                  setAddDialogOpen(true);
                }}
                className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium disabled:opacity-40"
              >
                <Plus className="size-3" />
                Add Stage
              </button>

              <button
                type="button"
                disabled={!configuration || syncLegacy.isPending}
                onClick={async () => {
                  if (!configuration) return;
                  try {
                    const res = await syncLegacy.mutateAsync(configuration.id);
                    toast.success(res.summary);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to sync legacy onboarding flow');
                  }
                }}
                title="Idempotently merge any missing stages, sections, fields, and documents from the legacy Onboarding Flow without duplicating or erasing custom fields"
                className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-[var(--gob-gold-light)] disabled:opacity-40"
              >
                <RefreshCw className={cn('size-3', syncLegacy.isPending && 'animate-spin')} />
                Sync Legacy Flow
              </button>

              <button
                type="button"
                disabled={!configuration}
                onClick={() => setResetOpen(true)}
                title="Reset to default starter flow"
                className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] text-[var(--gob-text-secondary)] disabled:opacity-40"
              >
                <RotateCcw className="size-3" />
              </button>
            </div>
          </div>

          {/* Compact Search & Filter Strip */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-4 py-2">
            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--gob-text-muted)]" />
              <input
                type="text"
                value={stageSearch}
                onChange={(e) => setStageSearch(e.target.value)}
                placeholder="Search stages by name, code or type..."
                className="gob-input h-7 w-full rounded-md pr-2.5 pl-8 text-[11px]"
              />
            </div>

            <select
              aria-label="Filter by stage type"
              value={stageTypeFilter}
              onChange={(e) => setStageTypeFilter(e.target.value)}
              className="gob-input h-7 rounded-md px-2 text-[11px]"
            >
              <option value="">All Types</option>
              {stageTypeOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by owner"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="gob-input h-7 rounded-md px-2 text-[11px]"
            >
              <option value="">All Owners</option>
              {ownerOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by mandatory status"
              value={mandatoryFilter}
              onChange={(e) => setMandatoryFilter(e.target.value)}
              className="gob-input h-7 rounded-md px-2 text-[11px]"
            >
              <option value="">All Rules</option>
              <option value="mandatory">Mandatory</option>
              <option value="optional">Optional</option>
              <option value="conditional">Conditional</option>
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="gob-input h-7 rounded-md px-2 text-[11px]"
            >
              <option value="">All Status</option>
              <option value="enabled">Enabled</option>
              <option value="disabled">Disabled</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setStageSearch('');
                  setStageTypeFilter('');
                  setOwnerFilter('');
                  setMandatoryFilter('');
                  setStatusFilter('');
                }}
                className="text-[11px] font-medium text-[var(--gob-gold-light)] hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          {/* Stage Table */}
          {configQuery.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-9 animate-pulse rounded bg-[var(--gob-bg-card)]" />
              ))}
            </div>
          ) : configQuery.isError ? (
            <div className="p-8 text-center">
              <p className="text-xs text-red-300">
                Could not load onboarding flow configuration. Please retry.
              </p>
              <button
                type="button"
                onClick={() => void configQuery.refetch()}
                className="gob-btn-outline-gold mt-3 h-8 rounded-lg px-3.5 text-xs"
              >
                Retry
              </button>
            </div>
          ) : (
            <GlobalOnboardingStageTable
              stages={filteredStages}
              selectedStageId={selectedStageId}
              compactMode={false}
              onSelectStage={handleSelectStage}
              onToggleEnabled={(st, enabled) => void handleToggleStage(st, enabled)}
              onDuplicate={(st) => void handleDuplicateStage(st)}
              onDelete={(st) => void handleDeleteStage(st)}
              onReorder={(fromIdx, toIdx) => void handleReorderStages(fromIdx, toIdx)}
            />
          )}
      </section>

      {/* RIGHT SLIDE-OVER DRAWER: Stage Configuration */}
      {configuration && selectedStage && (
        <FlowStageConfigurationPanel
          key={selectedStage.id}
          configurationId={configuration.id}
          countryName={configuration.countryName}
          stage={selectedStage}
          allStages={stages}
          onDirtyChange={setDrawerDirty}
          onClose={() => {
            setSelectedStageId(null);
            setDrawerDirty(false);
          }}
        />
      )}

      {/* Reused Phase 1 Modals & Drawers */}
      <AddStageDialog
        open={addDialogOpen}
        library={libraryQuery.data ?? []}
        presetLibraryItem={addPresetItem}
        isSubmitting={addStage.isPending}
        onClose={() => {
          setAddDialogOpen(false);
          setAddPresetItem(null);
        }}
        onSubmit={async (payload) => {
          if (!configuration) return;
          try {
            const updated = await addStage.mutateAsync({
              configurationId: configuration.id,
              payload,
            });
            setAddDialogOpen(false);
            setAddPresetItem(null);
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
        isValidating={validateConfig.isPending}
        isPublishing={publishConfig.isPending}
        onClose={() => setPublishOpen(false)}
        onConfirmPublish={async (changeSummary) => {
          if (!configuration) return;
          try {
            const published = await publishConfig.mutateAsync({
              configurationId: configuration.id,
              changeSummary,
            });
            setPublishOpen(false);
            toast.success(
              `Published "${published.configuration.name}" as v${published.publishedVersion.versionNumber}.0`,
            );
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <CreatePackDialog
        open={createPackOpen}
        countries={countriesQuery.data ?? []}
        defaultCountryCode={selectedCountry}
        isSubmitting={createPack.isPending}
        onClose={() => setCreatePackOpen(false)}
        onSubmit={async (payload) => {
          try {
            const created = await createPack.mutateAsync(payload);
            setCreatePackOpen(false);
            setSelectedCountry(created.countryCode);
            setSelectedPackId(created.id);
            setSelectedStageId(null);
            toast.success(`Created draft pack "${created.name}"`);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <ClonePackDialog
        open={clonePackOpen}
        sourcePack={configuration}
        countries={countriesQuery.data ?? []}
        isSubmitting={clonePack.isPending}
        onClose={() => setClonePackOpen(false)}
        onSubmit={async (payload) => {
          if (!configuration) return;
          try {
            const cloned = await clonePack.mutateAsync({
              sourceConfigurationId: configuration.id,
              payload,
            });
            setClonePackOpen(false);
            setSelectedCountry(cloned.countryCode);
            setSelectedPackId(cloned.id);
            setSelectedStageId(null);
            toast.success(`Cloned pack as "${cloned.name}"`);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <ResetFlowDialog
        open={resetOpen}
        configurationName={configuration?.name ?? 'Onboarding Flow'}
        isSubmitting={resetConfig.isPending}
        onClose={() => setResetOpen(false)}
        onConfirm={async () => {
          if (!configuration) return;
          try {
            await resetConfig.mutateAsync(configuration.id);
            setResetOpen(false);
            setSelectedStageId(null);
            setDrawerDirty(false);
            toast.success('Reset onboarding flow to starter defaults');
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />
    </GlobalOnboardingLayout>
  );
}
