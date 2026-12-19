import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  History,
  Mail,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  useGobAssignmentDetail,
  useGobCancelAssignment,
  useGobExtendInvitationExpiry,
  useGobHoldAssignment,
  useGobResumeAssignment,
  useGobSendInvitation,
} from '../../hooks/useCandidateAssignments';
import { CountryFlagIcon } from '../PackStatusBadge';
import { HrAssignmentReviewDrawer } from '../runtime/HrAssignmentReviewDrawer';
import { StageIcon } from '../StageIcon';

interface AssignmentDetailDrawerProps {
  assignmentId: string | null;
  open: boolean;
  onClose: () => void;
  onRequestReassign: () => void;
  /** When true, opens HR Review drawer immediately after assignment detail loads. */
  openReviewOnMount?: boolean;
}

export function AssignmentDetailDrawer({
  assignmentId,
  open,
  onClose,
  onRequestReassign,
  openReviewOnMount = false,
}: AssignmentDetailDrawerProps) {
  const [actionMode, setActionMode] = useState<'none' | 'cancel' | 'hold'>('none');
  const [reason, setReason] = useState('');
  const [latestPortalPath, setLatestPortalPath] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);

  const detailQuery = useGobAssignmentDetail(assignmentId, open);
  const inviteMut = useGobSendInvitation();
  const extendMut = useGobExtendInvitationExpiry();
  const holdMut = useGobHoldAssignment();
  const resumeMut = useGobResumeAssignment();
  const cancelMut = useGobCancelAssignment();

  useEffect(() => {
    if (open && openReviewOnMount && assignmentId) {
      setReviewOpen(true);
    }
    if (!open) {
      setReviewOpen(false);
      setActionMode('none');
      setReason('');
    }
  }, [open, openReviewOnMount, assignmentId]);

  if (!open || !assignmentId || typeof document === 'undefined') return null;

  const detail = detailQuery.data;

  async function handleInvite(isResend: boolean) {
    if (!assignmentId) return;
    try {
      const res = await inviteMut.mutateAsync({ assignmentId, isResend });
      if (res.portalPath) setLatestPortalPath(res.portalPath);
      if (res.emailDeliveredToProvider) toast.success(res.message);
      else toast.warning(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send invitation.');
    }
  }

  async function handleExtendExpiry() {
    if (!assignmentId) return;
    try {
      const res = await extendMut.mutateAsync({ assignmentId, extraDays: 7 });
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to extend invitation expiry.');
    }
  }

  async function handleResume() {
    if (!assignmentId) return;
    try {
      await resumeMut.mutateAsync(assignmentId);
      toast.success('Assignment resumed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to resume assignment.');
    }
  }

  async function handleConfirmAction() {
    if (!assignmentId || !reason.trim()) {
      toast.error('Please enter a reason.');
      return;
    }
    try {
      if (actionMode === 'cancel') {
        await cancelMut.mutateAsync({ assignmentId, reason: reason.trim() });
        toast.success('Assignment cancelled and audit trail preserved.');
      } else if (actionMode === 'hold') {
        await holdMut.mutateAsync({ assignmentId, reason: reason.trim() });
        toast.success('Assignment placed On Hold.');
      }
      setActionMode('none');
      setReason('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    }
  }

  const isTerminal =
    detail?.assignmentStatus === 'Cancelled' || detail?.assignmentStatus === 'Completed';
  const isOnHold = detail?.assignmentStatus === 'OnHold';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="gob-theme gob-scrollbar flex h-full w-full max-w-[490px] flex-col border-l border-[var(--gob-gold-soft-border)] bg-[var(--gob-bg-secondary)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[var(--gob-border)] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              Candidate Onboarding Journey
            </h2>
            <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
              {detail
                ? `${detail.candidateName} · ${detail.packName} v${detail.packVersionNumber}.0`
                : 'Loading...'}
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
          {detailQuery.isLoading || !detail ? (
            <div className="space-y-2.5">
              <div className="h-24 animate-pulse rounded-xl bg-[var(--gob-bg-card)]" />
              <div className="h-44 animate-pulse rounded-xl bg-[var(--gob-bg-card)]" />
            </div>
          ) : (
            <>
              {/* Summary Card */}
              <div className="gob-card space-y-2 rounded-xl p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--gob-gold-light)]">
                    {detail.packName} (v{detail.packVersionNumber}.0)
                  </span>
                  <span className="rounded-full border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--gob-gold-light)]">
                    {detail.assignmentStatus}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--gob-text-secondary)]">
                  <span className="inline-flex items-center gap-1">
                    <CountryFlagIcon countryCode={detail.countryCode} />
                    {detail.countryName}
                  </span>
                  <span>·</span>
                  <span>{detail.position}</span>
                  {detail.effectiveFromDate && (
                    <>
                      <span>·</span>
                      <span>Effective {detail.effectiveFromDate}</span>
                    </>
                  )}
                </div>

                {detail.holdReason && isOnHold && (
                  <p className="rounded bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                    On Hold: {detail.holdReason}
                  </p>
                )}

                {/* Progress Bar */}
                <div className="pt-1">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[var(--gob-text-secondary)]">
                      Stage Completion ({detail.completedStages} / {detail.applicableStages})
                    </span>
                    <span className="font-semibold text-[var(--gob-gold-light)]">
                      {detail.progressPercent}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--gob-bg-primary)]">
                    <div
                      className="h-full rounded-full bg-[var(--gob-gold)] transition-all"
                      style={{ width: `${detail.progressPercent}%` }}
                    />
                  </div>
                </div>

                {/* Invitation Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--gob-border)] pt-2 text-[11px]">
                  <div>
                    <span className="text-[var(--gob-text-secondary)]">
                      Invitation:{' '}
                      <strong className="text-[var(--gob-text-primary)]">
                        {detail.invitationStatus}
                      </strong>
                      {detail.invitationAttempts > 0 && ` (${detail.invitationAttempts}x)`}
                    </span>
                    {detail.invitationExpiresAtUtc && (
                      <p className="text-[10px] text-[var(--gob-text-muted)]">
                        Expires {new Date(detail.invitationExpiresAtUtc).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReviewOpen(true)}
                      className="gob-btn-gold inline-flex h-6 items-center gap-1 rounded px-2.5 text-[10px] font-semibold"
                    >
                      <ClipboardCheck className="size-3" />
                      HR Review & Checklist
                    </button>
                    {!isTerminal && (
                      <>
                        <button
                          type="button"
                          disabled={extendMut.isPending}
                          onClick={() => void handleExtendExpiry()}
                          title="Extend invitation expiry by 7 days"
                          className="gob-btn-ghost inline-flex h-6 items-center gap-1 rounded px-2 text-[10px]"
                        >
                          <CalendarClock className="size-3 text-[var(--gob-gold)]" />
                          +7d
                        </button>
                        <button
                          type="button"
                          disabled={inviteMut.isPending}
                          onClick={() => void handleInvite(detail.invitationAttempts > 0)}
                          className="gob-btn-outline-gold inline-flex h-6 items-center gap-1 rounded px-2 text-[10px]"
                        >
                          <Mail className="size-3" />
                          {inviteMut.isPending
                            ? 'Sending...'
                            : detail.invitationAttempts > 0
                              ? 'Resend'
                              : 'Send Invite'}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {latestPortalPath && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)] px-2.5 py-2 text-[11px]">
                    <span className="truncate font-mono text-[var(--gob-gold-light)]">
                      {`${window.location.origin}${latestPortalPath}`}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(
                            `${window.location.origin}${latestPortalPath}`,
                          );
                          toast.success('Candidate portal link copied!');
                        }}
                        className="gob-btn-ghost inline-flex h-6 items-center gap-1 rounded px-2 text-[10px]"
                      >
                        <Copy className="size-3" /> Copy
                      </button>
                      <a
                        href={latestPortalPath}
                        target="_blank"
                        rel="noreferrer"
                        className="gob-btn-gold inline-flex h-6 items-center gap-1 rounded px-2 text-[10px] font-semibold"
                      >
                        <ExternalLink className="size-3" /> Open
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Stage Timeline — dedupe by stage code; keep Induction Kit stage visible */}
              <div>
                {(() => {
                  const seenCodes = new Set<string>();
                  const timelineStages = detail.stages.filter((st) => {
                    const code = st.stageCode.toUpperCase();
                    if (seenCodes.has(code)) return false;
                    seenCodes.add(code);
                    return st.isApplicable !== false;
                  });
                  return (
                    <>
                      <h3 className="mb-2 text-xs font-semibold text-[var(--gob-text-primary)]">
                        Snapshot Stage Timeline ({timelineStages.length})
                      </h3>
                      <div className="space-y-1.5">
                        {timelineStages.map((st, idx) => (
                          <div
                            key={st.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="font-mono text-[10px] text-[var(--gob-gold)]">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <StageIcon
                                iconKey={st.iconKey}
                                className="size-3.5 text-[var(--gob-gold)]"
                              />
                              <span className="truncate font-medium text-[var(--gob-text-primary)]">
                                {st.stageName}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5 text-[10px]">
                              <span className="text-[var(--gob-text-muted)]">{st.stageOwner}</span>
                              <span
                                className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0 ${
                                  st.stageStatus === 'Completed'
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-[var(--gob-bg-primary)] text-[var(--gob-text-secondary)]'
                                }`}
                              >
                                {st.stageStatus === 'Completed' ? (
                                  <CheckCircle2 className="size-2.5" />
                                ) : (
                                  <Clock className="size-2.5" />
                                )}
                                {st.stageStatus}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Hold / Cancel Confirmation Inline Box */}
              {actionMode !== 'none' && (
                <div
                  className={`space-y-2 rounded-xl border p-3.5 ${
                    actionMode === 'cancel'
                      ? 'border-red-500/40 bg-red-500/10'
                      : 'border-amber-500/40 bg-amber-500/10'
                  }`}
                >
                  <p className="text-xs font-semibold text-[var(--gob-text-primary)]">
                    {actionMode === 'cancel'
                      ? 'Cancel Onboarding Assignment'
                      : 'Place Assignment On Hold'}
                  </p>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Provide reason (recorded in audit log)..."
                    className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActionMode('none');
                        setReason('');
                      }}
                      className="gob-btn-ghost h-7 rounded px-2.5 text-[11px]"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={cancelMut.isPending || holdMut.isPending}
                      onClick={() => void handleConfirmAction()}
                      className={`h-7 rounded px-3 text-[11px] font-semibold text-white ${
                        actionMode === 'cancel'
                          ? 'bg-red-600 hover:bg-red-500'
                          : 'bg-amber-600 hover:bg-amber-500'
                      }`}
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              )}

              {/* Audit Trail */}
              {detail.auditTrail.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--gob-text-primary)]">
                    <History className="size-3.5 text-[var(--gob-gold)]" />
                    Assignment Audit Trail
                  </h3>
                  <div className="space-y-1.5">
                    {detail.auditTrail.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2 text-[11px]"
                      >
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-[var(--gob-gold-light)]">
                            {entry.action}
                          </span>
                          <span className="text-[10px] text-[var(--gob-text-muted)]">
                            {new Date(entry.createdDate).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[var(--gob-text-secondary)]">{entry.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        {detail && !isTerminal && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--gob-border)] px-5 py-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActionMode('cancel')}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 text-[11px] font-medium text-red-300 hover:bg-red-500/20"
              >
                <Ban className="size-3.5" />
                Cancel
              </button>
              {isOnHold ? (
                <button
                  type="button"
                  disabled={resumeMut.isPending}
                  onClick={() => void handleResume()}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
                >
                  <PlayCircle className="size-3.5" />
                  Resume
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActionMode('hold')}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
                >
                  <PauseCircle className="size-3.5" />
                  Hold
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onRequestReassign}
              className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
            >
              <RefreshCw className="size-3.5" />
              Reassign Pack
            </button>
          </div>
        )}
      </div>
      <HrAssignmentReviewDrawer
        assignmentId={assignmentId}
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
      />
    </div>,
    document.body,
  );
}
