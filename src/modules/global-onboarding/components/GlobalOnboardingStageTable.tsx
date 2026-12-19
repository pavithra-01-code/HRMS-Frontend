import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  MoreVertical,
  Pencil,
  Power,
  Trash2,
} from 'lucide-react';

import { cn } from '@/utils/cn';

import type { GobStage } from '../types/globalOnboarding.types';
import { StageIcon } from './StageIcon';

interface GlobalOnboardingStageTableProps {
  stages: GobStage[];
  selectedStageId: string | null;
  compactMode?: boolean;
  onSelectStage: (stage: GobStage) => void;
  onToggleEnabled: (stage: GobStage, enabled: boolean) => void;
  onDuplicate: (stage: GobStage) => void;
  onDelete: (stage: GobStage) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
}

export function GlobalOnboardingStageTable({
  stages,
  selectedStageId,
  compactMode = false,
  onSelectStage,
  onToggleEnabled,
  onDuplicate,
  onDelete,
  onReorder,
}: GlobalOnboardingStageTableProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [openMenuStage, setOpenMenuStage] = useState<GobStage | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);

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

  return (
    <div className="gob-scrollbar overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] text-[11px] font-medium text-[var(--gob-text-secondary)]">
            <th className="w-8 px-2 py-2.5 text-center" aria-label="Drag handle" />
            <th className="w-9 px-2 py-2.5 text-center">#</th>
            <th className="px-2.5 py-2.5">Stage Name</th>
            <th className="px-2.5 py-2.5">Stage Type</th>
            <th className="w-24 px-2.5 py-2.5 text-center">Mandatory</th>
            {!compactMode && <th className="hidden px-2.5 py-2.5 xl:table-cell">Owner</th>}
            {!compactMode && (
              <th className="hidden px-2.5 py-2.5 text-center 2xl:table-cell">Visible</th>
            )}
            <th className="w-20 px-2.5 py-2.5 text-center">Status</th>
            <th className="w-20 px-2.5 py-2.5 text-right">Actions</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[var(--gob-border)]">
          {stages.length === 0 ? (
            <tr>
              <td
                colSpan={compactMode ? 7 : 9}
                className="px-6 py-10 text-center text-xs text-[var(--gob-text-secondary)]"
              >
                No onboarding stages match your current search or filter.
              </td>
            </tr>
          ) : (
            stages.map((stage, idx) => {
              const isSelected = stage.id === selectedStageId;
              return (
                <tr
                  key={stage.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-gob-stage-id', stage.id);
                    setDraggingId(stage.id);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dropTargetId !== stage.id) setDropTargetId(stage.id);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropTargetId(null);
                    const fromId =
                      draggingId || e.dataTransfer.getData('application/x-gob-stage-id');
                    setDraggingId(null);
                    const fromIdx = stages.findIndex((s) => s.id === fromId);
                    if (fromIdx >= 0 && fromIdx !== idx) {
                      onReorder(fromIdx, idx);
                    }
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDropTargetId(null);
                  }}
                  onClick={() => onSelectStage(stage)}
                  className={cn(
                    'cursor-pointer transition-colors',
                    isSelected
                      ? 'bg-[var(--gob-gold-soft)] ring-1 ring-inset ring-[var(--gob-gold)]'
                      : 'hover:bg-[var(--gob-bg-card-hover)]',
                    dropTargetId === stage.id && draggingId !== stage.id && 'gob-card-drop-target',
                    !stage.isEnabled && 'opacity-55',
                  )}
                >
                  {/* Drag Handle */}
                  <td className="px-2 py-2.5 text-center">
                    <GripVertical className="mx-auto size-3.5 cursor-grab text-[var(--gob-text-muted)]" />
                  </td>

                  {/* Order */}
                  <td className="px-2 py-2.5 text-center font-mono text-[11px] text-[var(--gob-text-secondary)]">
                    {idx + 1}
                  </td>

                  {/* Stage Name */}
                  <td className="px-2.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <StageIcon
                        iconKey={stage.iconKey}
                        className={cn(
                          'size-4 shrink-0',
                          isSelected ? 'text-[var(--gob-gold-light)]' : 'text-[var(--gob-gold)]',
                        )}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              'truncate font-semibold',
                              isSelected
                                ? 'text-[var(--gob-gold-light)]'
                                : 'text-[var(--gob-text-primary)]',
                            )}
                          >
                            {stage.name}
                          </span>
                          {stage.isCustom && (
                            <span className="rounded border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-1 py-0 text-[9px] text-[var(--gob-gold-light)]">
                              Custom
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Stage Type */}
                  <td className="px-2.5 py-2.5 text-[var(--gob-text-secondary)]">
                    <span className="truncate block max-w-[140px]">{stage.stageType}</span>
                  </td>

                  {/* Mandatory */}
                  <td className="px-2.5 py-2.5 text-center">
                    {stage.isConditional ? (
                      <span className="inline-flex min-w-[68px] justify-center rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                        Conditional
                      </span>
                    ) : stage.isMandatory ? (
                      <span className="inline-flex min-w-[42px] justify-center rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        Yes
                      </span>
                    ) : (
                      <span className="inline-flex min-w-[42px] justify-center rounded-md border border-[var(--gob-border-strong)] bg-[var(--gob-bg-card)] px-2 py-0.5 text-[10px] font-medium text-[var(--gob-text-secondary)]">
                        No
                      </span>
                    )}
                  </td>

                  {/* Owner */}
                  {!compactMode && (
                    <td className="hidden px-2.5 py-2.5 text-[var(--gob-text-secondary)] xl:table-cell">
                      {stage.stageOwner}
                    </td>
                  )}

                  {/* Candidate Visible */}
                  {!compactMode && (
                    <td className="hidden px-2.5 py-2.5 text-center text-[11px] text-[var(--gob-text-secondary)] 2xl:table-cell">
                      {stage.candidateVisible ? 'Yes' : 'Internal'}
                    </td>
                  )}

                  {/* Status Toggle */}
                  <td
                    className="px-2.5 py-2.5 text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      role="switch"
                      aria-checked={stage.isEnabled}
                      aria-label={`Toggle ${stage.name}`}
                      data-checked={stage.isEnabled ? 'true' : 'false'}
                      onClick={() => onToggleEnabled(stage, !stage.isEnabled)}
                      className="gob-switch mx-auto"
                    >
                      <span className="gob-switch-thumb" />
                    </button>
                  </td>

                  {/* Actions */}
                  <td
                    className="px-2.5 py-2.5 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        title={`Configure ${stage.name}`}
                        onClick={() => onSelectStage(stage)}
                        className="flex size-6 items-center justify-center rounded text-[var(--gob-text-secondary)] hover:bg-[var(--gob-bg-secondary)] hover:text-[var(--gob-gold-light)]"
                      >
                        <Pencil className="size-3.5" />
                      </button>

                      <button
                        type="button"
                        aria-label={`More actions for ${stage.name}`}
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setMenuPos({
                            top: Math.min(window.innerHeight - 210, rect.bottom + 4),
                            left: Math.max(8, rect.right - 165),
                          });
                          setOpenMenuStage(stage);
                        }}
                        className="flex size-6 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-secondary)] hover:text-[var(--gob-text-primary)]"
                      >
                        <MoreVertical className="size-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {/* Portal-mounted Overflow Menu */}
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
                onSelectStage(target);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <Pencil className="size-3 text-[var(--gob-gold)]" />
              Configure
            </button>
            <button
              type="button"
              onClick={() => {
                const target = openMenuStage;
                setOpenMenuStage(null);
                onDuplicate(target);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <Copy className="size-3 text-[var(--gob-gold)]" />
              Duplicate
            </button>
            <button
              type="button"
              onClick={() => {
                const idx = stages.findIndex((s) => s.id === openMenuStage.id);
                setOpenMenuStage(null);
                if (idx > 0) onReorder(idx, idx - 1);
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
                if (idx >= 0 && idx < stages.length - 1) onReorder(idx, idx + 1);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <ArrowDown className="size-3" />
              Move Down
            </button>
            <button
              type="button"
              onClick={() => {
                const target = openMenuStage;
                setOpenMenuStage(null);
                onToggleEnabled(target, !target.isEnabled);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <Power className="size-3" />
              {openMenuStage.isEnabled ? 'Disable' : 'Enable'}
            </button>
            <div className="my-1 border-t border-[var(--gob-border)]" />
            <button
              type="button"
              onClick={() => {
                const target = openMenuStage;
                setOpenMenuStage(null);
                onDelete(target);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="size-3" />
              Remove
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
}
