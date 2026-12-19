import { useState } from 'react';
import { CheckCircle2, PartyPopper, Send, ShieldCheck } from 'lucide-react';

import type { GobPortalSession } from '../../types/runtime.types';

interface CandidateReviewRendererProps {
  session: GobPortalSession;
  submitting: boolean;
  onNavigateStage: (stageId: string) => void;
  onFinalSubmit: (payload: {
    declarationAcceptedName: string;
    declarationConfirmed: boolean;
  }) => Promise<void>;
}

export function CandidateReviewRenderer({
  session,
  submitting,
  onFinalSubmit,
}: CandidateReviewRendererProps) {
  const [confirmed, setConfirmed] = useState(false);
  const [typedName, setTypedName] = useState(session.candidateName);

  const alreadySubmitted =
    Boolean(session.hasFinalSubmitted) ||
    session.assignmentStatus === 'Completed' ||
    session.assignmentStatus === 'Converted';

  return (
    <div className="space-y-4">
      {alreadySubmitted ? (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center shadow-lg">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15">
            <PartyPopper className="size-6 text-emerald-300" />
          </div>
          <h3 className="mt-3 text-base font-bold text-emerald-200">
            All stages submitted successfully
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/85">
            Thank you, {session.candidateName}. Your full onboarding package for{' '}
            <span className="font-semibold">{session.packName}</span> has been submitted for HR
            review. You can close this page — HR will contact you if anything else is needed.
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
            <CheckCircle2 className="size-3.5" />
            {session.completedStages}/{session.totalStages} stages complete · Under HR review
          </p>
        </div>
      ) : (
        <>
          {session.finalSubmitBlockers.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
              <p className="font-semibold text-amber-300">
                Complete the following mandatory stages before final submission:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                {session.finalSubmitBlockers.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-panel)] p-5">
            <div className="flex items-center gap-2 text-[var(--gob-gold-light)]">
              <ShieldCheck className="size-4" />
              <h4 className="text-sm font-bold">Candidate Final Declaration</h4>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--gob-text-secondary)]">
              I hereby declare that all personal information, supporting documents, policy
              acknowledgements, and responses submitted during this onboarding journey are true,
              complete, and accurate to the best of my knowledge.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                  Full Name Confirmation
                </label>
                <input
                  type="text"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  className="gob-input h-9 w-full max-w-sm rounded-lg px-3 text-xs"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--gob-text-primary)]">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="accent-[var(--gob-gold)]"
                />
                <span>
                  I confirm and submit my completed onboarding package for final HR review.
                </span>
              </label>
            </div>

            <div className="mt-4">
              <button
                type="button"
                disabled={
                  !session.canFinalSubmit || !confirmed || !typedName.trim() || submitting
                }
                onClick={() =>
                  void onFinalSubmit({
                    declarationAcceptedName: typedName.trim(),
                    declarationConfirmed: confirmed,
                  })
                }
                className="gob-btn-gold inline-flex h-10 items-center gap-2 rounded-xl px-5 text-xs font-bold disabled:opacity-45"
              >
                <Send className="size-3.5" />
                {submitting ? 'Submitting...' : 'Submit Final Onboarding'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
