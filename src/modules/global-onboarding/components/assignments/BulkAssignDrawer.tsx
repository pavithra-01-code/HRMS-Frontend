import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Mail, Trash2, Users, X, XCircle } from 'lucide-react';
import { toast } from 'sonner';

import { useGobConfigurations } from '../../hooks/useGlobalOnboarding';
import { useGobBulkAssign, useGobBulkValidate } from '../../hooks/useCandidateAssignments';
import type {
  BulkAssignResponse,
  BulkValidateResponse,
  GobAssignmentCandidateRow,
} from '../../types/assignment.types';
import { CountryFlagIcon } from '../PackStatusBadge';

interface BulkAssignDrawerProps {
  open: boolean;
  candidates: GobAssignmentCandidateRow[];
  onRemoveCandidate: (candidateId: number) => void;
  onClose: () => void;
}

export function BulkAssignDrawer({
  open,
  candidates,
  onRemoveCandidate,
  onClose,
}: BulkAssignDrawerProps) {
  const [selectedPackId, setSelectedPackId] = useState('');
  const [sendInvitation, setSendInvitation] = useState(true);
  const [validation, setValidation] = useState<BulkValidateResponse | null>(null);
  const [outcome, setOutcome] = useState<BulkAssignResponse | null>(null);

  const packsQuery = useGobConfigurations({ status: 'Published' });
  const validateMut = useGobBulkValidate();
  const bulkAssignMut = useGobBulkAssign();

  const publishedPacks = (packsQuery.data ?? []).filter((p) => p.status === 'Published');

  useEffect(() => {
    if (open) {
      setValidation(null);
      setOutcome(null);
      setSendInvitation(false);
    }
  }, [open]);

  if (!open) return null;

  async function handleValidate() {
    if (!selectedPackId || candidates.length === 0) return;
    try {
      const res = await validateMut.mutateAsync({
        candidateIds: candidates.map((c) => c.candidateId),
        configurationId: selectedPackId,
      });
      setValidation(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Bulk validation failed.');
    }
  }

  async function handleBulkAssign() {
    if (!selectedPackId || candidates.length === 0) return;
    const eligibleIds = validation
      ? validation.results.filter((r) => r.isEligible).map((r) => r.candidateId)
      : candidates.map((c) => c.candidateId);

    if (eligibleIds.length === 0) {
      toast.error('No eligible candidates to assign.');
      return;
    }

    try {
      const res = await bulkAssignMut.mutateAsync({
        candidateIds: eligibleIds,
        configurationId: selectedPackId,
        sendInvitation,
      });
      setOutcome(res);
      toast.success(
        `Bulk assigned ${res.succeededCount} candidate(s)${res.failedCount > 0 ? ` (${res.failedCount} skipped)` : ''}`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Bulk assignment failed.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="gob-theme gob-scrollbar flex h-full w-full max-w-[480px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[var(--gob-border)] px-5 py-3.5">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--gob-text-primary)]">
              <Users className="size-4 text-[var(--gob-gold)]" />
              Bulk Assign Onboarding Pack
            </h2>
            <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
              {candidates.length} candidate(s) selected for eligibility check &amp; assignment
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <div className="gob-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {outcome ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-center">
                  <p className="text-[11px] text-emerald-300">Assigned</p>
                  <p className="text-lg font-semibold text-emerald-200">{outcome.succeededCount}</p>
                </div>
                <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-center">
                  <p className="text-[11px] text-red-300">Skipped / Failed</p>
                  <p className="text-lg font-semibold text-red-200">{outcome.failedCount}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                {outcome.results.map((item) => (
                  <div
                    key={item.candidateId}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-[var(--gob-text-primary)]">
                      {item.candidateName}
                    </span>
                    {item.succeeded ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <CheckCircle2 className="size-3.5" />
                        Assigned
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-300">
                        <XCircle className="size-3.5" />
                        {item.error ?? 'Failed'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Select Published Onboarding Pack *
                </label>
                <select
                  value={selectedPackId}
                  onChange={(e) => {
                    setSelectedPackId(e.target.value);
                    setValidation(null);
                  }}
                  className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                >
                  <option value="">Choose a published pack...</option>
                  {publishedPacks.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.countryName} · v{p.publishedVersionNumber ?? p.currentVersionNumber}
                      .0)
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2 text-xs">
                <span className="flex items-center gap-2 text-[var(--gob-text-primary)]">
                  <Mail className="size-3.5 text-[var(--gob-gold)]" />
                  Send invitation email to eligible candidates
                </span>
                <input
                  type="checkbox"
                  checked={sendInvitation}
                  onChange={(e) => setSendInvitation(e.target.checked)}
                  className="accent-[var(--gob-gold)]"
                />
              </label>

              {/* Selected Candidates List */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--gob-text-secondary)]">
                    Selected Candidates ({candidates.length})
                  </span>
                  {selectedPackId && (
                    <button
                      type="button"
                      disabled={validateMut.isPending}
                      onClick={() => void handleValidate()}
                      className="gob-btn-outline-gold h-7 rounded-md px-2.5 text-[11px]"
                    >
                      {validateMut.isPending ? 'Validating...' : 'Validate Eligibility'}
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  {candidates.map((cand) => {
                    const vr = validation?.results.find((r) => r.candidateId === cand.candidateId);
                    return (
                      <div
                        key={cand.candidateId}
                        className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--gob-text-primary)]">
                              {cand.fullName}
                            </p>
                            <p className="flex items-center gap-1.5 text-[10px] text-[var(--gob-text-muted)]">
                              <CountryFlagIcon countryCode={cand.countryCode} />
                              <span>{cand.countryName}</span>
                              <span>·</span>
                              <span>{cand.position}</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            title="Remove from bulk selection"
                            onClick={() => onRemoveCandidate(cand.candidateId)}
                            className="flex size-6 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-red-500/10 hover:text-red-400"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>

                        {vr && (
                          <div className="mt-1.5 space-y-0.5 border-t border-[var(--gob-border)] pt-1.5 text-[10px]">
                            {vr.isEligible ? (
                              <span className="inline-flex items-center gap-1 text-emerald-300">
                                <CheckCircle2 className="size-3" />
                                Eligible
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-red-300">
                                <XCircle className="size-3" />
                                {vr.reasons.join(' ')}
                              </span>
                            )}
                            {vr.warnings.map((w, i) => (
                              <p key={i} className="flex items-center gap-1 text-amber-300">
                                <AlertTriangle className="size-3 shrink-0" />
                                {w}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--gob-border)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="gob-btn-ghost h-8 rounded-lg px-3.5 text-xs"
          >
            {outcome ? 'Done' : 'Cancel'}
          </button>
          {!outcome && (
            <button
              type="button"
              disabled={
                !selectedPackId ||
                candidates.length === 0 ||
                bulkAssignMut.isPending ||
                (validation !== null && validation.eligibleCount === 0)
              }
              onClick={() => void handleBulkAssign()}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs disabled:opacity-40"
            >
              <CheckCircle2 className="size-3.5" />
              {bulkAssignMut.isPending
                ? 'Assigning...'
                : `Assign ${validation ? validation.eligibleCount : candidates.length} Candidate(s)`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
