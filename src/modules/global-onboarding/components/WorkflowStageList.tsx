import { useState } from 'react';
import { CheckCircle2, Eye, Info, Plus } from 'lucide-react';

import type {
  GobConfigurationDetail,
  GobStage,
  GobStageLibraryItem,
} from '../types/globalOnboarding.types';
import { WorkflowStageItem } from './WorkflowStageItem';

interface WorkflowStageListProps {
  configuration: GobConfigurationDetail | undefined;
  stages: GobStage[];
  library: GobStageLibraryItem[];
  selectedStageId: string | null;
  isLoading?: boolean;
  isBusy?: boolean;
  onReorder: (orderedIds: string[]) => void;
  onDropLibraryItem: (item: GobStageLibraryItem, insertAtOrder: number) => void;
  onToggleEnabled: (stage: GobStage, enabled: boolean) => void;
  onConfigure: (stage: GobStage) => void;
  onDuplicate: (stage: GobStage) => void;
  onRemove: (stage: GobStage) => void;
  onOpenPreview: () => void;
  onValidate: () => void;
  onOpenAddStage: () => void;
}

export function WorkflowStageList({
  configuration,
  stages,
  library,
  selectedStageId,
  isLoading,
  isBusy,
  onReorder,
  onDropLibraryItem,
  onToggleEnabled,
  onConfigure,
  onDuplicate,
  onRemove,
  onOpenPreview,
  onValidate,
  onOpenAddStage,
}: WorkflowStageListProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  function moveStageByIndex(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= stages.length) return;
    const next = [...stages];
    const [moved] = next.splice(fromIdx, 1);
    if (!moved) return;
    next.splice(toIdx, 0, moved);
    onReorder(next.map((s) => s.id));
  }

  function handleDropOnStage(e: React.DragEvent, targetStage: GobStage, targetIdx: number) {
    e.preventDefault();
    setDropTargetId(null);

    const libraryId = e.dataTransfer.getData('application/x-gob-library-id');
    if (libraryId) {
      const libItem = library.find((i) => i.id === libraryId);
      if (libItem) {
        onDropLibraryItem(libItem, targetIdx + 1);
      }
      return;
    }

    const draggedStageId = draggingId || e.dataTransfer.getData('application/x-gob-stage-id');
    setDraggingId(null);
    if (!draggedStageId || draggedStageId === targetStage.id) return;

    const fromIdx = stages.findIndex((s) => s.id === draggedStageId);
    if (fromIdx < 0) return;
    moveStageByIndex(fromIdx, targetIdx);
  }

  return (
    <section className="gob-panel flex min-w-0 flex-col rounded-xl p-4 sm:p-5">
      {/* Single-Row Workflow Header matching Reference */}
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight text-[var(--gob-text-primary)]">
              Onboarding Flow – {configuration?.countryName ?? 'India'}
            </h2>
            {configuration && (
              <span
                className={
                  configuration.status === 'Published'
                    ? 'rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300'
                    : 'rounded-full border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--gob-gold-light)]'
                }
              >
                {configuration.status}
                {configuration.publishedVersionNumber
                  ? ` v${configuration.publishedVersionNumber}`
                  : ` v${configuration.currentVersionNumber}`}
              </span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--gob-text-secondary)]">
            <Info className="size-3.5 shrink-0 text-[var(--gob-gold)]" />
            <span className="truncate">
              Drag and drop to reorder • Toggle to enable/disable • Click to configure each step
            </span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={!configuration || isBusy}
            onClick={onValidate}
            title="Validate workflow rules"
            className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium disabled:opacity-40"
          >
            <CheckCircle2 className="size-3.5 text-[var(--gob-gold)]" />
            <span className="hidden xl:inline">Validate</span>
          </button>

          <button
            type="button"
            disabled={!configuration}
            onClick={onOpenPreview}
            className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium disabled:opacity-40"
          >
            <Eye className="size-3.5" />
            Preview Flow
          </button>
        </div>
      </div>

      {/* Vertical Connected Stage List */}
      <div className="gob-scrollbar flex-1 space-y-2.5 overflow-y-auto pr-0.5">
        {isLoading ? (
          Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[52px] animate-pulse rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)]"
            />
          ))
        ) : stages.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--gob-border-strong)] px-6 py-12 text-center">
            <p className="text-sm font-medium text-[var(--gob-text-primary)]">
              No onboarding stages configured yet
            </p>
            <p className="mt-1 max-w-md text-xs text-[var(--gob-text-secondary)]">
              Add stages from the Available Steps panel on the left or create a custom stage to build
              your {configuration?.countryName ?? ''} onboarding workflow.
            </p>
            <button
              type="button"
              onClick={onOpenAddStage}
              className="gob-btn-gold mt-4 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs"
            >
              <Plus className="size-3.5" />
              Add First Stage
            </button>
          </div>
        ) : (
          stages.map((stage, idx) => (
            <WorkflowStageItem
              key={stage.id}
              stage={stage}
              index={idx}
              total={stages.length}
              isSelected={selectedStageId === stage.id}
              isDragging={draggingId === stage.id}
              isDropTarget={dropTargetId === stage.id && draggingId !== stage.id}
              disabled={isBusy}
              onDragStart={() => setDraggingId(stage.id)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dropTargetId !== stage.id) setDropTargetId(stage.id);
              }}
              onDrop={(e) => handleDropOnStage(e, stage, idx)}
              onDragEnd={() => {
                setDraggingId(null);
                setDropTargetId(null);
              }}
              onToggleEnabled={(enabled) => onToggleEnabled(stage, enabled)}
              onConfigure={() => onConfigure(stage)}
              onDuplicate={() => onDuplicate(stage)}
              onRemove={() => onRemove(stage)}
              onMoveUp={() => moveStageByIndex(idx, idx - 1)}
              onMoveDown={() => moveStageByIndex(idx, idx + 1)}
            />
          ))
        )}
      </div>
    </section>
  );
}
