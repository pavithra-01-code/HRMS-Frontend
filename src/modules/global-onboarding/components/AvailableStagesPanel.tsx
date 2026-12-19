import { useMemo, useState } from 'react';
import { GripVertical, Plus, Search } from 'lucide-react';

import type { GobStageLibraryItem } from '../types/globalOnboarding.types';

interface AvailableStagesPanelProps {
  library: GobStageLibraryItem[];
  existingStageCodes: Set<string>;
  isLoading?: boolean;
  disabled?: boolean;
  onAddFromLibrary: (item: GobStageLibraryItem) => void;
  onOpenAddCustom: () => void;
}

export function AvailableStagesPanel({
  library,
  existingStageCodes,
  isLoading,
  disabled,
  onAddFromLibrary,
  onOpenAddCustom,
}: AvailableStagesPanelProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return library;
    return library.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.stageType.toLowerCase().includes(q),
    );
  }, [library, search]);

  return (
    <aside className="gob-panel flex flex-col rounded-xl p-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-10rem)]">
      {/* Compact Header matching Reference */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--gob-text-primary)]">Available Steps</h2>
        <button
          type="button"
          onClick={onOpenAddCustom}
          disabled={disabled}
          className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs font-medium disabled:opacity-40"
        >
          <Plus className="size-3.5" />
          Add Step
        </button>
      </div>

      {/* Subtle Filter Input */}
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--gob-text-muted)]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search steps..."
          className="gob-input h-8 w-full rounded-lg pr-2.5 pl-8 text-xs"
        />
      </div>

      {/* Clean Single-Line Stage Library Items */}
      <div className="gob-scrollbar flex-1 space-y-2 overflow-y-auto pr-0.5">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-10 animate-pulse rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)]"
            />
          ))
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--gob-border)] px-3 py-6 text-center text-xs text-[var(--gob-text-muted)]">
            No matching steps.
          </div>
        ) : (
          filtered.map((item) => {
            const alreadyAdded =
              !item.allowMultiple && existingStageCodes.has(item.code.toUpperCase());
            return (
              <div
                key={item.id}
                draggable={!disabled && !alreadyAdded}
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-gob-library-id', item.id);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => {
                  if (!disabled && !alreadyAdded) onAddFromLibrary(item);
                }}
                role="button"
                tabIndex={disabled || alreadyAdded ? -1 : 0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !disabled && !alreadyAdded) {
                    e.preventDefault();
                    onAddFromLibrary(item);
                  }
                }}
                title={alreadyAdded ? `${item.name} is already in workflow` : item.description}
                className={`gob-card group flex h-10 items-center justify-between gap-2 rounded-lg px-3 ${
                  disabled || alreadyAdded
                    ? 'cursor-not-allowed opacity-45'
                    : 'cursor-pointer hover:border-[var(--gob-gold-soft-border)]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <GripVertical className="size-3.5 shrink-0 text-[var(--gob-text-muted)] opacity-70 group-hover:text-[var(--gob-gold)] group-hover:opacity-100" />
                  <span className="truncate text-[13px] font-medium text-[var(--gob-text-primary)]">
                    {item.name}
                  </span>
                </div>
                <Plus className="size-3.5 shrink-0 text-[var(--gob-text-secondary)] transition-colors group-hover:text-[var(--gob-gold-light)]" />
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
