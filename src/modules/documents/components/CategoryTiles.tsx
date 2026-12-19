import { TONE_STYLES } from '@/components/common/tones';
import { cn } from '@/utils/cn';

import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_META,
  type DocumentCategory,
} from '../constants/documents.constants';
import type { HrDocument } from '../types/documents.types';

interface CategoryTilesProps {
  documents: HrDocument[];
  selected?: DocumentCategory;
  onSelect: (category: DocumentCategory | undefined) => void;
}

/** Folder-style category filter with a count per category. */
export function CategoryTiles({ documents, selected, onSelect }: CategoryTilesProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {DOCUMENT_CATEGORIES.map((category) => {
        const meta = DOCUMENT_CATEGORY_META[category];
        const Icon = meta.icon;
        const count = documents.filter((document) => document.category === category).length;
        const active = selected === category;
        return (
          <button
            key={category}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(active ? undefined : category)}
            className={cn(
              'flex items-center gap-3 rounded-xl border bg-card p-3 text-left shadow-xs transition-all outline-none hover:border-primary/40 hover:shadow-sm focus-visible:ring-[3px] focus-visible:ring-ring/50',
              active && 'border-primary bg-primary/5 ring-1 ring-primary',
            )}
          >
            <span
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-lg',
                TONE_STYLES[meta.tone].soft,
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold">{meta.label}</span>
              <span className="block text-xs text-muted-foreground">
                {count} file{count === 1 ? '' : 's'}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
