import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  MoreVertical,
  Settings,
  Trash2,
} from 'lucide-react';

import { cn } from '@/utils/cn';

import type { GobStage } from '../types/globalOnboarding.types';
import { StageIcon } from './StageIcon';

interface WorkflowStageItemProps {
  stage: GobStage;
  index: number;
  total: number;
  isSelected: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  disabled?: boolean;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onToggleEnabled: (enabled: boolean) => void;
  onConfigure: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function WorkflowStageItem({
  stage,
  index,
  total,
  isSelected,
  isDragging,
  isDropTarget,
  disabled,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onToggleEnabled,
  onConfigure,
  onDuplicate,
  onRemove,
  onMoveUp,
  onMoveDown,
}: WorkflowStageItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuPortalRef = useRef<HTMLDivElement>(null);

  function openMenu() {
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuWidth = 176;
    const estimatedHeight = 196;
    const openUpward = window.innerHeight - rect.bottom < estimatedHeight + 12;
    const top = openUpward ? Math.max(8, rect.top - estimatedHeight - 4) : rect.bottom + 4;
    const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth));
    setMenuPos({ top, left });
    setMenuOpen(true);
  }

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuPortalRef.current?.contains(target)) {
        return;
      }
      setMenuOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    function handleScrollOrResize() {
      setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [menuOpen]);

  return (
    <div className="relative">
      {/* Vertical Connector Line aligned directly under the Stage Icon */}
      {index < total - 1 && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-[44px] bottom-[-12px] left-[52px] z-0 w-px"
          style={{
            background: stage.isEnabled
              ? 'linear-gradient(to bottom, rgba(212,175,55,0.45), rgba(58,58,66,0.55))'
              : 'rgba(58,58,66,0.35)',
          }}
        />
      )}

      <div
        draggable={!disabled}
        onDragStart={(e) => {
          e.dataTransfer.setData('application/x-gob-stage-id', stage.id);
          e.dataTransfer.effectAllowed = 'move';
          onDragStart();
        }}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onDragEnd={onDragEnd}
        className={cn(
          'gob-card relative z-10 flex min-h-[52px] items-center justify-between gap-3 rounded-xl px-3.5 py-2',
          isSelected && 'gob-card-selected',
          isDropTarget && 'gob-card-drop-target',
          isDragging && 'opacity-45',
          !stage.isEnabled && 'opacity-60',
        )}
      >
        {/* Left: Drag Handle + Icon + Name + Description */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            title="Drag to reorder stage"
            className="flex shrink-0 cursor-grab items-center text-[var(--gob-text-muted)] hover:text-[var(--gob-gold-light)] active:cursor-grabbing"
          >
            <GripVertical className="size-4" />
          </div>

          <div
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-lg',
              stage.isEnabled ? 'gob-icon-badge' : 'gob-icon-badge-disabled',
            )}
          >
            <StageIcon iconKey={stage.iconKey} className="size-4" />
          </div>

          <div className="grid min-w-0 flex-1 grid-cols-1 items-center gap-0.5 md:grid-cols-[minmax(175px,215px)_minmax(0,1fr)] md:gap-4">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={cn(
                  'truncate text-[13px] font-semibold',
                  stage.isEnabled
                    ? 'text-[var(--gob-text-primary)]'
                    : 'text-[var(--gob-text-secondary)] line-through decoration-[var(--gob-text-muted)]',
                )}
              >
                {stage.name}
              </span>
              {stage.isConditional && (
                <span
                  title={stage.conditionSummary || 'Conditional stage'}
                  className="shrink-0 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-medium text-amber-300"
                >
                  Conditional
                </span>
              )}
              {stage.isCustom && (
                <span className="shrink-0 rounded border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--gob-gold-light)]">
                  Custom
                </span>
              )}
            </div>

            <p
              className="truncate text-xs text-[var(--gob-text-secondary)]"
              title={stage.description}
            >
              {stage.description || 'No stage description configured.'}
            </p>
          </div>
        </div>

        {/* Right: Enable/Disable Toggle + Configure + Overflow Menu */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={stage.isEnabled}
            aria-label={`${stage.isEnabled ? 'Disable' : 'Enable'} ${stage.name}`}
            disabled={disabled}
            data-checked={stage.isEnabled ? 'true' : 'false'}
            onClick={() => onToggleEnabled(!stage.isEnabled)}
            className="gob-switch"
            title={stage.isEnabled ? 'Enabled in workflow' : 'Disabled (skipped at runtime)'}
          >
            <span className="gob-switch-thumb" />
          </button>

          <button
            type="button"
            onClick={onConfigure}
            title="Configure"
            aria-label={`Configure ${stage.name}`}
            className="gob-btn-ghost inline-flex size-8 items-center justify-center rounded-lg"
          >
            <Settings className="size-3.5 text-[var(--gob-gold)]" />
          </button>

          <button
            ref={triggerRef}
            type="button"
            aria-label={`More actions for ${stage.name}`}
            aria-expanded={menuOpen}
            onClick={openMenu}
            className={cn(
              'flex size-7 items-center justify-center rounded-lg border text-[var(--gob-text-muted)] transition-colors',
              menuOpen
                ? 'border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                : 'border-transparent hover:border-[var(--gob-border-strong)] hover:bg-[var(--gob-bg-secondary)] hover:text-[var(--gob-text-primary)]',
            )}
          >
            <MoreVertical className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Portal-mounted Overflow Menu so it ALWAYS renders above all sibling cards */}
      {menuOpen &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuPortalRef}
            role="menu"
            style={{ top: menuPos.top, left: menuPos.left }}
            className="gob-theme fixed z-[9999] w-44 rounded-xl border border-[var(--gob-border-strong)] bg-[var(--gob-bg-panel)] p-1.5 shadow-2xl"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onConfigure();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)]"
            >
              <Settings className="size-3.5 text-[var(--gob-gold)]" />
              Configure Stage
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={disabled}
              onClick={() => {
                setMenuOpen(false);
                onDuplicate();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)] disabled:opacity-40"
            >
              <Copy className="size-3.5 text-[var(--gob-text-secondary)]" />
              Duplicate Stage
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={disabled || index === 0}
              onClick={() => {
                setMenuOpen(false);
                onMoveUp();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)] disabled:opacity-40"
            >
              <ArrowUp className="size-3.5 text-[var(--gob-text-secondary)]" />
              Move Up
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={disabled || index === total - 1}
              onClick={() => {
                setMenuOpen(false);
                onMoveDown();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--gob-text-primary)] hover:bg-[var(--gob-bg-card-hover)] disabled:opacity-40"
            >
              <ArrowDown className="size-3.5 text-[var(--gob-text-secondary)]" />
              Move Down
            </button>
            <div className="my-1 border-t border-[var(--gob-border)]" />
            <button
              type="button"
              role="menuitem"
              disabled={disabled}
              onClick={() => {
                setMenuOpen(false);
                onRemove();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/10 disabled:opacity-40"
            >
              <Trash2 className="size-3.5" />
              Remove Stage
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
}
