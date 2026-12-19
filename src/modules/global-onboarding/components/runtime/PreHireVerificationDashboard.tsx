import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Download,
  Eye,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/utils/cn';

import {
  useGobRequestCibilReport,
  useGobUpdateVerification,
  useGobUploadHrDocument,
} from '../../hooks/useGlobalOnboardingRuntime';
import { globalOnboardingRuntimeApi } from '../../services/globalOnboarding.runtime.api';
import type {
  GobHrAssignmentWorkspace,
  GobHrStageWorkspace,
  GobPreHireCheckBadge,
} from '../../types/runtime.types';
import { CountryFlagIcon } from '../PackStatusBadge';
import { CibilMdExceptionModal } from './CibilMdExceptionModal';

interface PreHireVerificationDashboardProps {
  assignmentId: string;
  workspace: GobHrAssignmentWorkspace;
  onSelectStage: (stageId: string) => void;
}

function statusTone(status: string) {
  switch (status.toLowerCase()) {
    case 'cleared':
      return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
    case 'exception':
      return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
    case 'failed':
    case 'notcleared':
      return 'border-red-500/40 bg-red-500/15 text-red-300';
    case 'review':
    case 'inprogress':
    case 'in progress':
      return 'border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]';
    case 'notapplicable':
      return 'border-[var(--gob-border)] bg-white/5 text-[var(--gob-text-muted)]';
    default:
      return 'border-amber-500/30 bg-amber-500/10 text-amber-200';
  }
}

function resolveStage(
  stages: GobHrStageWorkspace[],
  badge: GobPreHireCheckBadge,
): GobHrStageWorkspace | undefined {
  const key = badge.checkKey.toUpperCase();
  return (
    stages.find((s) => s.stageCode.toUpperCase() === key) ??
    stages.find((s) => s.stageName.toUpperCase() === badge.label.toUpperCase()) ??
    stages.find((s) => {
      if (key.includes('CIBIL') || key === 'CIBIL' || key.includes('AECB') || key.includes('CREDIT'))
        return (
          s.stageCode.toUpperCase().includes('CIBIL') ||
          s.stageCode.toUpperCase().includes('CREDIT') ||
          s.stageCode.toUpperCase().includes('AECB')
        );
      if (key.includes('COMPLIANCE') || key === 'COMPLIANCE' || key.includes('PCC'))
        return (
          s.stageCode.toUpperCase().includes('COMPLIANCE') ||
          s.stageCode.toUpperCase().includes('PCC') ||
          s.stageCode.toUpperCase().includes('POLICE')
        );
      if (key.includes('BGV') || key.includes('BACKGROUND') || key === 'BGV')
        return (
          s.stageCode.toUpperCase().includes('BACKGROUND') ||
          s.stageCode.toUpperCase().includes('BGV')
        );
      return false;
    })
  );
}

function mdDocumentCode(stage: GobHrStageWorkspace | undefined): string {
  const fromConfig = (stage?.config.documents ?? []).find(
    (d) =>
      d.code.toUpperCase().includes('MD_APPROVAL') || d.code.toUpperCase().includes('APPROVAL'),
  )?.code;
  if (fromConfig) return fromConfig;
  const code = stage?.stageCode.toUpperCase() ?? '';
  if (code.includes('CIBIL') || code.includes('CREDIT') || code.includes('AECB'))
    return 'CIBIL_MD_APPROVAL';
  if (code.includes('COMPLIANCE') || code.includes('PCC')) return 'COMPLIANCE_MD_APPROVAL';
  if (code.includes('BACKGROUND') || code.includes('BGV')) return 'BGV_MD_APPROVAL';
  return 'HR_EVIDENCE';
}

function primaryCheckId(stage: GobHrStageWorkspace | undefined): string | null {
  const checks = stage?.config.capabilities?.verification?.checks ?? [];
  const mandatory = checks.find((c) => c.mandatory) ?? checks[0];
  return mandatory?.id ?? null;
}

