import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileSignature,
  FileText,
  HelpCircle,
  Layers,
  LayoutList,
  Lock,
  PlayCircle,
  Plug,
  Plus,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

import { cn } from '@/utils/cn';

import {
  GOB_ACTIVITY_CATALOG,
  GOB_ACTIVITY_CATEGORIES,
  getActivityDefinition,
  isActivityConfigured,
  resolveStageActivitiesFromConfig,
  resolveStageActivityProfile,
  syncActivitiesToStructuredConfig,
} from '../../constants/stageActivityRegistry';
import type {
  GobActivityType,
  GobCapabilityKey,
  GobStageActivityMapping,
  GobStructuredStageConfig,
} from '../../types/stageConfiguration.types';
import { StageCapabilitiesEditor } from './StageCapabilitiesEditor';

interface StageActivityConfigurationPanelProps {
  stageName: string;
  stageCode: string;
  stageType: string;
  stageOwner: string;
  isMandatory: boolean;
  candidateVisible: boolean;
  config: GobStructuredStageConfig;
  onChangeConfig: (next: GobStructuredStageConfig) => void;
  onNavigateTab: (tab: 'forms' | 'documents') => void;
  /** When true, expands all enabled capability editors directly inline inside each activity card. */
  inlineEditorsByDefault?: boolean;
  /** Skip redundant FORM/DOCUMENT summary cards when already rendered inline above. */
  hideFormAndDocCards?: boolean;
}

const ACTIVITY_ICONS: Record<GobActivityType, typeof BookOpen> = {
  FORM: LayoutList,
  DOCUMENT: FileText,
  POLICY: BookOpen,
  VIDEO: PlayCircle,
  QUIZ: HelpCircle,
  PHOTO: Camera,
  ESIGN: FileSignature,
  ACKNOWLEDGEMENT: CheckCircle2,
  VERIFICATION_CONSENT: ShieldCheck,
  TASK: ClipboardCheck,
  INTEGRATION: Plug,
  CUSTOM_ACTIVITY: Sparkles,
  FINAL_REVIEW: Layers,
};

