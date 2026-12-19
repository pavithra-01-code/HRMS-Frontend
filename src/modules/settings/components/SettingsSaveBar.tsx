import { Loader2, Save, Undo2 } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

interface SettingsSaveBarProps {
  /** The form the Save button submits. */
  formId: string;
  dirty: boolean;
  pending: boolean;
  canEdit: boolean;
  onDiscard: () => void;
  /** e.g. "Last saved 2 Oct 2026 by Priya Nair". */
  lastSaved?: string;
  className?: string;
}

/** Dirty-state badge with Save / Discard, kept in view at the bottom of a settings form. */
export function SettingsSaveBar({
  formId,
  dirty,
  pending,
  canEdit,
  onDiscard,
  lastSaved,
  className,
}: SettingsSaveBarProps) {
  return (
    <div
      className={cn(
        'sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/95 px-4 py-3 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-card/80',
        dirty && 'border-warning/50',
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        {dirty ? (
          <StatusBadge tone="warning" label="Unsaved changes" />
        ) : (
          <StatusBadge tone="success" label="All changes saved" />
        )}
        {lastSaved && <span className="text-xs text-muted-foreground">{lastSaved}</span>}
      </div>
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ghost" disabled={!dirty || pending} onClick={onDiscard}>
            <Undo2 aria-hidden />
            Discard
          </Button>
          <Button type="submit" form={formId} disabled={!dirty || pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            Save changes
          </Button>
        </div>
      )}
    </div>
  );
}
