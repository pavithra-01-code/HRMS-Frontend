import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Info, Lock, Save, X } from 'lucide-react';

import { cn } from '@/utils/cn';

import {
  STAGE_CONFIG_TABS,
  STAGE_ICON_OPTIONS,
  STAGE_OWNER_OPTIONS,
  type StageConfigTabKey,
} from '../constants/globalOnboarding.constants';
import type { GobStage, UpdateGobStagePayload } from '../types/globalOnboarding.types';
import { StageIcon } from './StageIcon';

interface StageConfigurationDrawerProps {
  stage: GobStage | null;
  open: boolean;
  isSaving?: boolean;
  onClose: () => void;
  onSave: (stageId: string, payload: UpdateGobStagePayload) => Promise<void> | void;
}

export function StageConfigurationDrawer({
  stage,
  open,
  isSaving,
  onClose,
  onSave,
}: StageConfigurationDrawerProps) {
  const [activeTab, setActiveTab] = useState<StageConfigTabKey>('basic');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [stageType, setStageType] = useState('');
  const [category, setCategory] = useState('');
  const [iconKey, setIconKey] = useState('layers');
  const [stageOwner, setStageOwner] = useState('HR Admin');
  const [isEnabled, setIsEnabled] = useState(true);
  const [isMandatory, setIsMandatory] = useState(true);
  const [candidateVisible, setCandidateVisible] = useState(true);
  const [isConditional, setIsConditional] = useState(false);
  const [conditionSummary, setConditionSummary] = useState('');
  const [instructions, setInstructions] = useState('');

  useEffect(() => {
    if (!stage) return;
    setActiveTab('basic');
    setName(stage.name);
    setDescription(stage.description);
    setStageType(stage.stageType);
    setCategory(stage.category);
    setIconKey(stage.iconKey || 'layers');
    setStageOwner(stage.stageOwner || 'HR Admin');
    setIsEnabled(stage.isEnabled);
    setIsMandatory(stage.isMandatory);
    setCandidateVisible(stage.candidateVisible);
    setIsConditional(stage.isConditional);
    setConditionSummary(stage.conditionSummary ?? '');
    setInstructions(stage.instructions ?? '');
  }, [stage]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !stage || typeof document === 'undefined') return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stage || !name.trim()) return;
    await onSave(stage.id, {
      name: name.trim(),
      description: description.trim(),
      stageType: stageType.trim() || stage.stageType,
      category: category.trim() || stage.category,
      iconKey,
      stageOwner,
      isEnabled,
      isMandatory,
      candidateVisible,
      isConditional,
      conditionSummary: isConditional ? conditionSummary.trim() || null : null,
      instructions: instructions.trim() || null,
    });
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Configure ${stage.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[440px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        {/* Compact Drawer Header */}
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="gob-icon-badge flex size-8 shrink-0 items-center justify-center rounded-lg">
              <StageIcon iconKey={iconKey} className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-sm font-semibold text-[var(--gob-text-primary)]">
                  {stage.name}
                </h3>
                <span className="shrink-0 rounded border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--gob-gold-light)]">
                  #{stage.sortOrder}
                </span>
              </div>
              <p className="truncate text-[11px] text-[var(--gob-text-secondary)]">
                {stage.stageType} · {stage.category}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close stage configuration"
            className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-gold-soft-border)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        {/* Compact Configuration Tabs */}
        <div className="gob-scrollbar flex gap-1 overflow-x-auto border-b border-[var(--gob-border)] bg-[var(--gob-bg-primary)] px-3 py-2">
          {STAGE_CONFIG_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                  isActive
                    ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                    : 'border-transparent text-[var(--gob-text-secondary)] hover:bg-[var(--gob-bg-panel)] hover:text-[var(--gob-text-primary)]',
                )}
              >
                {tab.label}
                {!tab.ready && <Lock className="size-2.5 opacity-50" />}
              </button>
            );
          })}
        </div>

        {/* Compact Drawer Body */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="gob-scrollbar flex-1 space-y-3.5 overflow-y-auto p-4">
            {activeTab === 'basic' && (
              <>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Stage Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what happens in this stage..."
                    className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                      Stage Type
                    </label>
                    <input
                      type="text"
                      value={stageType}
                      onChange={(e) => setStageType(e.target.value)}
                      className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                      Stage Owner
                    </label>
                    <select
                      value={stageOwner}
                      onChange={(e) => setStageOwner(e.target.value)}
                      className="gob-input h-8 w-full rounded-lg px-2 text-xs"
                    >
                      {STAGE_OWNER_OPTIONS.map((owner) => (
                        <option key={owner} value={owner}>
                          {owner}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Category
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                  />
                </div>

                {/* Compact Toggle List */}
                <div className="space-y-1.5">
                  {[
                    {
                      label: 'Enabled in Workflow',
                      sub: 'Active during candidate onboarding',
                      value: isEnabled,
                      toggle: () => setIsEnabled((v) => !v),
                    },
                    {
                      label: 'Mandatory Gate',
                      sub: 'Must be completed to proceed',
                      value: isMandatory,
                      toggle: () => setIsMandatory((v) => !v),
                    },
                    {
                      label: 'Candidate Visible',
                      sub: 'Shown in candidate portal',
                      value: candidateVisible,
                      toggle: () => setCandidateVisible((v) => !v),
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="gob-card flex items-center justify-between gap-2 rounded-lg px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--gob-text-primary)]">
                          {row.label}
                        </p>
                        <p className="text-[10px] text-[var(--gob-text-muted)]">{row.sub}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={row.value}
                        data-checked={row.value ? 'true' : 'false'}
                        onClick={row.toggle}
                        className="gob-switch"
                      >
                        <span className="gob-switch-thumb" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Compact Icon Picker */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Stage Icon
                  </label>
                  <div className="grid grid-cols-8 gap-1.5">
                    {STAGE_ICON_OPTIONS.slice(0, 16).map((opt) => {
                      const active = opt.key === iconKey;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setIconKey(opt.key)}
                          title={opt.label}
                          className={cn(
                            'flex h-8 items-center justify-center rounded-lg border transition-colors',
                            active
                              ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                              : 'border-[var(--gob-border)] bg-[var(--gob-bg-card)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-strong)] hover:text-[var(--gob-text-primary)]',
                          )}
                        >
                          <StageIcon iconKey={opt.key} className="size-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'instructions' && (
              <div className="space-y-3">
                <div className="rounded-lg border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] p-2.5 text-[11px] text-[var(--gob-gold-light)]">
                  Guidance shown to{' '}
                  <strong>{candidateVisible ? 'candidates & HR owners' : stageOwner}</strong> when
                  this stage is active.
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Stage Instructions
                  </label>
                  <textarea
                    rows={6}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Provide completion instructions, accepted file formats, or SLA notes..."
                    className="gob-input w-full rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            {activeTab === 'conditions' && (
              <div className="space-y-3">
                <div className="gob-card flex items-center justify-between gap-3 rounded-lg p-3">
                  <div>
                    <p className="text-xs font-semibold text-[var(--gob-text-primary)]">
                      Conditional Stage Execution
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
                      Trigger only when policy conditions match (e.g., UAE PCC or CIBIL policy).
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isConditional}
                    data-checked={isConditional ? 'true' : 'false'}
                    onClick={() => setIsConditional((v) => !v)}
                    className="gob-switch"
                  >
                    <span className="gob-switch-thumb" />
                  </button>
                </div>

                {isConditional && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                      Condition Summary / Trigger Rule
                    </label>
                    <textarea
                      rows={3}
                      value={conditionSummary}
                      onChange={(e) => setConditionSummary(e.target.value)}
                      placeholder="e.g. Required when candidate is Outside UAE or on Visit Visa"
                      className="gob-input w-full rounded-lg px-2.5 py-2 text-xs"
                    />
                  </div>
                )}
              </div>
            )}

            {activeTab !== 'basic' &&
              activeTab !== 'instructions' &&
              activeTab !== 'conditions' && (
                <div className="rounded-xl border border-[var(--gob-border-strong)] bg-[var(--gob-bg-panel)] p-4">
                  <div className="flex items-start gap-2.5">
                    <div className="gob-icon-badge flex size-8 shrink-0 items-center justify-center rounded-lg">
                      <Info className="size-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-[var(--gob-text-primary)]">
                        {STAGE_CONFIG_TABS.find((t) => t.key === activeTab)?.label} Framework Ready
                      </h4>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--gob-text-secondary)]">
                        Structured JSON storage (
                        <code className="rounded bg-[var(--gob-bg-secondary)] px-1 py-0.5 font-mono text-[10px] text-[var(--gob-gold-light)]">
                          ConfigJson
                        </code>
                        ) is active on this stage. Phase 2 visual editors plug directly into this
                        tab.
                      </p>
                      <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-emerald-300">
                        <Check className="size-3.5" />
                        <span>Versioning & snapshot persistence enabled</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
          </div>

          {/* Compact Drawer Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              className="gob-btn-ghost h-8 rounded-lg px-3 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !name.trim()}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs"
            >
              <Save className="size-3.5" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
