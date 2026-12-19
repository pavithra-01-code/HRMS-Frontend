import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

import type { GobValidationResult } from '../types/globalOnboarding.types';

interface FlowValidationPanelProps {
  validation: GobValidationResult | null;
  onDismiss?: () => void;
}

export function FlowValidationPanel({ validation, onDismiss }: FlowValidationPanelProps) {
  if (!validation) return null;

  return (
    <div className="gob-panel rounded-xl p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {validation.isValid ? (
            <CheckCircle2 className="size-4 text-emerald-400" />
          ) : (
            <XCircle className="size-4 text-red-400" />
          )}
          <span className="text-xs font-semibold text-[var(--gob-text-primary)]">
            {validation.isValid
              ? 'Validation Passed — Ready to Publish'
              : `Validation Failed (${validation.errors.length} error${validation.errors.length === 1 ? '' : 's'})`}
          </span>
          <span className="text-[11px] text-[var(--gob-text-muted)]">
            · {validation.activeStageCount} active / {validation.disabledStageCount} disabled
          </span>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-[11px] text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]"
          >
            Dismiss
          </button>
        )}
      </div>

      {validation.errors.length > 0 && (
        <ul className="mt-2.5 space-y-1.5">
          {validation.errors.map((err, idx) => (
            <li
              key={`${err.code}-${idx}`}
              className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-300"
            >
              <XCircle className="mt-0.5 size-3.5 shrink-0" />
              <span>{err.message}</span>
            </li>
          ))}
        </ul>
      )}

      {validation.warnings.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {validation.warnings.map((warn, idx) => (
            <li
              key={`${warn.code}-${idx}`}
              className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300"
            >
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>{warn.message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
