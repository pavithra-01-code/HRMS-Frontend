import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FileText,
  Mail,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  useGobAssignPack,
  useGobEligiblePacks,
  useGobPreviewAssignment,
  useGobReassignPack,
} from '../../hooks/useCandidateAssignments';
import { useGobCountries } from '../../hooks/useGlobalOnboarding';
import type {
  GobAssignmentCandidateRow,
  GobAssignmentPreview,
  GobEligiblePack,
} from '../../types/assignment.types';
import { CountryFlagIcon, normalizeCountryCode } from '../PackStatusBadge';
import { StageIcon } from '../StageIcon';

interface AssignPackDrawerProps {
  open: boolean;
  candidate: GobAssignmentCandidateRow | null;
  mode: 'assign' | 'reassign';
  onClose: () => void;
}

export function AssignPackDrawer({ open, candidate, mode, onClose }: AssignPackDrawerProps) {
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>('');
  const [selectedPackId, setSelectedPackId] = useState<string>('');
  const [effectiveFromDate, setEffectiveFromDate] = useState<string>('');
  const [preview, setPreview] = useState<GobAssignmentPreview | null>(null);
  const [showAllStages, setShowAllStages] = useState(false);
  const [sendInvitation, setSendInvitation] = useState(true);
  const [notesOrReason, setNotesOrReason] = useState('');

  const packsQuery = useGobEligiblePacks(candidate?.candidateId ?? null, open);
  const countriesQuery = useGobCountries();
  const previewMut = useGobPreviewAssignment();
  const assignMut = useGobAssignPack();
  const reassignMut = useGobReassignPack();

  useEffect(() => {
    if (!open || !candidate) return;
    setSelectedCountryCode(normalizeCountryCode(candidate.countryCode) || 'IN');
    setSelectedPackId('');
    setPreview(null);
    setShowAllStages(false);
    setSendInvitation(true);
    setNotesOrReason('');
    setEffectiveFromDate(candidate.joinDate ?? new Date().toISOString().slice(0, 10));
  }, [open, candidate, mode]);

  const countryOptions = useMemo(() => {
    const byCode = new Map<string, string>();
    for (const c of countriesQuery.data ?? []) {
      const code = normalizeCountryCode(c.countryCode);
      if (code) byCode.set(code, c.countryName || code);
    }
    for (const p of packsQuery.data ?? []) {
      const code = normalizeCountryCode(p.countryCode);
      if (code && !byCode.has(code)) byCode.set(code, p.countryName || code);
    }
    if (candidate?.countryCode) {
      const code = normalizeCountryCode(candidate.countryCode);
      if (code && !byCode.has(code)) byCode.set(code, candidate.countryName || code);
    }
    return Array.from(byCode.entries())
      .map(([countryCode, countryName]) => ({ countryCode, countryName }))
      .sort((a, b) => a.countryName.localeCompare(b.countryName));
  }, [countriesQuery.data, packsQuery.data, candidate]);

  const packsForCountry = useMemo(() => {
    const all = packsQuery.data ?? [];
    if (!selectedCountryCode) return all;
    const selected = normalizeCountryCode(selectedCountryCode);
    return all.filter((p) => normalizeCountryCode(p.countryCode) === selected);
  }, [packsQuery.data, selectedCountryCode]);

  // When country/packs load, auto-select the best matching pack for that country.
  useEffect(() => {
    if (!open) return;
    if (packsQuery.isLoading || packsQuery.isFetching) return;
    if (packsForCountry.length === 0) {
      setSelectedPackId('');
      return;
    }
    const stillValid = packsForCountry.some((p) => p.configurationId === selectedPackId);
    if (stillValid) return;
    const recommended =
      packsForCountry.find((p) => p.isRecommended) ??
      packsForCountry.find((p) => p.matchScore > 0) ??
      packsForCountry[0];
    setSelectedPackId(recommended.configurationId);
  }, [
    open,
    packsForCountry,
    selectedPackId,
    packsQuery.isLoading,
    packsQuery.isFetching,
  ]);

  // Automatically fetch live published stage preview when pack changes
  useEffect(() => {
    if (!open || !candidate || !selectedPackId) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    void previewMut
      .mutateAsync({ candidateId: candidate.candidateId, configurationId: selectedPackId })
      .then((res) => {
        if (!cancelled) setPreview(res);
      })
      .catch(() => {
        if (!cancelled) setPreview(null);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, candidate?.candidateId, selectedPackId]);

  if (!open || !candidate || typeof document === 'undefined') return null;

  const packs = packsForCountry;
  const selectedPack: GobEligiblePack | undefined = packs.find(
    (p) => p.configurationId === selectedPackId,
  );
  const selectedCountryName =
    countryOptions.find((c) => c.countryCode === selectedCountryCode)?.countryName ??
    candidate.countryName;
  const isSubmitting = assignMut.isPending || reassignMut.isPending;
  const visibleStages = preview
    ? showAllStages
      ? preview.stages
      : preview.stages.slice(0, 5)
    : [];

  async function handleConfirm() {
    if (!candidate || !selectedPackId) return;
    try {
      if (mode === 'reassign' && candidate.assignmentId) {
        if (!notesOrReason.trim()) {
          toast.error('Please provide a reason for reassigning the pack.');
          return;
        }
        await reassignMut.mutateAsync({
          assignmentId: candidate.assignmentId,
          newConfigurationId: selectedPackId,
          reason: notesOrReason.trim(),
          sendInvitation,
        });
        toast.success(`Reassigned onboarding pack for ${candidate.fullName}`);
      } else {
        await assignMut.mutateAsync({
          candidateId: candidate.candidateId,
          configurationId: selectedPackId,
          effectiveFromDate: effectiveFromDate || null,
          sendInvitation,
          notes: notesOrReason.trim() || undefined,
        });
        toast.success(`Assigned "${selectedPack?.name}" to ${candidate.fullName}`);
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to assign onboarding pack.');
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Assign Onboarding Pack"
        onClick={(e) => e.stopPropagation()}
        className="gob-theme flex h-full w-full max-w-[440px] flex-col border-l border-[var(--gob-gold-soft-border)] bg-[var(--gob-bg-panel)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--gob-border)] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[var(--gob-text-primary)]">
            {mode === 'reassign' ? 'Reassign Onboarding Pack' : 'Assign Onboarding Pack'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        {/* Scrollable Body matching Reference Right Drawer */}
        <div className="gob-scrollbar flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
          {/* Candidate Summary Strip */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--gob-gold)] text-xs font-bold text-[#0B0B0D]">
                {candidate.initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                  {candidate.fullName}
                </p>
                <p className="truncate font-mono text-[10px] text-[var(--gob-text-muted)]">
                  {candidate.requisitionCode ?? candidate.candidateCode}
                  {candidate.offerNumber ? ` | ${candidate.offerNumber}` : ''}
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
              {candidate.offerStatus}
            </span>
          </div>

          {mode === 'reassign' && candidate.assignedPackName && (
            <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
              Current Pack: <strong>{candidate.assignedPackName}</strong> (v
              {candidate.assignedPackVersion ?? 1}.0). Previous history will be preserved.
            </div>
          )}

          {/* Country (filters onboarding packs) */}
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
              Country <span className="text-red-400">*</span>
            </label>
            <div className="gob-input flex h-9 w-full items-center gap-2 rounded-lg px-2.5 focus-within:border-[var(--gob-gold)] focus-within:shadow-[0_0_0_1px_rgba(212,175,55,0.35)]">
              <CountryFlagIcon countryCode={selectedCountryCode || candidate.countryCode} />
              <select
                value={selectedCountryCode}
                onChange={(e) => {
                  setSelectedCountryCode(normalizeCountryCode(e.target.value));
                  setSelectedPackId('');
                  setPreview(null);
                }}
                className="h-full min-w-0 flex-1 cursor-pointer border-0 bg-transparent py-0 pr-1 text-xs text-[var(--gob-text-primary)] outline-none"
              >
                {countryOptions.length === 0 ? (
                  <option value={normalizeCountryCode(candidate.countryCode) || 'IN'}>
                    {candidate.countryName || candidate.countryCode}
                  </option>
                ) : (
                  countryOptions.map((c) => (
                    <option key={c.countryCode} value={c.countryCode}>
                      {c.countryName}
                    </option>
                  ))
                )}
              </select>
            </div>
            <p className="text-[10px] text-[var(--gob-text-muted)]">
              Packs below are limited to <strong>{selectedCountryName}</strong>.
            </p>
          </div>

          {/* Onboarding Pack Selector */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Onboarding Pack <span className="text-red-400">*</span>
              </label>
              {selectedPack?.isRecommended && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--gob-gold-light)]">
                  <Sparkles className="size-2.5" />
                  Recommended
                </span>
              )}
            </div>

            {packsQuery.isLoading || packsQuery.isFetching ? (
              <div className="h-9 animate-pulse rounded-lg bg-[var(--gob-bg-card)]" />
            ) : packsQuery.isError ? (
              <div className="rounded-lg border border-dashed border-red-500/40 p-3 text-center text-[11px] text-red-300">
                Failed to load packs. Close and reopen Assign Pack, or refresh the page.
              </div>
            ) : packs.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--gob-border-strong)] p-3 text-center text-[11px] text-[var(--gob-text-secondary)]">
                No <strong>Published</strong> {selectedCountryName} packs available. Publish a pack
                for this country in Candidate Flow Config first.
              </div>
            ) : (
              <select
                value={selectedPackId}
                onChange={(e) => setSelectedPackId(e.target.value)}
                className="gob-input h-9 w-full rounded-lg px-3 text-xs"
              >
                {packs.map((pack) => (
                  <option key={pack.configurationId} value={pack.configurationId}>
                    {pack.name} — v{pack.versionNumber}.0 (Published)
                    {pack.isRecommended ? ' ★' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Effective From Date */}
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
              Effective From <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--gob-gold)]" />
              <input
                type="date"
                value={effectiveFromDate}
                onChange={(e) => setEffectiveFromDate(e.target.value)}
                className="gob-input h-9 w-full rounded-lg pr-3 pl-8 text-xs"
              />
            </div>
          </div>

          {/* Pack Details Card matching Reference */}
          {selectedPack && (
            <div className="space-y-2 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-3 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[var(--gob-gold-light)]">
                <FileText className="size-3.5" />
                Pack Details
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-y-1.5 text-[11px]">
                <span className="text-[var(--gob-text-muted)]">Code</span>
                <span className="font-mono text-[var(--gob-text-primary)]">
                  {selectedPack.code}
                </span>
                <span className="text-[var(--gob-text-muted)]">Total Stages</span>
                <span className="text-[var(--gob-text-primary)]">{selectedPack.totalStages}</span>
                <span className="text-[var(--gob-text-muted)]">Enabled Stages</span>
                <span className="font-medium text-[var(--gob-gold-light)]">
                  {selectedPack.enabledStages}
                </span>
                {selectedPack.description && (
                  <>
                    <span className="text-[var(--gob-text-muted)]">Description</span>
                    <span className="text-[var(--gob-text-secondary)]">
                      {selectedPack.description}
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Warnings */}
          {preview && preview.warnings.length > 0 && (
            <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
              <p className="flex items-center gap-1 font-semibold">
                <AlertTriangle className="size-3" />
                Applicability Notice
              </p>
              <ul className="mt-1 list-disc pl-4">
                {preview.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Stage Preview Timeline matching Reference */}
          {preview && (
            <div className="space-y-2 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--gob-text-primary)]">
                  Stage Preview ({preview.enabledStageCount} Stages)
                </span>
                {preview.stages.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllStages((v) => !v)}
                    className="text-[11px] font-medium text-[var(--gob-gold-light)] hover:underline"
                  >
                    {showAllStages ? 'Show Less' : 'View All'}
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {visibleStages.map((st) => (
                  <div
                    key={st.stageCode}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--gob-gold)] text-[10px] font-bold text-[#0B0B0D]">
                        {st.stageOrder}
                      </span>
                      <StageIcon
                        iconKey={st.iconKey}
                        className="size-3.5 shrink-0 text-[var(--gob-gold)]"
                      />
                      <span className="truncate text-[var(--gob-text-primary)]">{st.name}</span>
                    </div>
                    <span className="shrink-0 rounded bg-[var(--gob-bg-secondary)] px-1.5 py-0.5 text-[10px] text-[var(--gob-text-secondary)]">
                      {st.candidateVisible === false ? 'Internal HR' : st.stageOwner}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Send Invitation Checkbox */}
          <label className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2 text-xs">
            <span className="flex items-center gap-2 text-[var(--gob-text-primary)]">
              <Mail className="size-3.5 text-[var(--gob-gold)]" />
              Send candidate invitation immediately
            </span>
            <input
              type="checkbox"
              checked={sendInvitation}
              onChange={(e) => setSendInvitation(e.target.checked)}
              className="accent-[var(--gob-gold)]"
            />
          </label>

          {/* Reassignment Reason */}
          {mode === 'reassign' && (
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Reassignment Reason *
              </label>
              <textarea
                rows={2}
                value={notesOrReason}
                onChange={(e) => setNotesOrReason(e.target.value)}
                placeholder="Explain why this candidate is being reassigned..."
                className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="gob-btn-ghost h-8 rounded-lg px-4 text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedPackId || isSubmitting || packs.length === 0}
            onClick={() => void handleConfirm()}
            className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs disabled:opacity-40"
          >
            <CheckCircle2 className="size-3.5" />
            {isSubmitting
              ? 'Assigning...'
              : mode === 'reassign'
                ? 'Reassign Pack'
                : 'Assign Pack'}
          </button>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
