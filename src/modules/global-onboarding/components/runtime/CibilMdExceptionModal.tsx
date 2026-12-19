import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/utils/cn';

import { useGobSubmitCibilMdException } from '../../hooks/useGlobalOnboardingRuntime';

export type MdExceptionKind = 'CIBIL' | 'COMPLIANCE' | 'BGV' | 'GENERIC';

export function resolveMdExceptionKind(source?: string | null): MdExceptionKind {
  const key = (source ?? '').toUpperCase();
  if (key.includes('CIBIL') || key.includes('CREDIT')) return 'CIBIL';
  if (key.includes('COMPLIANCE')) return 'COMPLIANCE';
  if (key.includes('BGV') || key.includes('BACKGROUND')) return 'BGV';
  return 'GENERIC';
}

function exceptionCopy(kind: MdExceptionKind) {
  switch (kind) {
    case 'COMPLIANCE':
      return {
        title: 'Compliance – MD Exception Approval',
        subtitle:
          'Submit an exception request for a candidate who does not meet the configured Compliance eligibility criteria.',
        scoreLabel: 'Compliance Result / Score',
        reasonPlaceholder: 'Enter the business reason for requesting a Compliance exception...',
      };
    case 'BGV':
      return {
        title: 'BGV – MD Exception Approval',
        subtitle:
          'Submit an exception request for a candidate who does not meet the configured Background Verification criteria.',
        scoreLabel: 'BGV Result / Score',
        reasonPlaceholder: 'Enter the business reason for requesting a BGV exception...',
      };
    case 'CIBIL':
      return {
        title: 'CIBIL – MD Exception Approval',
        subtitle:
          'Submit an exception request for a candidate who does not meet the configured CIBIL eligibility criteria.',
        scoreLabel: 'CIBIL Score',
        reasonPlaceholder: 'Enter the business reason for requesting a CIBIL exception...',
      };
    default:
      return {
        title: 'MD Exception Approval',
        subtitle:
          'Submit an exception request for a candidate who does not meet the configured verification criteria.',
        scoreLabel: 'Score / Result',
        reasonPlaceholder: 'Enter the business reason for requesting an MD exception...',
      };
  }
}

interface CibilMdExceptionModalProps {
  open: boolean;
  onClose: () => void;
  assignmentId: string;
  stageId: string;
  checkId: string;
  /** Stage code / check key used to title Compliance / BGV / CIBIL correctly. */
  exceptionSource?: string | null;
  candidateName: string;
  candidateCode: string;
  jobTitle?: string | null;
  department?: string | null;
  score?: string | null;
  threshold?: number | null;
  eligibilityStatus?: string | null;
  appliedRuleVersion?: number | null;
  onSubmitted?: () => void;
}

