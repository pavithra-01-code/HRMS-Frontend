import { Check, Cloud, Loader2 } from 'lucide-react';

interface SaveProgressIndicatorProps {
  saving: boolean;
  dirty: boolean;
  lastSavedAtUtc?: string | null;
}

export function SaveProgressIndicator({
  saving,
  dirty,
  lastSavedAtUtc,
}: SaveProgressIndicatorProps) {
  if (saving) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--gob-gold-light)]">
        <Loader2 className="size-3 animate-spin" /> Saving draft...
      </span>
    );
  }

  if (dirty) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-300">
        <Cloud className="size-3" /> Unsaved changes
      </span>
    );
  }

  if (lastSavedAtUtc) {
    const dt = new Date(lastSavedAtUtc);
    const label = Number.isNaN(dt.getTime())
      ? lastSavedAtUtc
      : dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-400">
        <Check className="size-3" /> Saved at {label}
      </span>
    );
  }

  return null;
}