export function StageActivityConfigurationPanel({
  stageName,
  stageCode,
  stageType,
  stageOwner,
  isMandatory,
  candidateVisible,
  config,
  onChangeConfig,
  onNavigateTab,
  inlineEditorsByDefault = false,
  hideFormAndDocCards = false,
}: StageActivityConfigurationPanelProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showIncompatible, setShowIncompatible] = useState(false);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  function isInlineExpanded(activity: GobStageActivityMapping): boolean {
    if (!inlineEditorsByDefault) return editingActivityId === activity.activityId;
    return activity.enabled && !collapsedIds[activity.activityId];
  }

  function toggleInlineExpanded(activity: GobStageActivityMapping) {
    if (!inlineEditorsByDefault) {
      handleConfigureActivity(activity);
      return;
    }
    setCollapsedIds((prev) => ({
      ...prev,
      [activity.activityId]: !prev[activity.activityId],
    }));
  }

  const profile = useMemo(
    () => resolveStageActivityProfile(stageCode, stageType, candidateVisible),
    [stageCode, stageType, candidateVisible],
  );

  const activities = useMemo(
    () => resolveStageActivitiesFromConfig(stageCode, stageType, config, candidateVisible),
    [stageCode, stageType, config, candidateVisible],
  );

  const visibleActivities = useMemo(
    () =>
      hideFormAndDocCards
        ? activities.filter((a) => a.activityType !== 'FORM' && a.activityType !== 'DOCUMENT')
        : activities,
    [activities, hideFormAndDocCards],
  );

  const enabledActivities = useMemo(
    () => visibleActivities.filter((a) => a.enabled).sort((a, b) => a.sortOrder - b.sortOrder),
    [visibleActivities],
  );

  const coreActivities = useMemo(
    () => visibleActivities.filter((a) => a.isCore),
    [visibleActivities],
  );
  const optionalActivities = useMemo(
    () => visibleActivities.filter((a) => !a.isCore),
    [visibleActivities],
  );

  const attachedTypes = useMemo(
    () => new Set(activities.map((a) => a.activityType)),
    [activities],
  );

  const editingActivity = useMemo(
    () => activities.find((a) => a.activityId === editingActivityId) ?? null,
    [activities, editingActivityId],
  );

  const editingCapabilityKey: GobCapabilityKey | null = editingActivity
    ? getActivityDefinition(editingActivity.activityType).capabilityKey ?? null
    : null;

  function commitActivities(next: GobStageActivityMapping[]) {
    onChangeConfig(syncActivitiesToStructuredConfig(config, next));
  }

  function handleAddActivity(type: GobActivityType) {
    if (attachedTypes.has(type)) return;
    const def = getActivityDefinition(type);
    const nextItem: GobStageActivityMapping = {
      activityId: `act-${type.toLowerCase()}-${Date.now()}`,
      activityType: type,
      activityCode: def.code,
      displayName: def.label,
      enabled: true,
      mandatory: type !== 'CUSTOM_ACTIVITY' && type !== 'INTEGRATION',
      isCore: false,
      sortOrder: activities.length + 1,
      visibility: def.defaultVisibility,
      dependsOnActivityCodes: null,
    };
    const next = [...activities, nextItem];
    commitActivities(next);
    setPickerOpen(false);
    if (def.editorMode === 'capabilityEditor') {
      setEditingActivityId(nextItem.activityId);
    }
  }

  function handleToggleEnabled(activityId: string) {
    const next = activities.map((a) =>
      a.activityId === activityId ? { ...a, enabled: !a.enabled } : a,
    );
    commitActivities(next);
  }

  function handleToggleMandatory(activityId: string) {
    const next = activities.map((a) =>
      a.activityId === activityId ? { ...a, mandatory: !a.mandatory } : a,
    );
    commitActivities(next);
  }

  function handleRemoveActivity(activity: GobStageActivityMapping) {
    if (activity.isCore) return;
    const next = activities
      .filter((a) => a.activityId !== activity.activityId)
      .map((a) => ({
        ...a,
        dependsOnActivityCodes: a.dependsOnActivityCodes?.filter(
          (d) => d.toUpperCase() !== activity.activityCode.toUpperCase(),
        ),
      }));

    // Also disable backing capability cleanly while preserving payload
    const def = getActivityDefinition(activity.activityType);
    const updatedConfig = syncActivitiesToStructuredConfig(config, next);
    if (def.capabilityKey && updatedConfig.capabilities?.[def.capabilityKey]) {
      const prevCap = updatedConfig.capabilities[def.capabilityKey] as unknown as Record<
        string,
        unknown
      >;
      updatedConfig.capabilities = {
        ...updatedConfig.capabilities,
        [def.capabilityKey]: { ...prevCap, enabled: false },
      };
    }
    onChangeConfig(updatedConfig);
    if (editingActivityId === activity.activityId) setEditingActivityId(null);
  }

  function handleMoveActivity(activityId: string, direction: -1 | 1) {
    const idx = activities.findIndex((a) => a.activityId === activityId);
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= activities.length) return;
    const reordered = [...activities];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(target, 0, moved);
    commitActivities(reordered);
  }

  function handleToggleDependency(activityId: string, depCode: string) {
    const next = activities.map((a) => {
      if (a.activityId !== activityId) return a;
      const current = a.dependsOnActivityCodes ?? [];
      const exists = current.some((d) => d.toUpperCase() === depCode.toUpperCase());
      const updated = exists
        ? current.filter((d) => d.toUpperCase() !== depCode.toUpperCase())
        : [...current, depCode];
      return { ...a, dependsOnActivityCodes: updated.length > 0 ? updated : null };
    });
    commitActivities(next);
  }

  function handleConfigureActivity(activity: GobStageActivityMapping) {
    const def = getActivityDefinition(activity.activityType);
    if (def.editorMode === 'formsTab') {
      onNavigateTab('forms');
      return;
    }
    if (def.editorMode === 'documentsTab') {
      onNavigateTab('documents');
      return;
    }
    if (def.editorMode === 'capabilityEditor') {
      // Ensure backing capability exists & is enabled if editing
      if (!activity.enabled) {
        const next = activities.map((a) =>
          a.activityId === activity.activityId ? { ...a, enabled: true } : a,
        );
        commitActivities(next);
      } else if (def.capabilityKey && !config.capabilities?.[def.capabilityKey]) {
        commitActivities(activities);
      }
      setEditingActivityId((prev) => (prev === activity.activityId ? null : activity.activityId));
    }
  }

  const allowedSet = new Set<GobActivityType>([
    ...profile.coreActivities,
    ...profile.optionalActivities,
  ]);

  return (
    <div className="space-y-3.5">
      {/* Compact Header (avoids duplicating Stage Header when embedded inline in Right Drawer) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {inlineEditorsByDefault ? (
          <p className="text-[11px] text-[var(--gob-text-secondary)]">
            {profile.profileLabel} · All mapped activities below are directly editable.
          </p>
        ) : (
          <div>
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              Stage Activity &amp; Capability Mapping
            </h3>
            <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
              Configure the functional activities that execute inside this onboarding stage. Available
              activities adapt to the stage type and supported runtime.
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={() => setPickerOpen((o) => !o)}
          className="gob-btn-outline-gold inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold"
        >
          {pickerOpen ? <X className="size-3.5" /> : <Plus className="size-3.5" />}
          {pickerOpen ? 'Close Picker' : 'Add Activity'}
        </button>
      </div>

      {/* Section A — Stage Runtime Summary (only when used standalone outside unified drawer) */}
      {!inlineEditorsByDefault && (
        <div className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--gob-gold-light)]">
                {profile.profileLabel}
              </p>
              <p className="truncate text-sm font-semibold text-[var(--gob-text-primary)]">
                {stageName}{' '}
                <span className="font-normal text-xs text-[var(--gob-text-muted)]">
                  ({stageType})
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-2.5 py-0.5 text-[var(--gob-text-secondary)]">
                {candidateVisible ? (
                  <Eye className="size-3 text-emerald-400" />
                ) : (
                  <EyeOff className="size-3 text-[var(--gob-text-secondary)]" />
                )}
                {candidateVisible ? 'Candidate Visible' : 'Internal HR Only'}
              </span>
              <span
                className={cn(
                  'rounded-full border px-2.5 py-0.5 font-medium',
                  isMandatory
                    ? 'border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                    : 'border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] text-[var(--gob-text-muted)]',
                )}
              >
                {isMandatory ? 'Mandatory' : 'Optional'}
              </span>
              <span className="rounded-full border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-2.5 py-0.5 text-[var(--gob-text-secondary)]">
                Owner: {stageOwner}
              </span>
              <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-300">
                {enabledActivities.length} Active{' '}
                {enabledActivities.length === 1 ? 'Activity' : 'Activities'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Contextual Activity Picker (Collapsible) */}
      {pickerOpen && (
        <div
          aria-label="Contextual Activity Picker"
          className="space-y-3 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-panel)] p-4 shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-[var(--gob-gold-light)]">
                Add Compatible Activity to {stageName}
              </h4>
              <p className="text-[11px] text-[var(--gob-text-muted)]">
                Only runtime-supported activities compatible with {profile.profileLabel} are
                selectable.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--gob-text-secondary)]">
              <input
                type="checkbox"
                checked={showIncompatible}
                onChange={(e) => setShowIncompatible(e.target.checked)}
                className="accent-[var(--gob-gold)]"
              />
              Show incompatible
            </label>
          </div>

          <div className="space-y-3">
            {GOB_ACTIVITY_CATEGORIES.map((category) => {
              const items = GOB_ACTIVITY_CATALOG.filter((item) => {
                if (item.category !== category) return false;
                const isCompatible = allowedSet.has(item.type);
                return isCompatible || showIncompatible;
              });
              if (items.length === 0) return null;

              return (
                <div key={category} className="space-y-1.5">
                  <p className="text-[11px] font-semibold tracking-wide text-[var(--gob-text-muted)] uppercase">
                    {category}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {items.map((item) => {
                      const Icon = ACTIVITY_ICONS[item.type] ?? Sparkles;
                      const isCompatible = allowedSet.has(item.type);
                      const isAttached = attachedTypes.has(item.type);
                      const reason = profile.incompatibleReasons[item.type];

                      return (
                        <div
                          key={item.type}
                          className={cn(
                            'flex items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition',
                            isAttached
                              ? 'border-emerald-500/30 bg-emerald-500/5'
                              : isCompatible
                                ? 'border-[var(--gob-border)] bg-[var(--gob-bg-card)] hover:border-[var(--gob-border-gold)]'
                                : 'border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] opacity-60',
                          )}
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            <div className="gob-icon-badge mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg">
                              <Icon className="size-3.5 text-[var(--gob-gold)]" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                                {item.label}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--gob-text-muted)]">
                                {!isCompatible && reason ? reason : item.description}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {isAttached ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold text-emerald-300">
                                <CheckCircle2 className="size-3" /> Attached
                              </span>
                            ) : isCompatible ? (
                              <button
                                type="button"
                                onClick={() => handleAddActivity(item.type)}
                                className="gob-btn-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold"
                              >
                                <Plus className="size-3" /> Add
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--gob-bg-card-hover)] px-2 py-1 text-[10px] text-[var(--gob-text-secondary)]">
                                <Lock className="size-2.5" /> N/A
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dedicated Induction Composite Activity Sequence Builder */}
      {profile.isCompositeSequence && (
        <div className="space-y-3 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-panel)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-[var(--gob-gold-light)]">
                Composite Activity Execution Sequence
              </h4>
              <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
                Default Induction sequence is Policy Acknowledgement → Video Learning → Quiz.
                Reorder activities or toggle dependencies; disabled steps are automatically
                bypassed at runtime.
              </p>
            </div>
          </div>

          {/* Visual Candidate Sequence Preview Strip */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-2">
            <span className="mr-1 text-[10px] font-semibold tracking-wide text-[var(--gob-text-muted)] uppercase">
              Candidate Flow:
            </span>
            {enabledActivities.length === 0 ? (
              <span className="text-xs text-amber-300">No active activities enabled</span>
            ) : (
              enabledActivities.map((act, idx) => (
                <div key={act.activityId} className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--gob-gold-light)]">
                    <span>{idx + 1}.</span>
                    <span>{getActivityDefinition(act.activityType).shortLabel}</span>
                    {!act.mandatory && (
                      <span className="text-[9px] font-normal text-[var(--gob-text-muted)]">
                        (Opt)
                      </span>
                    )}
                  </span>
                  {idx < enabledActivities.length - 1 && (
                    <ArrowRight className="size-3 text-[var(--gob-gold)]" />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Ordered Composite Activity Rows with Prerequisite Selectors & Inline Editable Content */}
          <div className="space-y-3">
            {visibleActivities.map((act, idx) => {
              const Icon = ACTIVITY_ICONS[act.activityType] ?? Sparkles;
              const status = isActivityConfigured(act.activityType, config);
              const def = getActivityDefinition(act.activityType);
              const expanded = isInlineExpanded(act);
              const earlierActivities = visibleActivities.slice(0, idx).filter((e) => e.enabled);

              return (
                <div
                  key={act.activityId}
                  className={cn(
                    'rounded-xl border p-3 transition',
                    !inlineEditorsByDefault && expanded
                      ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)]'
                      : act.enabled
                        ? 'border-[var(--gob-border)] bg-[var(--gob-bg-card)]'
                        : 'border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] opacity-65',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--gob-bg-secondary)] text-[11px] font-bold text-[var(--gob-gold-light)]">
                        {idx + 1}
                      </span>
                      <Icon className="size-4 shrink-0 text-[var(--gob-gold)]" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                            {act.displayName}
                          </p>
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] font-medium',
                              status.configured
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-amber-500/15 text-amber-300',
                            )}
                          >
                            {status.configured ? 'Configured' : 'Needs Setup'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--gob-text-muted)]">
                          {status.summary}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveActivity(act.activityId, -1)}
                        title="Move earlier in sequence"
                        className="rounded-md border border-[var(--gob-border)] p-1 text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-gold)] disabled:opacity-30"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === visibleActivities.length - 1}
                        onClick={() => handleMoveActivity(act.activityId, 1)}
                        title="Move later in sequence"
                        className="rounded-md border border-[var(--gob-border)] p-1 text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-gold)] disabled:opacity-30"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>

                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-2 py-1 text-[11px] text-[var(--gob-text-secondary)]">
                        <input
                          type="checkbox"
                          checked={act.enabled}
                          onChange={() => handleToggleEnabled(act.activityId)}
                          className="accent-[var(--gob-gold)]"
                        />
                        Active
                      </label>

                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-2 py-1 text-[11px] text-[var(--gob-text-secondary)]">
                        <input
                          type="checkbox"
                          checked={act.mandatory}
                          disabled={!act.enabled}
                          onChange={() => handleToggleMandatory(act.activityId)}
                          className="accent-[var(--gob-gold)]"
                        />
                        Mandatory
                      </label>

                      {def.editorMode !== 'finalReview' && (
                        <button
                          type="button"
                          onClick={() => toggleInlineExpanded(act)}
                          className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--gob-border)] px-2 text-[11px] font-medium"
                        >
                          {inlineEditorsByDefault ? (
                            expanded ? (
                              <>
                                <ChevronDown className="size-3.5 text-[var(--gob-gold)]" />
                                Collapse
                              </>
                            ) : (
                              <>
                                <ChevronRight className="size-3.5 text-[var(--gob-gold)]" />
                                Expand
                              </>
                            )
                          ) : (
                            <>
                              <Settings2 className="size-3" />
                              {expanded ? 'Close' : 'Configure'}
                            </>
                          )}
                        </button>
                      )}

                      {!act.isCore && (
                        <button
                          type="button"
                          onClick={() => handleRemoveActivity(act)}
                          title="Remove optional activity"
                          className="rounded-md border border-[var(--gob-border)] p-1 text-red-400 hover:border-red-500/40 hover:bg-red-500/10"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Prerequisite Dependency Chips */}
                  {act.enabled && earlierActivities.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--gob-border)] pt-2 text-[11px]">
                      <span className="text-[var(--gob-text-muted)]">Requires prior step:</span>
                      {earlierActivities.map((prev) => {
                        const checked = (act.dependsOnActivityCodes ?? []).some(
                          (d) => d.toUpperCase() === prev.activityCode.toUpperCase(),
                        );
                        return (
                          <button
                            key={prev.activityId}
                            type="button"
                            onClick={() => handleToggleDependency(act.activityId, prev.activityCode)}
                            className={cn(
                              'rounded-full border px-2 py-0.5 text-[10px] font-medium transition',
                              checked
                                ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                                : 'border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] text-[var(--gob-text-muted)] hover:text-[var(--gob-text-primary)]',
                            )}
                          >
                            {checked ? '✓ ' : '+ '}
                            {getActivityDefinition(prev.activityType).shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Directly Editable Inline Capability Content */}
                  {inlineEditorsByDefault &&
                    expanded &&
                    def.editorMode === 'capabilityEditor' &&
                    def.capabilityKey && (
                      <div className="mt-3 border-t border-[var(--gob-border)] pt-3">
                        <StageCapabilitiesEditor
                          capabilities={config.capabilities ?? {}}
                          focusedCapabilityKey={def.capabilityKey}
                          onChange={(nextCaps) => {
                            onChangeConfig({
                              ...config,
                              activities,
                              capabilities: nextCaps,
                            });
                          }}
                        />
                      </div>
                    )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Non-Composite Stages: Section B (Core Activities) & Section D (Optional Activities) */}
      {!profile.isCompositeSequence && (
        <>
          {/* Section B — Core Activities */}
          {coreActivities.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold tracking-wide text-[var(--gob-text-secondary)] uppercase">
                  Core Stage Activities
                </h4>
                <span className="text-[11px] text-[var(--gob-text-muted)]">
                  Defined by {profile.profileLabel}
                </span>
              </div>

              <div className="space-y-3">
                {coreActivities.map((act) => {
                  const Icon = ACTIVITY_ICONS[act.activityType] ?? Sparkles;
                  const status = isActivityConfigured(act.activityType, config);
                  const def = getActivityDefinition(act.activityType);
                  const expanded = isInlineExpanded(act);

                  return (
                    <div
                      key={act.activityId}
                      className={cn(
                        'rounded-xl border p-3 transition',
                        !inlineEditorsByDefault && expanded
                          ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)]'
                          : 'border-[var(--gob-border-gold)]/60 bg-[var(--gob-bg-card)]',
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="gob-icon-badge flex size-8 shrink-0 items-center justify-center rounded-lg">
                            <Icon className="size-4 text-[var(--gob-gold)]" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                                {act.displayName}
                              </p>
                              <span className="rounded bg-[var(--gob-gold-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--gob-gold-light)]">
                                Core
                              </span>
                              <span
                                className={cn(
                                  'rounded px-1.5 py-0.5 text-[10px] font-medium',
                                  status.configured
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-300',
                                )}
                              >
                                {status.configured ? 'Configured' : 'Needs Setup'}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[var(--gob-text-muted)]">
                              {status.summary}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {def.editorMode !== 'finalReview' ? (
                            <button
                              type="button"
                              onClick={() => toggleInlineExpanded(act)}
                              className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--gob-border)] px-2.5 text-[11px] font-medium"
                            >
                              {inlineEditorsByDefault && def.editorMode === 'capabilityEditor' ? (
                                expanded ? (
                                  <>
                                    <ChevronDown className="size-3.5 text-[var(--gob-gold)]" />
                                    Collapse
                                  </>
                                ) : (
                                  <>
                                    <ChevronRight className="size-3.5 text-[var(--gob-gold)]" />
                                    Expand
                                  </>
                                )
                              ) : (
                                <>
                                  <Settings2 className="size-3.5" />
                                  {expanded
                                    ? 'Close Editor'
                                    : def.editorMode === 'formsTab'
                                      ? 'Configure Form'
                                      : def.editorMode === 'documentsTab'
                                        ? 'Configure Documents'
                                        : 'Configure Activity'}
                                </>
                              )}
                            </button>
                          ) : (
                            <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                              Dynamic Runtime Active
                            </span>
                          )}
                        </div>
                      </div>

                      {inlineEditorsByDefault &&
                        expanded &&
                        def.editorMode === 'capabilityEditor' &&
                        def.capabilityKey && (
                          <div className="mt-3 border-t border-[var(--gob-border)] pt-3">
                            <StageCapabilitiesEditor
                              capabilities={config.capabilities ?? {}}
                              focusedCapabilityKey={def.capabilityKey}
                              onChange={(nextCaps) => {
                                onChangeConfig({
                                  ...config,
                                  activities,
                                  capabilities: nextCaps,
                                });
                              }}
                            />
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section D — Configured Optional Activities */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold tracking-wide text-[var(--gob-text-secondary)] uppercase">
                Attached Optional Activities ({optionalActivities.length})
              </h4>
            </div>

            {optionalActivities.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-4 py-5 text-center">
                <p className="text-xs text-[var(--gob-text-secondary)]">
                  No optional activities attached to this stage yet.
                </p>
                <p className="mt-1 text-[11px] text-[var(--gob-text-muted)]">
                  Click <strong>+ Add Activity</strong> above to attach reusable capabilities such
                  as Photo Upload, Document Collection, eSign, or Policies when needed.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {optionalActivities.map((act, optIdx) => {
                  const Icon = ACTIVITY_ICONS[act.activityType] ?? Sparkles;
                  const status = isActivityConfigured(act.activityType, config);
                  const def = getActivityDefinition(act.activityType);
                  const expanded = isInlineExpanded(act);

                  return (
                    <div
                      key={act.activityId}
                      className={cn(
                        'rounded-xl border p-3 transition',
                        !inlineEditorsByDefault && expanded
                          ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)]'
                          : act.enabled
                            ? 'border-[var(--gob-border)] bg-[var(--gob-bg-card)]'
                            : 'border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] opacity-60',
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="gob-icon-badge flex size-7 shrink-0 items-center justify-center rounded-lg">
                            <Icon className="size-3.5 text-[var(--gob-gold)]" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                                {act.displayName}
                              </p>
                              <span
                                className={cn(
                                  'rounded px-1.5 py-0.5 text-[10px] font-medium',
                                  status.configured
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-300',
                                )}
                              >
                                {status.configured ? 'Configured' : 'Needs Setup'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--gob-text-muted)]">
                              {status.summary}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {def.supportsOrdering && optionalActivities.length > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={optIdx === 0}
                                onClick={() => handleMoveActivity(act.activityId, -1)}
                                title="Move up"
                                className="rounded-md border border-[var(--gob-border)] p-1 text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-gold)] disabled:opacity-30"
                              >
                                <ArrowUp className="size-3" />
                              </button>
                              <button
                                type="button"
                                disabled={optIdx === optionalActivities.length - 1}
                                onClick={() => handleMoveActivity(act.activityId, 1)}
                                title="Move down"
                                className="rounded-md border border-[var(--gob-border)] p-1 text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-gold)] disabled:opacity-30"
                              >
                                <ArrowDown className="size-3" />
                              </button>
                            </>
                          )}

                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-2 py-1 text-[11px] text-[var(--gob-text-secondary)]">
                            <input
                              type="checkbox"
                              checked={act.enabled}
                              onChange={() => handleToggleEnabled(act.activityId)}
                              className="accent-[var(--gob-gold)]"
                            />
                            Enabled
                          </label>

                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-2 py-1 text-[11px] text-[var(--gob-text-secondary)]">
                            <input
                              type="checkbox"
                              checked={act.mandatory}
                              disabled={!act.enabled}
                              onChange={() => handleToggleMandatory(act.activityId)}
                              className="accent-[var(--gob-gold)]"
                            />
                            Mandatory
                          </label>

                          <button
                            type="button"
                            onClick={() => toggleInlineExpanded(act)}
                            className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--gob-border)] px-2 text-[11px] font-medium"
                          >
                            {inlineEditorsByDefault && def.editorMode === 'capabilityEditor' ? (
                              expanded ? (
                                <>
                                  <ChevronDown className="size-3.5 text-[var(--gob-gold)]" />
                                  Collapse
                                </>
                              ) : (
                                <>
                                  <ChevronRight className="size-3.5 text-[var(--gob-gold)]" />
                                  Expand
                                </>
                              )
                            ) : (
                              <>
                                <Settings2 className="size-3" />
                                {expanded ? 'Close' : 'Configure'}
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveActivity(act)}
                            title="Remove activity from stage"
                            className="rounded-md border border-[var(--gob-border)] p-1 text-red-400 hover:border-red-500/40 hover:bg-red-500/10"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>

                      {inlineEditorsByDefault &&
                        expanded &&
                        def.editorMode === 'capabilityEditor' &&
                        def.capabilityKey && (
                          <div className="mt-3 border-t border-[var(--gob-border)] pt-3">
                            <StageCapabilitiesEditor
                              capabilities={config.capabilities ?? {}}
                              focusedCapabilityKey={def.capabilityKey}
                              onChange={(nextCaps) => {
                                onChangeConfig({
                                  ...config,
                                  activities,
                                  capabilities: nextCaps,
                                });
                              }}
                            />
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Section E — Contextual Inline Activity Configuration Surface (used only when inlineEditorsByDefault is false) */}
      {!inlineEditorsByDefault && editingActivity && editingCapabilityKey && (
        <div className="space-y-2 rounded-xl border border-[var(--gob-gold)] bg-[var(--gob-bg-secondary)] p-3.5 shadow-xl">
          <div className="flex items-center justify-between border-b border-[var(--gob-border)] pb-2">
            <div>
              <p className="text-xs font-bold text-[var(--gob-gold-light)]">
                Configure Activity: {editingActivity.displayName}
              </p>
              <p className="text-[11px] text-[var(--gob-text-muted)]">
                Changes save directly to this stage&apos;s published snapshot configuration.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingActivityId(null)}
              className="rounded-lg border border-[var(--gob-border)] p-1 text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-gold)] hover:text-[var(--gob-text-primary)]"
            >
              <X className="size-3.5" />
            </button>
          </div>

          <StageCapabilitiesEditor
            capabilities={config.capabilities ?? {}}
            focusedCapabilityKey={editingCapabilityKey}
            onCloseFocused={() => setEditingActivityId(null)}
            onChange={(nextCaps) => {
              onChangeConfig({
                ...config,
                activities,
                capabilities: nextCaps,
              });
            }}
          />
        </div>
      )}
    </div>
  );
}