function requirementLabel(stage: GobHrStageWorkspace | undefined, badge: GobPreHireCheckBadge): string {
  const checks = stage?.config.capabilities?.verification?.checks ?? [];
  if (checks.length === 0) return 'Conditional';
  if (checks.every((c) => c.mandatory)) return 'Mandatory';
  if (checks.some((c) => c.mandatory)) return 'Conditional';
  if (badge.checkKey.toUpperCase().includes('BGV')) return 'Mandatory';
  return 'Optional';
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function displayCheckStatus(
  badge: GobPreHireCheckBadge,
  stage: GobHrStageWorkspace | undefined,
): string {
  if (['Cleared', 'Exception', 'Failed', 'NotApplicable'].includes(badge.status)) {
    return badge.status;
  }
  const checks = stage?.capabilityState.verification?.checks ?? [];
  const cfg = stage?.config.capabilities?.verification?.checks ?? [];
  if (cfg.length > 0 && checks.length > 0) {
    const done = checks.filter((c) => c.status === 'Cleared' || c.status === 'Exception').length;
    if (done > 0 && done < cfg.length) return 'In Progress';
  }
  if (badge.status === 'Review') return 'In Progress';
  return badge.status === 'Pending' ? 'Pending' : badge.status;
}

function resolveCheckScore(
  badge: GobPreHireCheckBadge,
  stage: GobHrStageWorkspace | undefined,
): string | null {
  if (badge.scoreOrValue?.trim()) return badge.scoreOrValue.trim();
  const checks = stage?.capabilityState.verification?.checks ?? [];
  const fromCheck = checks.find((c) => c.scoreOrValue?.trim())?.scoreOrValue?.trim();
  if (fromCheck) return fromCheck;
  const fromSummary = stage?.capabilityState.verification?.cibil?.scoreOrValue?.trim();
  return fromSummary || null;
}

function resultSummary(
  badge: GobPreHireCheckBadge,
  stage: GobHrStageWorkspace | undefined,
): string {
  const score = resolveCheckScore(badge, stage);
  if (score) return `Score ${score}`;
  const checks = stage?.capabilityState.verification?.checks ?? [];
  const cfg = stage?.config.capabilities?.verification?.checks ?? [];
  if (cfg.length > 1) {
    const done = checks.filter((c) => c.status === 'Cleared' || c.status === 'Exception').length;
    return `${done}/${cfg.length} Checks`;
  }
  if (checks[0]?.status === 'Cleared') return 'Clear';
  if (badge.extractionStatus && badge.extractionStatus !== 'ExtractionCompleted') {
    return badge.extractionStatus.replace(/([a-z])([A-Z])/g, '$1 $2');
  }
  return '—';
}

/** Strip embedded rule text like "(>= 700 or MD Exception)" from check titles. */
function cleanVerificationCheckName(name?: string | null, code?: string | null): string {
  const raw = (name || code || 'Verification check').trim();
  return raw
    .replace(
      /\s*\((?:[^)]*(?:>=|≤|<=|≥|md\s*exception|rule\s*engine|threshold)[^)]*)\)\s*$/i,
      '',
    )
    .replace(/\s{2,}/g, ' ')
    .trim() || raw;
}

function formatAutoEvaluatedCheckStatus(args: {
  status?: string | null;
  scoreOrValue?: string | null;
  clearScoreThreshold?: number | null;
  extractionStatus?: string | null;
  eligibilityStatus?: string | null;
}): string {
  const st = args.status ?? 'Pending';
  const scoreRaw = args.scoreOrValue?.trim() ?? '';
  const scoreNum = scoreRaw ? Number(scoreRaw) : NaN;
  const hasScore = Number.isFinite(scoreNum);
  const threshold =
    typeof args.clearScoreThreshold === 'number' && Number.isFinite(args.clearScoreThreshold)
      ? args.clearScoreThreshold
      : null;

  if (st === 'Cleared' || args.eligibilityStatus === 'Clear') {
    if (hasScore && threshold != null) return `Passed · ${scoreRaw} ≥ ${threshold}`;
    if (hasScore) return `Passed · Score ${scoreRaw}`;
    return 'Passed';
  }
  if (st === 'Exception') {
    return hasScore ? `MD Exception · Score ${scoreRaw}` : 'MD Exception approved';
  }
  if (st === 'Failed') {
    if (hasScore && threshold != null) return `Failed · ${scoreRaw} < ${threshold}`;
    return hasScore ? `Failed · Score ${scoreRaw}` : 'Failed';
  }
  if (hasScore && threshold != null) {
    return scoreNum >= threshold
      ? `Eligible · ${scoreRaw} ≥ ${threshold}`
      : `Review · ${scoreRaw} < ${threshold}`;
  }
  if (hasScore) return `Score ${scoreRaw} · ${st}`;
  if (args.extractionStatus && args.extractionStatus !== 'ExtractionCompleted') {
    return args.extractionStatus.replace(/([a-z])([A-Z])/g, '$1 $2');
  }
  return st === 'Review' ? 'Awaiting review' : st;
}

