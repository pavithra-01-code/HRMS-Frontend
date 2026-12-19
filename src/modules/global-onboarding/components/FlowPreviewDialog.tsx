import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Eye, EyeOff, Globe, X } from 'lucide-react';

import { useGobFlowPreview } from '../hooks/useGlobalOnboarding';
import { StageIcon } from './StageIcon';

interface FlowPreviewDialogProps {
  configurationId: string | null;
  open: boolean;
  onClose: () => void;
}

export function FlowPreviewDialog({ configurationId, open, onClose }: FlowPreviewDialogProps) {
  const [showDisabled, setShowDisabled] = useState(false);
  const { data, isLoading, isError } = useGobFlowPreview(configurationId, open);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Onboarding Flow Preview"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[440px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        {/* Compact Drawer Header */}
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--gob-gold-light)]">
                <Globe className="size-3" />
                {data?.countryName ?? 'Country'}
              </span>
              <h3 className="truncate text-sm font-semibold text-[var(--gob-text-primary)]">
                Flow Preview
              </h3>
            </div>
            <p className="mt-1 truncate text-[11px] text-[var(--gob-text-secondary)]">
              {data?.name ?? 'Onboarding Pack'} ·{' '}
              <span className="text-[var(--gob-gold-light)]">
                {data?.activeStageCount ?? 0} active
              </span>
              {(data?.disabledStageCount ?? 0) > 0 && (
                <span> · {data?.disabledStageCount} disabled</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-gold-soft-border)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        {/* Compact Status & Filter Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--gob-border)] bg-[var(--gob-bg-primary)] px-4 py-2 text-[11px]">
          <span className="text-[var(--gob-text-secondary)]">
            Status: <strong className="text-[var(--gob-text-primary)]">{data?.status ?? 'Draft'}</strong>
            {data?.publishedVersionNumber ? ` · v${data.publishedVersionNumber}` : ''}
          </span>
          <button
            type="button"
            onClick={() => setShowDisabled((v) => !v)}
            className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px]"
          >
            {showDisabled ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
            {showDisabled ? 'Hide Disabled' : `Disabled (${data?.disabledStageCount ?? 0})`}
          </button>
        </div>

        {/* Compact Preview Timeline */}
        <div className="gob-scrollbar flex-1 space-y-2 overflow-y-auto p-4">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)]"
              />
            ))
          ) : isError || !data ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-300">
              Could not load live flow preview. Please try again.
            </div>
          ) : data.activeStages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--gob-border)] p-6 text-center text-xs text-[var(--gob-text-muted)]">
              No active stages are enabled in this workflow.
            </div>
          ) : (
            <>
              {data.activeStages.map((stage, idx) => {
                const detail = data.stageDetails?.find((d) => d.stageId === stage.id);
                return (
                <div key={stage.id} className="relative">
                  {idx < data.activeStages.length - 1 && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute top-[38px] bottom-[-10px] left-[27px] z-0 w-px bg-[var(--gob-gold-soft-border)]"
                    />
                  )}
                  <div className="gob-card relative z-10 flex items-start gap-2.5 rounded-lg px-3 py-2.5">
                    <div className="gob-icon-badge flex size-7 shrink-0 items-center justify-center rounded-md">
                      <StageIcon iconKey={stage.iconKey} className="size-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] text-[var(--gob-gold)]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                          {stage.name}
                        </span>
                        {!stage.isMandatory && (
                          <span className="rounded border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-1.5 py-0 text-[9px] text-[var(--gob-text-muted)]">
                            Optional
                          </span>
                        )}
                        {stage.isConditional && (
                          <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0 text-[9px] text-amber-300">
                            Conditional
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--gob-text-secondary)]">
                        {stage.description}
                      </p>

                      {/* Configured Activities & Sequence Preview */}
                      {detail && detail.activities.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1">
                          {detail.activities.map((act, aIdx) => (
                            <span
                              key={`${stage.id}-${act.activityCode}-${aIdx}`}
                              className="inline-flex items-center gap-1"
                            >
                              <span
                                className={
                                  act.isCore
                                    ? 'rounded border border-[var(--gob-border-gold)]/60 bg-[var(--gob-gold-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--gob-gold-light)]'
                                    : 'rounded border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-1.5 py-0.5 text-[10px] text-[var(--gob-text-secondary)]'
                                }
                              >
                                {act.displayName}
                                {act.activityType === 'FORM' && detail.formSectionCount > 0
                                  ? ` (${detail.formSectionCount}s)`
                                  : ''}
                                {act.activityType === 'DOCUMENT' &&
                                detail.documentRequirementCount > 0
                                  ? ` (${detail.documentRequirementCount})`
                                  : ''}
                              </span>
                              {aIdx < detail.activities.length - 1 &&
                                (stage.stageCode.toUpperCase().includes('INDUCTION') ||
                                  (detail.activities[aIdx + 1].dependsOnActivityCodes?.length ??
                                    0) > 0) && (
                                  <ArrowRight className="size-2.5 text-[var(--gob-gold)]" />
                                )}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--gob-text-muted)]">
                        <span>Owner: {stage.stageOwner}</span>
                        <span>· {stage.candidateVisible ? 'Candidate Portal' : 'HR Internal'}</span>
                        {stage.isConditional && stage.conditionSummary && (
                          <span className="text-amber-300/90">· {stage.conditionSummary}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                );
              })}

              {showDisabled && data.disabledStages.length > 0 && (
                <div className="mt-3 space-y-1.5 border-t border-[var(--gob-border)] pt-3">
                  <p className="text-[10px] font-semibold tracking-wide text-[var(--gob-text-muted)] uppercase">
                    Disabled Stages (Skipped at Runtime)
                  </p>
                  {data.disabledStages.map((stage) => (
                    <div
                      key={stage.id}
                      className="flex items-center justify-between rounded-lg border border-dashed border-[var(--gob-border)] bg-[var(--gob-bg-primary)] px-2.5 py-1.5 opacity-60"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <StageIcon
                          iconKey={stage.iconKey}
                          className="size-3 shrink-0 text-[var(--gob-text-muted)]"
                        />
                        <span className="truncate text-xs text-[var(--gob-text-secondary)] line-through">
                          {stage.name}
                        </span>
                      </div>
                      <span className="shrink-0 text-[10px] text-[var(--gob-text-muted)]">
                        #{stage.sortOrder}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Compact Drawer Footer */}
        <div className="flex justify-end border-t border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="gob-btn-gold h-8 rounded-lg px-4 text-xs"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