export function CibilMdExceptionModal({
  open,
  onClose,
  assignmentId,
  stageId,
  checkId,
  exceptionSource,
  candidateName,
  candidateCode,
  jobTitle,
  department,
  score,
  threshold,
  eligibilityStatus,
  appliedRuleVersion,
  onSubmitted,
}: CibilMdExceptionModalProps) {
  const submitMut = useGobSubmitCibilMdException();
  const [reason, setReason] = useState('');
  const [approvalReference, setApprovalReference] = useState('');
  const [remarks, setRemarks] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const kind = useMemo(() => resolveMdExceptionKind(exceptionSource), [exceptionSource]);
  const copy = useMemo(() => exceptionCopy(kind), [kind]);

  useEffect(() => {
    if (!open) return;
    setReason('');
    setApprovalReference('');
    setRemarks('');
    setFile(null);
    setError(null);
  }, [open, checkId]);

  if (!open || typeof document === 'undefined') return null;

  async function submit(saveAsDraft: boolean) {
    setError(null);
    if (!reason.trim()) {
      setError('Exception Reason is required.');
      return;
    }
    if (!saveAsDraft && !file) {
      setError('MD Approval Email / Document is required.');
      return;
    }
    try {
      await submitMut.mutateAsync({
        assignmentId,
        stageId,
        checkId,
        exceptionReason: reason.trim(),
        approvalReference: approvalReference.trim() || undefined,
        recruiterRemarks: remarks.trim() || undefined,
        saveAsDraft,
        approvalFile: file,
      });
      toast.success(saveAsDraft ? 'Exception draft saved.' : 'MD exception submitted for verification.');
      onSubmitted?.();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not submit MD exception.';
      setError(message);
      toast.error(message);
    }
  }

  // Portal above the HR review drawer (z-1050) so the right sheet is visible and clickable.
  return createPortal(
    <div
      className="gob-theme fixed inset-0 z-[1200] flex justify-end bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">{copy.title}</h3>
            <p className="mt-0.5 text-[11px] text-[var(--gob-text-muted)]">{copy.subtitle}</p>
            <span className="mt-2 inline-flex rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-200">
              {eligibilityStatus || 'REVIEW REQUIRED'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 text-[var(--gob-text-muted)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="gob-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4 text-xs">
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-3">
            <Field label="Candidate" value={candidateName} />
            <Field label="Candidate ID" value={candidateCode} />
            <Field label="Job Title" value={jobTitle || '—'} />
            <Field label="Department" value={department || '—'} />
            <Field label={copy.scoreLabel} value={score || '—'} />
            <Field label="Configured Threshold" value={threshold != null ? String(threshold) : '—'} />
            <Field label="Eligibility Result" value={eligibilityStatus || 'Review Required'} />
            <Field
              label="Applied Rule Version"
              value={appliedRuleVersion != null ? `v${appliedRuleVersion}` : '—'}
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] text-[var(--gob-text-muted)]">Exception Reason *</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder={copy.reasonPlaceholder}
              className="gob-input w-full rounded-lg px-2.5 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] text-[var(--gob-text-muted)]">
              MD Approval Email / Document *
            </label>
            <p className="mb-1.5 text-[10px] text-[var(--gob-text-muted)]">
              Upload the approved MD exception email or supporting approval document.
            </p>
            <input
              type="file"
              accept=".pdf,.eml,.msg,.jpg,.jpeg,.png"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-[11px] text-[var(--gob-text-secondary)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--gob-gold-soft)] file:px-3 file:py-1.5 file:text-[11px] file:font-medium file:text-[var(--gob-gold-light)]"
            />
            {file ? (
              <p className="mt-1 text-[10px] text-emerald-300">
                Selected: {file.name} ({Math.round(file.size / 1024)} KB)
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-[10px] text-[var(--gob-text-muted)]">Approval Reference</label>
            <input
              value={approvalReference}
              onChange={(e) => setApprovalReference(e.target.value)}
              placeholder="Enter MD approval reference, if available"
              className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] text-[var(--gob-text-muted)]">Recruiter Remarks</label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={2}
              placeholder="Enter additional recruiter review remarks..."
              className="gob-input w-full rounded-lg px-2.5 py-2 text-xs"
            />
          </div>

          {error ? <p className="text-[11px] text-red-300">{error}</p> : null}
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-[var(--gob-border)] px-5 py-3">
          <button type="button" onClick={onClose} className="gob-btn-ghost h-8 rounded-lg px-3 text-xs">
            Cancel
          </button>
          <button
            type="button"
            disabled={submitMut.isPending}
            onClick={() => void submit(true)}
            className="gob-btn-outline-gold h-8 rounded-lg px-3 text-xs disabled:opacity-50"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={submitMut.isPending}
            onClick={() => void submit(false)}
            className={cn('gob-btn-gold h-8 rounded-lg px-3 text-xs disabled:opacity-50')}
          >
            {submitMut.isPending ? 'Submitting…' : 'Submit Exception'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-[var(--gob-text-muted)]">{label}</p>
      <p className="font-medium text-[var(--gob-text-primary)]">{value}</p>
    </div>
  );
}