export function PreHireVerificationDashboard({
  assignmentId,
  workspace,
  onSelectStage,
}: PreHireVerificationDashboardProps) {
  const gate = workspace.preHireGate;
  const updateVerMut = useGobUpdateVerification();
  const uploadHrDocMut = useGobUploadHrDocument();
  const requestCibilMut = useGobRequestCibilReport();

  const [scores, setScores] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exceptionTarget, setExceptionTarget] = useState<{
    stageId: string;
    checkId: string;
    badge: GobPreHireCheckBadge;
  } | null>(null);

  const cards = useMemo(() => {
    const badges = gate?.checks ?? [];
    if (badges.length > 0) return badges;

    return workspace.stages
      .filter((s) => s.isApplicable && s.config.capabilities?.verification?.enabled)
      .map((s) => {
        const checks = s.capabilityState.verification?.checks ?? [];
        const failed = checks.some((c) => c.status === 'Failed');
        const allCleared =
          (s.config.capabilities?.verification?.checks ?? [])
            .filter((c) => c.mandatory)
            .every((mc) =>
              checks.some(
                (c) =>
                  c.checkId === mc.id &&
                  (c.status === 'Cleared' || c.status === 'Exception'),
              ),
            ) && (s.config.capabilities?.verification?.checks?.some((c) => c.mandatory) ?? false);
        const status = s.isExceptionApproved
          ? 'Exception'
          : failed
            ? 'Failed'
            : allCleared
              ? 'Cleared'
              : checks.some((c) => c.status === 'Review' || c.status === 'Cleared')
                ? 'Review'
                : 'Pending';
        return {
          checkKey: s.stageCode,
          label: s.stageName,
          status,
          scoreOrValue: checks.find((c) => c.scoreOrValue)?.scoreOrValue ?? null,
          hasRequiredDocument: s.documents.some(
            (d) => !d.documentCode.toUpperCase().includes('APPROVAL'),
          ),
          hasMdApprovalDocument: s.documents.some((d) =>
            d.documentCode.toUpperCase().includes('APPROVAL'),
          ),
          timingHint: null,
        } satisfies GobPreHireCheckBadge;
      });
  }, [gate?.checks, workspace.stages]);

  const selectedBadge = cards.find((c) => c.checkKey === selectedKey) ?? null;
  const selectedStage = selectedBadge ? resolveStage(workspace.stages, selectedBadge) : undefined;
  const selectedStatus = selectedBadge
    ? displayCheckStatus(selectedBadge, selectedStage)
    : 'Pending';
  const selectedScore = selectedBadge
    ? resolveCheckScore(selectedBadge, selectedStage)
    : null;

  useEffect(() => {
    if (!selectedBadge || !selectedScore) return;
    setScores((prev) =>
      prev[selectedBadge.checkKey] ? prev : { ...prev, [selectedBadge.checkKey]: selectedScore },
    );
  }, [selectedBadge, selectedScore]);

  function openCheckDrawer(checkKey: string) {
    setSelectedKey(checkKey);
    setDrawerOpen(true);
  }

  function closeCheckDrawer() {
    setDrawerOpen(false);
  }

  if (cards.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-4 py-10 text-center text-xs text-[var(--gob-text-secondary)]">
        No pre-hire verification checks configured for this pack.
      </div>
    );
  }

  const allClear =
    gate?.allClearForApproval ??
    cards.every((c) => ['Cleared', 'Exception', 'NotApplicable'].includes(c.status));

  const subChecks = selectedStage?.config.capabilities?.verification?.checks ?? [];
  const subStates = selectedStage?.capabilityState.verification?.checks ?? [];
  const completedSubs = subChecks.filter((cfg) =>
    subStates.some(
      (s) => s.checkId === cfg.id && (s.status === 'Cleared' || s.status === 'Exception'),
    ),
  ).length;
  const subProgress =
    subChecks.length > 0 ? Math.round((completedSubs / subChecks.length) * 100) : 0;
  const candidateDocs = (selectedStage?.documents ?? []).filter(
    (d) => !d.documentCode.toUpperCase().includes('APPROVAL'),
  );
  const isCibil = Boolean(
    selectedBadge &&
      (selectedBadge.checkKey.toUpperCase().includes('CIBIL') ||
        selectedBadge.checkKey.toUpperCase().includes('CREDIT') ||
        selectedBadge.checkKey.toUpperCase().includes('AECB') ||
        selectedBadge.label.toUpperCase().includes('CIBIL') ||
        selectedBadge.label.toUpperCase().includes('AECB')),
  );

  const countryLabel =
    workspace.countryName ||
    (workspace.countryCode === 'AE'
      ? 'UAE'
      : workspace.countryCode === 'IN'
        ? 'India'
        : workspace.countryCode);

  async function saveCheck(
    badge: GobPreHireCheckBadge,
    status: 'Cleared' | 'Exception' | 'Auto' | 'Failed' | 'Review',
    file?: File | null,
  ) {
    const stage = resolveStage(workspace.stages, badge);
    const checks = stage?.config.capabilities?.verification?.checks ?? [];
    const mandatoryChecks = checks.filter((c) => c.mandatory);
    const primaryCheck = mandatoryChecks[0] ?? checks[0];
    const targetChecks =
      status === 'Cleared' || status === 'Exception'
        ? mandatoryChecks.length > 0
          ? mandatoryChecks
          : checks
        : primaryCheck
          ? [primaryCheck]
          : [];

    if (!stage || targetChecks.length === 0) {
      toast.error('Unable to locate verification stage/check for this card.');
      return;
    }

    const key = `${badge.checkKey}:${status}`;
    setBusyKey(key);
    try {
      if (status === 'Exception' && file) {
        await uploadHrDocMut.mutateAsync({
          assignmentId,
          stageId: stage.stageId,
          documentCode: mdDocumentCode(stage),
          file,
          notes: remarks[badge.checkKey]?.trim() || 'MD approval evidence',
        });
      }

      for (const check of targetChecks) {
        await updateVerMut.mutateAsync({
          assignmentId,
          stageId: stage.stageId,
          checkId: check.id,
          status,
          scoreOrValue: scores[badge.checkKey] || badge.scoreOrValue || undefined,
          evidenceNotes:
            remarks[badge.checkKey]?.trim() ||
            (status === 'Exception' ? 'Authorized MD approval exception' : undefined),
        });
      }
      toast.success(`${badge.label} marked ${status === 'Auto' ? 'evaluated' : status}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to save verification.');
    } finally {
      setBusyKey(null);
    }
  }

  async function downloadDoc(stageId: string, docId: string, fileName: string) {
    try {
      const blob = await globalOnboardingRuntimeApi.downloadDocumentForHr(
        assignmentId,
        stageId,
        docId,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to download document.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <CountryFlagIcon countryCode={workspace.countryCode} />
        <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
          {countryLabel} Pre-hire Verification
        </h3>
      </div>

      <div
        className={cn(
          'rounded-xl border px-3.5 py-2.5 text-xs',
          allClear
            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
            : 'border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]',
        )}
      >
        <span className="font-semibold">Conversion Gate: </span>
        {allClear
          ? 'Ready — Pre-hire checks Cleared or Exceptioned.'
          : `Pending — ${(gate?.blockers?.[0] ?? 'Required checks must be Cleared or Exception to convert.').replace(/^Conversion Gate:\s*/i, '')}`}
      </div>

      {/* Full-width checks table — detail opens as right configuration drawer on row click */}
      <div className="overflow-hidden rounded-xl border border-[var(--gob-border)]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--gob-bg-secondary)] text-[10px] uppercase tracking-wide text-[var(--gob-text-muted)]">
            <tr>
              <th className="px-3.5 py-2.5 font-medium">Check</th>
              <th className="px-3 py-2.5 font-medium">Requirement</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="px-3 py-2.5 font-medium">Result</th>
              <th className="px-3.5 py-2.5 font-medium">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--gob-border)]">
            {cards.map((badge) => {
              const stage = resolveStage(workspace.stages, badge);
              const status = displayCheckStatus(badge, stage);
              const active = drawerOpen && selectedKey === badge.checkKey;
              return (
                <tr
                  key={badge.checkKey}
                  onClick={() => openCheckDrawer(badge.checkKey)}
                  className={cn(
                    'cursor-pointer transition-colors',
                    active
                      ? 'bg-[var(--gob-gold-soft)] ring-1 ring-inset ring-[var(--gob-gold)]'
                      : 'bg-[var(--gob-bg-card)] hover:bg-[var(--gob-bg-card-hover)]',
                  )}
                >
                  <td className="px-3.5 py-3">
                    <p className="font-semibold text-[var(--gob-text-primary)]">{badge.label}</p>
                    <p className="text-[10px] text-[var(--gob-text-muted)]">
                      {stage?.stageOwner ?? 'Compliance'}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-[var(--gob-text-secondary)]">
                    {requirementLabel(stage, badge)}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        'inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                        statusTone(status),
                      )}
                    >
                      {status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-[var(--gob-text-secondary)]">
                    {resultSummary(badge, stage)}
                  </td>
                  <td className="px-3.5 py-3 text-[var(--gob-text-muted)]">
                    {formatDate(
                      badge.reportDate ||
                        badge.extractionDateUtc ||
                        stage?.submittedAtUtc ||
                        stage?.completedAtUtc,
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {drawerOpen &&
        selectedBadge &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[1100] flex justify-end bg-black/55 backdrop-blur-[1px]"
            onClick={closeCheckDrawer}
          >
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedBadge.label} configuration`}
              onClick={(e) => e.stopPropagation()}
              className="gob-theme flex h-full w-full max-w-[440px] flex-col border-l border-[var(--gob-gold-soft-border)] bg-[var(--gob-bg-panel)] shadow-2xl"
            >
              <div className="border-b border-[var(--gob-border)] px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--gob-text-primary)]">
                      {selectedBadge.label}
                    </p>
                    <p className="text-[10px] text-[var(--gob-text-muted)]">
                      {selectedStatus}
                      {subChecks.length > 0
                        ? ` · ${completedSubs} of ${subChecks.length} checks completed`
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 text-[10px] font-semibold',
                        statusTone(selectedStatus),
                      )}
                    >
                      {selectedStatus}
                    </span>
                    <button
                      type="button"
                      onClick={closeCheckDrawer}
                      className="gob-btn-ghost inline-flex size-8 items-center justify-center rounded-lg"
                      aria-label="Close check drawer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                </div>
                {subChecks.length > 0 && (
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--gob-bg-secondary)]">
                    <div
                      className="h-full rounded-full bg-[var(--gob-gold)] transition-all"
                      style={{ width: `${subProgress}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 border-b border-[var(--gob-border)] px-4">
                <span className="-mb-px border-b-2 border-[var(--gob-gold)] px-1 py-2 text-xs font-semibold text-[var(--gob-gold-light)]">
                  Details
                </span>
                <span className="px-1 py-2 text-xs text-[var(--gob-text-muted)]">History</span>
              </div>

              <div className="gob-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-3">
                <div>
                  <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-3 py-2.5 text-[11px]">
                    <div>
                      <p className="text-[var(--gob-text-muted)]">Provider</p>
                      <p className="font-medium text-[var(--gob-text-primary)]">
                        {isCibil ? 'Bureau / AECB' : 'Surepass'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--gob-text-muted)]">Case ID</p>
                      <p className="font-medium text-[var(--gob-text-primary)]">
                        {selectedStage?.stageCode || selectedBadge.checkKey}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[var(--gob-text-muted)]">Extraction</p>
                      <p className="font-medium text-[var(--gob-text-primary)]">
                        {selectedBadge.extractionStatus?.replace(/([a-z])([A-Z])/g, '$1 $2')
                          || selectedStage?.capabilityState.verification?.checks?.[0]?.extractionStatus
                          || 'Not run'}
                      </p>
                      {(selectedBadge.extractionRemarks
                        || selectedStage?.capabilityState.verification?.checks?.[0]?.extractionRemarks) && (
                        <p className="mt-1 text-[10px] leading-snug text-amber-200/90">
                          {selectedBadge.extractionRemarks
                            || selectedStage?.capabilityState.verification?.checks?.[0]?.extractionRemarks}
                        </p>
                      )}
                    </div>
                    {(isCibil || selectedScore || selectedBadge.scoreOrValue) && (
                      <div className="col-span-2">
                        <label className="mb-1 block text-[var(--gob-text-muted)]">Score / Value</label>
                        <input
                          type="text"
                          value={
                            scores[selectedBadge.checkKey]
                              ?? selectedScore
                              ?? selectedBadge.scoreOrValue
                              ?? ''
                          }
                          onChange={(e) =>
                            setScores((prev) => ({
                              ...prev,
                              [selectedBadge.checkKey]: e.target.value,
                            }))
                          }
                          className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                          placeholder="Enter score or result"
                        />
                      </div>
                    )}
                    <div className="col-span-2">
                      <label className="mb-1 block text-[var(--gob-text-muted)]">HR remarks</label>
                      <input
                        value={remarks[selectedBadge.checkKey] ?? ''}
                        onChange={(e) =>
                          setRemarks((prev) => ({
                            ...prev,
                            [selectedBadge.checkKey]: e.target.value,
                          }))
                        }
                        className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                        placeholder="Decision notes…"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--gob-text-muted)]">
                    Candidate Submitted Documents
                  </p>
                  {candidateDocs.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[var(--gob-border)] px-3 py-4 text-center text-[11px] text-[var(--gob-text-muted)]">
                      No documents on this check yet.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {candidateDocs.map((doc) => (
                        <li
                          key={doc.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-2.5 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText className="size-3.5 shrink-0 text-[var(--gob-gold)]" />
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-medium text-[var(--gob-text-primary)]">
                                {doc.documentName || doc.fileName}
                              </p>
                              <p className="text-[10px] text-[var(--gob-text-muted)]">
                                {formatDate(doc.uploadedAtUtc)}
                              </p>
                            </div>
                          </div>
                          {selectedStage && (
                            <button
                              type="button"
                              onClick={() =>
                                void downloadDoc(
                                  selectedStage.stageId,
                                  doc.id,
                                  doc.fileName || doc.documentName || 'document',
                                )
                              }
                              className="gob-btn-ghost inline-flex size-7 items-center justify-center rounded-lg"
                              title="Download"
                            >
                              <Download className="size-3.5" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {subChecks.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--gob-text-muted)]">
                      Verification Checks
                    </p>
                    <ul className="space-y-1.5">
                      {subChecks.map((cfg) => {
                        const state = subStates.find((s) => s.checkId === cfg.id);
                        const st = state?.status ?? 'Pending';
                        const done = st === 'Cleared' || st === 'Exception';
                        const needsReview = st === 'Review' || st === 'Failed';
                        const threshold =
                          state?.clearScoreThreshold
                          ?? cfg.autoClearMinScore
                          ?? selectedBadge?.clearScoreThreshold
                          ?? 700;
                        const statusLabel = formatAutoEvaluatedCheckStatus({
                          status: st,
                          scoreOrValue: state?.scoreOrValue,
                          clearScoreThreshold: threshold,
                          extractionStatus: state?.extractionStatus,
                          eligibilityStatus: state?.eligibilityStatus,
                        });
                        const checkTitle = cleanVerificationCheckName(cfg.name, cfg.code);
                        return (
                          <li
                            key={cfg.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-2.5 py-2 text-[11px]"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              {done ? (
                                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-400" />
                              ) : needsReview ? (
                                <AlertCircle className="size-3.5 shrink-0 text-amber-400" />
                              ) : (
                                <Circle className="size-3.5 shrink-0 text-[var(--gob-text-muted)]" />
                              )}
                              <span className="truncate font-medium text-[var(--gob-text-primary)]">
                                {checkTitle}
                              </span>
                            </div>
                            <span
                              className={cn(
                                'max-w-[55%] shrink-0 truncate text-right font-semibold',
                                done
                                  ? 'text-emerald-300'
                                  : needsReview
                                    ? 'text-amber-300'
                                    : 'text-[var(--gob-text-muted)]',
                              )}
                              title={statusLabel}
                            >
                              {statusLabel}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[var(--gob-border)] px-4 py-3">
                {selectedStage && (
                  <button
                    type="button"
                    onClick={() => {
                      closeCheckDrawer();
                      onSelectStage(selectedStage.stageId);
                    }}
                    className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
                    title="Open stage review to request a correction"
                  >
                    <Eye className="size-3.5" />
                    Request Correction
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyKey !== null || !selectedStage || !primaryCheckId(selectedStage)}
                  onClick={() => {
                    const checkId = primaryCheckId(selectedStage);
                    if (!selectedStage || !checkId || !selectedBadge) {
                      toast.error('Unable to open MD Exception for this check.');
                      return;
                    }
                    setExceptionTarget({
                      stageId: selectedStage.stageId,
                      checkId,
                      badge: selectedBadge,
                    });
                  }}
                  className="gob-btn-outline-gold h-8 rounded-lg px-3 text-xs font-medium disabled:opacity-50"
                >
                  Mark Exception
                </button>
                {isCibil && selectedStage && (
                  <button
                    type="button"
                    disabled={requestCibilMut.isPending || busyKey !== null}
                    onClick={() => {
                      const resend = Boolean(
                        selectedBadge.requestStatus &&
                          selectedBadge.requestStatus !== 'NotRequested',
                      );
                      void requestCibilMut
                        .mutateAsync({
                          assignmentId,
                          stageId: selectedStage.stageId,
                          resend,
                        })
                        .then(() =>
                          toast.success(resend ? 'CIBIL request resent.' : 'CIBIL request sent.'),
                        )
                        .catch((e) =>
                          toast.error(e instanceof Error ? e.message : 'Request failed.'),
                        );
                    }}
                    className="gob-btn-ghost h-8 rounded-lg px-3 text-xs disabled:opacity-50"
                  >
                    {selectedBadge.requestStatus && selectedBadge.requestStatus !== 'NotRequested'
                      ? 'Resend Request'
                      : 'Request Report'}
                  </button>
                )}
                {selectedBadge.status === 'Cleared' ? (
                  <span className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="size-3.5" />
                    Auto-cleared
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => void saveCheck(selectedBadge, 'Cleared')}
                    className="gob-btn-gold ml-auto inline-flex h-8 items-center rounded-lg px-4 text-xs font-semibold disabled:opacity-50"
                  >
                    {busyKey?.endsWith(':Cleared') ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : null}
                    Mark as Cleared
                  </button>
                )}
              </div>
            </aside>
          </div>,
          document.body,
        )}

      {exceptionTarget && (
        <CibilMdExceptionModal
          open={Boolean(exceptionTarget)}
          onClose={() => setExceptionTarget(null)}
          assignmentId={assignmentId}
          stageId={exceptionTarget.stageId}
          checkId={exceptionTarget.checkId}
          exceptionSource={
            exceptionTarget.badge.checkKey ||
            exceptionTarget.badge.label ||
            workspace.stages.find((s) => s.stageId === exceptionTarget.stageId)?.stageCode
          }
          candidateName={workspace.candidateName}
          candidateCode={workspace.candidateCode}
          jobTitle={workspace.position}
          department={workspace.department}
          score={scores[exceptionTarget.badge.checkKey] || exceptionTarget.badge.scoreOrValue}
          threshold={exceptionTarget.badge.clearScoreThreshold}
          eligibilityStatus={exceptionTarget.badge.eligibilityStatus || 'REVIEW REQUIRED'}
          appliedRuleVersion={exceptionTarget.badge.appliedRuleVersion}
        />
      )}
    </div>
  );
}
