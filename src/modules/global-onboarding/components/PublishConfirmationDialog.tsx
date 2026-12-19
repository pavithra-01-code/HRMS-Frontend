import { useEffect, useState } from 'react';
import { Rocket, X } from 'lucide-react';

import type { GobConfigurationDetail, GobValidationResult } from '../types/globalOnboarding.types';
import { FlowValidationPanel } from './FlowValidationPanel';

interface PublishConfirmationDialogProps {
  open: boolean;
  configuration: GobConfigurationDetail | undefined;
  validation: GobValidationResult | null;
  isValidating?: boolean;
  isPublishing?: boolean;
  onClose: () => void;
  onConfirmPublish: (changeSummary: string) => Promise<void> | void;
}

export function PublishConfirmationDialog({
  open,
  configuration,
  validation,
  isValidating,
  isPublishing,
  onClose,
  onConfirmPublish,
}: PublishConfirmationDialogProps) {
  const [changeSummary, setChangeSummary] = useState('');

  useEffect(() => {
    if (open) setChangeSummary('');
  }, [open]);

  if (!open || !configuration) return null;

  const nextVersion = (configuration.publishedVersionNumber ?? 0) + 1;
  const canPublish = Boolean(validation?.isValid) && !isValidating && !isPublishing;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Publish onboarding flow"
    >
      <div className="gob-theme w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              Publish {configuration.countryName} Onboarding Flow
            </h3>
            <p className="text-[11px] text-[var(--gob-text-secondary)]">
              Creates immutable snapshot v{nextVersion} for {configuration.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close publish dialog"
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {isValidating ? (
            <div className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] p-4 text-xs text-[var(--gob-text-secondary)]">
              Running backend flow validation checks...
            </div>
          ) : (
            <FlowValidationPanel validation={validation} />
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--gob-text-secondary)]">
              Release / Change Summary (optional)
            </label>
            <textarea
              rows={2}
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              placeholder={`e.g. Enabled conditional PCC & updated ${configuration.countryName} stage order`}
              className="gob-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <p className="text-[11px] text-[var(--gob-text-muted)]">
            Publishing persists a versioned snapshot and audit entry in Global Onboarding without
            affecting the existing HRMS Onboarding module.
          </p>

          <div className="flex justify-end gap-2 border-t border-[var(--gob-border)] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="gob-btn-ghost h-8 rounded-lg px-3.5 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canPublish}
              onClick={() => void onConfirmPublish(changeSummary)}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs"
            >
              <Rocket className="size-3.5" />
              {isPublishing ? 'Publishing...' : `Confirm Publish v${nextVersion}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
