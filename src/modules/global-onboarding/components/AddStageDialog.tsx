import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, X } from 'lucide-react';

import { cn } from '@/utils/cn';

import { STAGE_ICON_OPTIONS, STAGE_OWNER_OPTIONS } from '../constants/globalOnboarding.constants';
import type { CreateGobStagePayload, GobStageLibraryItem } from '../types/globalOnboarding.types';
import { StageIcon } from './StageIcon';

interface AddStageDialogProps {
  open: boolean;
  library: GobStageLibraryItem[];
  presetLibraryItem: GobStageLibraryItem | null;
  insertAtOrder?: number | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateGobStagePayload) => Promise<void> | void;
}

export function AddStageDialog({
  open,
  library,
  presetLibraryItem,
  insertAtOrder,
  isSubmitting,
  onClose,
  onSubmit,
}: AddStageDialogProps) {
  const [selectedLibraryId, setSelectedLibraryId] = useState<string>('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [stageType, setStageType] = useState('Custom Step');
  const [category, setCategory] = useState('Custom');
  const [iconKey, setIconKey] = useState('sliders');
  const [stageOwner, setStageOwner] = useState('HR Admin');
  const [isEnabled, setIsEnabled] = useState(true);
  const [isMandatory, setIsMandatory] = useState(true);
  const [candidateVisible, setCandidateVisible] = useState(true);
  const [isConditional, setIsConditional] = useState(false);
  const [conditionSummary, setConditionSummary] = useState('');

  useEffect(() => {
    if (!open) return;
    if (presetLibraryItem) {
      setSelectedLibraryId(presetLibraryItem.id);
      setName(presetLibraryItem.code === 'CUSTOM_STEP' ? '' : presetLibraryItem.name);
      setDescription(presetLibraryItem.description);
      setStageType(presetLibraryItem.stageType);
      setCategory(presetLibraryItem.category);
      setIconKey(presetLibraryItem.iconKey);
      setStageOwner(presetLibraryItem.defaultOwner || 'HR Admin');
      setIsEnabled(true);
      setIsMandatory(presetLibraryItem.defaultMandatory);
      setCandidateVisible(presetLibraryItem.defaultCandidateVisible);
      setIsConditional(presetLibraryItem.defaultConditional);
      setConditionSummary('');
    } else {
      setSelectedLibraryId('');
      setName('');
      setDescription('');
      setStageType('Custom Step');
      setCategory('Custom');
      setIconKey('sliders');
      setStageOwner('HR Admin');
      setIsEnabled(true);
      setIsMandatory(true);
      setCandidateVisible(true);
      setIsConditional(false);
      setConditionSummary('');
    }
  }, [open, presetLibraryItem]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  function handleSelectTemplate(id: string) {
    setSelectedLibraryId(id);
    const match = library.find((item) => item.id === id);
    if (!match) return;
    if (match.code !== 'CUSTOM_STEP') setName(match.name);
    setDescription(match.description);
    setStageType(match.stageType);
    setCategory(match.category);
    setIconKey(match.iconKey);
    setStageOwner(match.defaultOwner || 'HR Admin');
    setIsMandatory(match.defaultMandatory);
    setCandidateVisible(match.defaultCandidateVisible);
    setIsConditional(match.defaultConditional);
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const isCustom = !selectedLibraryId || stageType === 'Custom Step';
    await onSubmit({
      stageLibraryItemId: selectedLibraryId || null,
      name: name.trim(),
      description: description.trim(),
      stageType,
      category,
      iconKey,
      stageOwner,
      isEnabled,
      isMandatory,
      candidateVisible,
      isConditional,
      conditionSummary: isConditional ? conditionSummary.trim() || null : null,
      isCustom,
      insertAtOrder: insertAtOrder ?? null,
    });
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Add onboarding stage"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[440px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        {/* Compact Drawer Header */}
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-[var(--gob-text-primary)]">
              {presetLibraryItem?.code === 'CUSTOM_STEP' || !presetLibraryItem
                ? 'Add Onboarding Stage'
                : `Add Stage: ${presetLibraryItem.name}`}
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
              Configure stage metadata before adding it to this workflow.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add stage drawer"
            className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-gold-soft-border)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        {/* Scrollable Drawer Body */}
        <form onSubmit={handleFormSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="gob-scrollbar flex-1 space-y-3.5 overflow-y-auto p-4">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Stage Library Type
              </label>
              <select
                value={selectedLibraryId}
                onChange={(e) => handleSelectTemplate(e.target.value)}
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              >
                <option value="">Custom Step</option>
                {library.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Stage Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Medical Fitness Check"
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
                placeholder="Explain what this stage collects, verifies, or triggers..."
                className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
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

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Stage Type Label
                </label>
                <input
                  type="text"
                  value={stageType}
                  onChange={(e) => setStageType(e.target.value)}
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            </div>

            {/* Uniform 2x2 Toggles */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Enabled', value: isEnabled, set: setIsEnabled },
                { label: 'Mandatory', value: isMandatory, set: setIsMandatory },
                { label: 'Candidate Visible', value: candidateVisible, set: setCandidateVisible },
                { label: 'Conditional', value: isConditional, set: setIsConditional },
              ].map((toggle) => (
                <div
                  key={toggle.label}
                  className="gob-card flex h-10 items-center justify-between gap-2 rounded-lg px-3"
                >
                  <span className="whitespace-nowrap text-xs font-medium text-[var(--gob-text-primary)]">
                    {toggle.label}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={toggle.value}
                    data-checked={toggle.value ? 'true' : 'false'}
                    onClick={() => toggle.set((v) => !v)}
                    className="gob-switch"
                  >
                    <span className="gob-switch-thumb" />
                  </button>
                </div>
              ))}
            </div>

            {isConditional && (
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Condition Summary
                </label>
                <input
                  type="text"
                  value={conditionSummary}
                  onChange={(e) => setConditionSummary(e.target.value)}
                  placeholder="e.g. Required for international transfers"
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            )}

            {/* Compact Icon Picker */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Icon
              </label>
              <div className="grid grid-cols-8 gap-1.5">
                {STAGE_ICON_OPTIONS.slice(0, 16).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setIconKey(opt.key)}
                    title={opt.label}
                    className={cn(
                      'flex h-8 items-center justify-center rounded-lg border transition-colors',
                      iconKey === opt.key
                        ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                        : 'border-[var(--gob-border)] bg-[var(--gob-bg-card)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-strong)]',
                    )}
                  >
                    <StageIcon iconKey={opt.key} className="size-3.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pinned Drawer Footer */}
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
              disabled={isSubmitting || !name.trim()}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs"
            >
              <Plus className="size-3.5" />
              {isSubmitting ? 'Adding...' : 'Add to Workflow'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
