import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  ShieldAlert,
  UploadCloud,
  UserCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/utils/cn';

import {
  useGobAssignmentWorkspace,
  useGobConvertToEmployee,
  useGobFinalApprove,
  useGobQuizOverride,
  useGobReferenceCatalog,
  useGobRequestCibilReport,
  useGobReviewDocument,
  useGobReviewStage,
  useGobUpdateTask,
  useGobUpdateVerification,
  useGobUploadHrDocument,
  useGobVerifyCibilMdException,
} from '../../hooks/useGlobalOnboardingRuntime';
import { globalOnboardingRuntimeApi } from '../../services/globalOnboarding.runtime.api';
import type { GobHrDocumentSubmission } from '../../types/runtime.types';
import { CountryFlagIcon } from '../PackStatusBadge';
import { DocumentPreviewModal } from '../shared/DocumentPreviewModal';
import { StageIcon } from '../StageIcon';
import { CibilMdExceptionModal } from './CibilMdExceptionModal';
import { InductionCompliancePanel } from './InductionCompliancePanel';
import { OnboardingAssetsPanel } from './OnboardingAssetsPanel';
import { PreHireVerificationDashboard } from './PreHireVerificationDashboard';
import { SurepassScreeningPanel } from './SurepassScreeningPanel';

type HrReviewTab =
  | 'prehire'
  | 'stages'
  | 'documents'
  | 'quiz'
  | 'checklist'
  | 'audit';

interface HrAssignmentReviewDrawerProps {
  assignmentId: string | null;
  open: boolean;
  onClose: () => void;
  /** overlay = slide-over (default); inline = embedded full Assignment Review page panel */
  mode?: 'overlay' | 'inline';
  initialView?: HrReviewTab;
  initialStageId?: string | null;
  /** Hide back control (HR Review page uses candidate picker instead) */
  hideBack?: boolean;
}

export function HrAssignmentReviewDrawer({
  assignmentId,
  open,
  onClose,
  mode = 'overlay',
  initialView = 'prehire',
  initialStageId = null,
  hideBack = false,
}: HrAssignmentReviewDrawerProps) {
  const [activeView, setActiveView] = useState<HrReviewTab>(initialView);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(initialStageId);
  const [remarks, setRemarks] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [finalNotes, setFinalNotes] = useState('');
  const stageInspectorRef = useRef<HTMLDivElement | null>(null);

  // Employee Conversion form state
  const [orgId, setOrgId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [deptId, setDeptId] = useState('');
  const [desigId, setDesigId] = useState('');
  const [shiftId, setShiftId] = useState('');
  const [managerId, setManagerId] = useState('');
  const [joinDate, setJoinDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [workEmail, setWorkEmail] = useState('');
  const [empCode, setEmpCode] = useState('');
  const [createLogin, setCreateLogin] = useState(true);
  const [sendCredentialsEmail, setSendCredentialsEmail] = useState(true);

  const [previewDoc, setPreviewDoc] = useState<{
    stageId: string;
    doc: GobHrDocumentSubmission;
  } | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [hrUploadCode, setHrUploadCode] = useState('HR_EVIDENCE');

  const workspaceQuery = useGobAssignmentWorkspace(open ? assignmentId : null);
  const catalogQuery = useGobReferenceCatalog(open);
  const reviewStageMut = useGobReviewStage();
  const reviewDocMut = useGobReviewDocument();
  const uploadHrDocMut = useGobUploadHrDocument();
  const updateTaskMut = useGobUpdateTask();
  const updateVerMut = useGobUpdateVerification();
  const requestCibilMut = useGobRequestCibilReport();
  const verifyCibilMut = useGobVerifyCibilMdException();
  const quizOverrideMut = useGobQuizOverride();
  const finalApproveMut = useGobFinalApprove();
  const convertMut = useGobConvertToEmployee();
  const [verScores, setVerScores] = useState<Record<string, string>>({});
  const [cibilExceptionCheckId, setCibilExceptionCheckId] = useState<string | null>(null);

  const ws = workspaceQuery.data;
  const catalog = catalogQuery.data;

  useEffect(() => {
    setActiveView(initialView);
  }, [assignmentId, initialView]);

  useEffect(() => {
    if (initialStageId) setSelectedStageId(initialStageId);
  }, [initialStageId]);

  useEffect(() => {
    if (ws && !selectedStageId && ws.stages.length > 0) {
      const next =
        ws.stages.find((s) => s.stageStatus === 'Submitted' || s.stageStatus === 'InProgress') ??
        ws.stages[0];
      if (next) setSelectedStageId(next.stageId);
    }
  }, [ws, selectedStageId]);

  useEffect(() => {
    if (catalog) {
      if (!orgId && catalog.organizations[0]) setOrgId(catalog.organizations[0].id);
      if (!branchId && catalog.branches?.[0]) setBranchId(catalog.branches[0].id);
      if (!deptId && catalog.departments[0]) setDeptId(catalog.departments[0].id);
      if (!desigId && catalog.designations[0]) setDesigId(catalog.designations[0].id);
      if (!shiftId && catalog.shifts[0]) setShiftId(catalog.shifts[0].id);
    }
  }, [catalog, orgId, branchId, deptId, desigId, shiftId]);

  // Prefill convert fields from onboarding form / assignment (join date, emp code, work email).
  useEffect(() => {
    if (!ws) return;

    const readFormString = (...codes: string[]) => {
      for (const stage of ws.stages) {
        const data = stage.formData ?? {};
        for (const code of codes) {
          const raw = data[code] ?? data[code.toLowerCase()];
          if (typeof raw === 'string' && raw.trim()) return raw.trim();
        }
      }
      return '';
    };

    const joining =
      readFormString('HR_CONFIRMED_JOINING_DATE', 'JOINING_DATE', 'joiningDate') ||
      (ws.effectiveFromDate ? String(ws.effectiveFromDate).slice(0, 10) : '');
    if (joining) setJoinDate(joining.slice(0, 10));

    const code = readFormString('HR_ALLOTTED_EMPLOYEE_CODE', 'EMPLOYEE_CODE');
    if (code) setEmpCode(code);

    const email = readFormString('WORK_EMAIL', 'OFFICIAL_EMAIL', 'PERSONAL_EMAIL');
    if (email && email.includes('@')) setWorkEmail(email);
  }, [ws?.assignmentId]);

  const activeStage = ws?.stages.find((s) => s.stageId === selectedStageId) ?? ws?.stages[0];

  const openStage = useCallback(
    (stageId: string) => {
      setActiveView('stages');
      setSelectedStageId(stageId);
      const st = ws?.stages.find((s) => s.stageId === stageId);
      setInternalNotes(st?.internalHrNotes ?? '');
      // Pre-hire cards sit above the stage inspector; scroll so Open Stage is visibly effective.
      window.requestAnimationFrame(() => {
        stageInspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    },
    [ws?.stages],
  );

  useEffect(() => {
    if (!open || !assignmentId || !activeStage?.capabilityState.photo?.uploaded) {
      setPhotoPreviewUrl(null);
      return;
    }
    let active = true;
    let url: string | null = null;
    globalOnboardingRuntimeApi
      .downloadPhotoForHr(assignmentId, activeStage.stageId)
      .then((blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setPhotoPreviewUrl(url);
      })
      .catch(() => {
        if (active) setPhotoPreviewUrl(null);
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, assignmentId, activeStage?.stageId, activeStage?.capabilityState.photo?.uploaded]);

  if (!open || !assignmentId || typeof document === 'undefined') return null;

  async function handleStageReview(
    action: 'Approve' | 'Reject' | 'RequestCorrection' | 'OverrideException' | 'CompleteInternal',
    overrideQuizPass = false,
  ) {
    if (!assignmentId || !activeStage) return;
    try {
      await reviewStageMut.mutateAsync({
        assignmentId,
        stageId: activeStage.stageId,
        action,
        remarks: remarks.trim() || undefined,
        internalHrNotes: internalNotes.trim() || undefined,
        overrideQuizPass,
      });
      setRemarks('');
      toast.success(`Stage updated (${action}).`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update stage review.');
    }
  }

  async function handleDownloadDoc(docId: string, fileName: string) {
    if (!assignmentId || !activeStage) return;
    try {
      const blob = await globalOnboardingRuntimeApi.downloadDocumentForHr(
        assignmentId,
        activeStage.stageId,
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

  async function handleFinalApprove() {
    if (!assignmentId) return;
    try {
      await finalApproveMut.mutateAsync({
        assignmentId,
        reviewNotes: finalNotes.trim() || undefined,
      });
      toast.success('Final Checklist approved! Candidate is now eligible for Employee Conversion.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Final approval failed.');
    }
  }

  async function handleConvert() {
    if (!assignmentId) return;
    try {
      const res = await convertMut.mutateAsync({
        assignmentId,
        organizationId: orgId,
        branchId: branchId || undefined,
        departmentId: deptId,
        designationId: desigId,
        shiftId,
        reportingManagerId: managerId || undefined,
        joinDate,
        workEmail: workEmail.trim() || undefined,
        employeeCode: empCode.trim() || undefined,
        createLogin,
        sendCredentialsEmail,
      });
      toast.success(
        `${res.message}${res.credentialsEmailSent ? ' Welcome credentials emailed.' : ''} Assign Day-1 assets next — they appear under the employee My Assets.`,
      );
      if (res.employeeId) {
        // Open Global Onboarding Assign Assets desk with the converted employee.
        window.open(
          `/global-onboarding/assign-assets?employeeId=${encodeURIComponent(res.employeeId)}`,
          '_blank',
          'noopener,noreferrer',
        );
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Employee conversion failed.');
    }
  }

  const statusLabel =
    ws?.invitationStatus === 'PackageSubmitted' &&
    ws?.assignmentStatus !== 'Completed' &&
    ws?.assignmentStatus !== 'Cancelled' &&
    ws?.assignmentStatus !== 'OnHold'
      ? 'Submitted'
      : (ws?.assignmentStatus ?? '—');

  const allDocuments = (ws?.stages ?? []).flatMap((st) =>
    st.documents.map((doc) => ({ stageId: st.stageId, stageName: st.stageName, doc })),
  );

  const canConvert = Boolean(ws?.finalChecklist.isEligibleForEmployeeConversion);

  const convertBlockReason = (() => {
    if (!ws) return 'Loading assignment…';
    if (ws.finalChecklist.isConvertedToEmployee) {
      return `Already converted${
        ws.finalChecklist.convertedEmployeeCode
          ? ` to ${ws.finalChecklist.convertedEmployeeCode}`
          : ''
      }.`;
    }
    const reasons: string[] = [];
    const preHireBlockers = ws.preHireGate?.blockers ?? [];
    if (preHireBlockers.length > 0) {
      reasons.push(
        `Clear pre-hire checks first: ${preHireBlockers
          .map((b) => b.replace(/^Conversion Gate:\s*/i, ''))
          .join('; ')}`,
      );
    } else if (ws.preHireGate && !ws.preHireGate.allClearForConversion) {
      reasons.push('Clear remaining pre-hire verification checks (CIBIL / Compliance / BGV).');
    }
    if (!ws.finalChecklist.allMandatoryGatesSatisfied) {
      const stageBlockers = ws.finalChecklist.blockers.slice(0, 3);
      reasons.push(
        stageBlockers.length > 0
          ? `Mandatory stages incomplete: ${stageBlockers.join(' ')}`
          : 'Complete all mandatory stages first.',
      );
    }
    if (!ws.finalChecklist.isFinalApproved) {
      reasons.push(
        'Record Final Onboarding Approval on the Overview tab before converting.',
      );
    }
    if (reasons.length === 0 && !canConvert) {
      reasons.push('Conversion is not available yet.');
    }
    return reasons.join(' ');
  })();

  const openConvertFlow = () => {
    if (ws?.finalChecklist.isConvertedToEmployee) {
      setActiveView('checklist');
      return;
    }
    if (ws?.preHireGate && !ws.preHireGate.allClearForConversion) {
      setActiveView('prehire');
      toast.message('Clear pre-hire checks before conversion', {
        description: convertBlockReason,
      });
      return;
    }
    setActiveView('checklist');
    if (!canConvert) {
      toast.message('Final approval required before conversion', {
        description: convertBlockReason,
      });
    }
  };

  const shell = (
      <div
        role="dialog"
        aria-label="HR Assignment Review"
        onClick={mode === 'overlay' ? (e) => e.stopPropagation() : undefined}
        className={cn(
          'flex flex-col bg-[var(--gob-bg-panel)]',
          mode === 'overlay'
            ? 'h-full w-full max-w-none border-l border-[var(--gob-border-gold)] shadow-2xl'
            : 'min-h-[75vh] overflow-hidden rounded-2xl border border-[var(--gob-border)]',
        )}
      >
        {/* Header — matches Assignment Review mockup */}
        <div className="space-y-3 border-b border-[var(--gob-border)] px-5 pt-4 pb-0">
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'inline' && !hideBack && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--gob-text-secondary)] hover:bg-[var(--gob-bg-card)] hover:text-[var(--gob-text-primary)]"
                aria-label="Back"
              >
                <ArrowLeft className="size-4" />
              </button>
            )}
            <h2 className="text-lg font-semibold tracking-tight text-[var(--gob-text-primary)]">
              HR Assignment Review
            </h2>
            {mode === 'overlay' && (
              <button
                type="button"
                onClick={onClose}
                className="ml-auto flex size-8 items-center justify-center rounded-lg text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] hover:text-[var(--gob-text-primary)]"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {ws && (
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="text-base font-semibold text-[var(--gob-text-primary)]">
                    {ws.candidateName}
                  </p>
                  <span
                    className={cn(
                      'rounded-md border px-2.5 py-0.5 text-[11px] font-semibold',
                      statusLabel === 'Submitted'
                        ? 'border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                        : 'border-[var(--gob-border)] bg-[var(--gob-bg-card)] text-[var(--gob-text-secondary)]',
                    )}
                  >
                    {statusLabel}
                  </span>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--gob-text-secondary)]">
                  <span>
                    Assignment ID:{' '}
                    <span className="font-medium text-[var(--gob-text-primary)]">
                      {ws.candidateCode}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    Pack: {ws.packName}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {mode === 'overlay' && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const blob = await globalOnboardingRuntimeApi.downloadHrPack(
                          ws.assignmentId,
                        );
                        const url = URL.createObjectURL(blob);
                        window.open(url, '_blank', 'noopener,noreferrer');
                      } catch (e) {
                        toast.error(
                          e instanceof Error ? e.message : 'Unable to generate HR Review Pack.',
                        );
                      }
                    }}
                    className="gob-btn-outline-gold inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
                  >
                    <Download className="size-3.5" />
                    HR Review Pack
                  </button>
                )}
                <button
                  type="button"
                  disabled={Boolean(ws?.finalChecklist.isConvertedToEmployee)}
                  onClick={openConvertFlow}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors',
                    canConvert
                      ? 'gob-btn-gold'
                      : 'border border-[var(--gob-border)] bg-[var(--gob-bg-card)] text-[var(--gob-text-muted)] hover:border-[var(--gob-border-gold)] hover:text-[var(--gob-text-secondary)]',
                  )}
                  title={canConvert ? 'Open conversion' : convertBlockReason}
                >
                  <UserCheck className="size-3.5" />
                  Convert to Employee
                </button>
              </div>
            </div>
          )}

          {/* Underline tabs — mockup style */}
          <div className="flex flex-wrap gap-x-1 gap-y-0">
            {(
              [
                { id: 'checklist' as const, label: 'Overview' },
                { id: 'prehire' as const, label: 'Pre-hire Checks' },
                { id: 'stages' as const, label: 'Stages & Submissions' },
                { id: 'documents' as const, label: 'Documents' },
                { id: 'quiz' as const, label: 'Quiz & Policies' },
                { id: 'audit' as const, label: 'Activity & Audit' },
              ] as const
            ).map((t) => {
              const active = activeView === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveView(t.id)}
                  className={cn(
                    '-mb-px border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors',
                    active
                      ? 'border-[var(--gob-gold)] text-[var(--gob-gold-light)]'
                      : 'border-transparent text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]',
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="gob-scrollbar flex-1 overflow-y-auto p-5">
          {workspaceQuery.isLoading || !ws || !assignmentId ? (
            <div className="py-12 text-center text-xs text-[var(--gob-text-secondary)]">
              Loading HR review workspace...
            </div>
          ) : activeView === 'prehire' ? (
            <PreHireVerificationDashboard
              assignmentId={assignmentId}
              workspace={ws}
              onSelectStage={openStage}
            />
          ) : activeView === 'quiz' ? (
            <InductionCompliancePanel
              assignmentId={assignmentId}
              workspace={ws}
              onSelectStage={openStage}
            />
          ) : activeView === 'documents' ? (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                Candidate & HR Documents
              </h3>
              {allDocuments.length === 0 ? (
                <p className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-6 text-center text-xs text-[var(--gob-text-secondary)]">
                  No documents uploaded on this assignment yet.
                </p>
              ) : (
                <div className="divide-y divide-[var(--gob-border)] overflow-hidden rounded-xl border border-[var(--gob-border)]">
                  {allDocuments.map(({ stageId, stageName, doc }) => (
                    <div
                      key={`${stageId}-${doc.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 bg-[var(--gob-bg-card)] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--gob-text-primary)]">
                          {doc.documentName || doc.fileName}
                        </p>
                        <p className="text-[10px] text-[var(--gob-text-muted)]">
                          {stageName} · {doc.side} · {doc.reviewStatus}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc({ stageId, doc })}
                          className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px]"
                        >
                          <Eye className="size-3.5" /> View
                        </button>
                        <button
                          type="button"
                          onClick={() => openStage(stageId)}
                          className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px]"
                        >
                          Open stage
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeView === 'stages' ? (
            <div className="space-y-4">
            <div
              ref={stageInspectorRef}
              className="grid scroll-mt-4 grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]"
            >
              {/* Stage List */}
              <div className="space-y-1.5">
                {ws.stages.map((st) => {
                  const active = st.stageId === activeStage?.stageId;
                  return (
                    <button
                      key={st.stageId}
                      type="button"
                      onClick={() => openStage(st.stageId)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs',
                        active
                          ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-text-primary)]'
                          : 'border-[var(--gob-border)] bg-[var(--gob-bg-card)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-strong)]',
                      )}
                    >
                      <StageIcon iconKey={st.iconKey} className="size-3.5 shrink-0 text-[var(--gob-gold)]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{st.stageName}</p>
                        <p className="text-[10px] text-[var(--gob-text-muted)]">
                          {st.stageOwner} · {st.stageStatus}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Stage Inspector */}
              {activeStage && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                          {activeStage.stageName}
                        </h3>
                        <p className="text-[11px] text-[var(--gob-text-muted)]">
                          Owner: {activeStage.stageOwner} ·{' '}
                          {activeStage.candidateVisible ? 'Candidate Visible' : 'Internal HR/Ops'} ·{' '}
                          {activeStage.isMandatory ? 'Mandatory' : 'Optional'}
                        </p>
                      </div>
                      <span className="rounded-md bg-[var(--gob-gold-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--gob-gold-light)]">
                        {activeStage.stageStatus}
                      </span>
                    </div>

                    {/* Submitted Form Values (Human-Readable Field Labels + Repeatable Tables) */}
                    {Object.keys(activeStage.formData ?? {}).length > 0 && (() => {
                      const labelMap = new Map<string, string>();
                      for (const f of activeStage.config.formFields ?? []) {
                        labelMap.set(f.code.toUpperCase(), f.label);
                      }
                      const entries = Object.entries(activeStage.formData ?? {});
                      const scalarEntries = entries.filter(([, v]) => !Array.isArray(v));
                      const arrayEntries = entries.filter(
                        ([, v]) => Array.isArray(v) && (v as unknown[]).length > 0,
                      ) as Array<[string, Array<Record<string, unknown>>]>;
                      const fmt = (v: unknown) =>
                        v === null || v === undefined || v === ''
                          ? '—'
                          : typeof v === 'boolean'
                            ? v
                              ? 'Yes'
                              : 'No'
                            : typeof v === 'object'
                              ? JSON.stringify(v)
                              : String(v);

                      return (
                        <div className="mt-3 space-y-3 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-3">
                          <p className="text-[11px] font-semibold text-[var(--gob-gold-light)]">
                            Submitted Form Data
                          </p>
                          {scalarEntries.length > 0 && (
                            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                              {scalarEntries.map(([k, v]) => (
                                <div key={k} className="rounded border border-[var(--gob-border)]/70 bg-[var(--gob-bg-card)] px-2.5 py-1.5">
                                  <span className="block text-[10px] uppercase tracking-wide text-[var(--gob-text-muted)]">
                                    {labelMap.get(k.toUpperCase()) ?? k.replace(/_/g, ' ')}
                                  </span>
                                  <span className="font-medium text-[var(--gob-text-primary)]">
                                    {fmt(v)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                          {arrayEntries.map(([secKey, rows]) => {
                            const secTitle =
                              activeStage.config.formSectionConfigs?.find(
                                (s) => s.key.toLowerCase() === secKey.toLowerCase(),
                              )?.title ?? secKey.replace(/_/g, ' ');
                            const cols = Array.from(
                              new Set(
                                rows.flatMap((r) =>
                                  r && typeof r === 'object' ? Object.keys(r) : [],
                                ),
                              ),
                            );
                            return (
                              <div key={secKey} className="space-y-1">
                                <p className="text-[11px] font-semibold text-[var(--gob-text-primary)]">
                                  {secTitle} ({rows.length})
                                </p>
                                <div className="overflow-x-auto rounded border border-[var(--gob-border)]">
                                  <table className="w-full text-left text-[11px]">
                                    <thead className="bg-[var(--gob-bg-card)] text-[10px] uppercase text-[var(--gob-text-muted)]">
                                      <tr>
                                        {cols.map((c) => (
                                          <th key={c} className="px-2 py-1.5 font-medium">
                                            {labelMap.get(c.toUpperCase()) ?? c.replace(/_/g, ' ')}
                                          </th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--gob-border)]">
                                      {rows.map((r, idx) => (
                                        <tr key={idx}>
                                          {cols.map((c) => (
                                            <td
                                              key={c}
                                              className="px-2 py-1.5 text-[var(--gob-text-primary)]"
                                            >
                                              {fmt(r?.[c])}
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}

                    {/* Inline Profile Photo & eSign Preview */}
                    {(photoPreviewUrl || activeStage.capabilityState.eSign?.signed) && (
                      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-3 text-xs">
                        {photoPreviewUrl && (
                          <div className="flex items-center gap-2.5">
                            <img
                              src={photoPreviewUrl}
                              alt="Candidate portrait"
                              className="size-14 rounded-lg border border-[var(--gob-border-gold)] object-cover"
                            />
                            <div>
                              <p className="font-semibold text-[var(--gob-gold-light)]">
                                Candidate Photo
                              </p>
                              <p className="text-[10px] text-[var(--gob-text-muted)]">
                                {activeStage.capabilityState.photo?.fileName ?? 'Uploaded'}
                              </p>
                            </div>
                          </div>
                        )}
                        {activeStage.capabilityState.eSign?.signed && (
                          <div className="flex items-center gap-2.5">
                            {activeStage.capabilityState.eSign.signatureData?.startsWith(
                              'data:image/',
                            ) && (
                              <img
                                src={activeStage.capabilityState.eSign.signatureData}
                                alt="Candidate eSign"
                                className="max-h-12 rounded border border-[var(--gob-border)] bg-white p-1"
                              />
                            )}
                            <div>
                              <p className="font-semibold text-emerald-300">
                                eSigned by {activeStage.capabilityState.eSign.signerName}
                              </p>
                              <p className="text-[10px] text-[var(--gob-text-muted)]">
                                {activeStage.capabilityState.eSign.signedAtUtc
                                  ? new Date(
                                      activeStage.capabilityState.eSign.signedAtUtc,
                                    ).toLocaleString()
                                  : ''}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Uploaded Documents Review + HR Evidence Upload */}
                    {(activeStage.documents.length > 0 ||
                      activeStage.config.documents.length > 0 ||
                      activeStage.config.capabilities?.verification?.enabled) && (
                      <div className="mt-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-semibold text-[var(--gob-gold-light)]">
                            Uploaded Documents ({activeStage.documents.length})
                          </p>
                          <div className="flex items-center gap-1.5">
                            {activeStage.config.documents.length > 0 && (
                              <select
                                value={hrUploadCode}
                                onChange={(e) => setHrUploadCode(e.target.value)}
                                className="gob-input h-7 rounded px-2 text-[11px]"
                              >
                                <option value="HR_EVIDENCE">HR Evidence / Approval</option>
                                {activeStage.config.documents.map((d) => (
                                  <option key={d.code} value={d.code}>
                                    {d.name}
                                  </option>
                                ))}
                              </select>
                            )}
                            <label className="gob-btn-outline-gold inline-flex h-7 cursor-pointer items-center gap-1 rounded px-2 text-[11px]">
                              <UploadCloud className="size-3" />
                              {uploadHrDocMut.isPending ? 'Uploading...' : 'Upload Evidence'}
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                                disabled={uploadHrDocMut.isPending}
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = '';
                                  if (!file) return;
                                  try {
                                    await uploadHrDocMut.mutateAsync({
                                      assignmentId,
                                      stageId: activeStage.stageId,
                                      documentCode: hrUploadCode,
                                      file,
                                    });
                                    toast.success('HR evidence document uploaded.');
                                  } catch (err) {
                                    toast.error(
                                      err instanceof Error ? err.message : 'Upload failed.',
                                    );
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>
                        {activeStage.documents.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 font-medium text-[var(--gob-text-primary)]">
                                <FileText className="size-3.5 text-[var(--gob-gold)]" />
                                {doc.documentName} ({doc.side}) — {doc.fileName}
                              </p>
                              <p className="text-[10px] text-[var(--gob-text-muted)]">
                                Status: {doc.reviewStatus}
                                {doc.uploadedByHr ? ' · Uploaded by HR' : ''}
                                {doc.documentNumber ? ` · No: ${doc.documentNumber}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewDoc({ stageId: activeStage.stageId, doc })
                                }
                                className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded px-2 text-[11px]"
                              >
                                <Eye className="size-3" /> Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDownloadDoc(doc.id, doc.fileName)}
                                className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded px-2 text-[11px]"
                              >
                                <Download className="size-3" /> Download
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void reviewDocMut.mutateAsync({
                                    assignmentId,
                                    stageId: activeStage.stageId,
                                    docSubmissionId: doc.id,
                                    action: 'Approve',
                                  })
                                }
                                className="rounded bg-emerald-500/20 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/30"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void reviewDocMut.mutateAsync({
                                    assignmentId,
                                    stageId: activeStage.stageId,
                                    docSubmissionId: doc.id,
                                    action: 'RequestCorrection',
                                    correctionRemarks:
                                      remarks.trim() || 'Please re-upload a clearer copy.',
                                  })
                                }
                                className="rounded bg-amber-500/20 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/30"
                              >
                                Request Fix
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Quiz Attempts & HR Override Controls */}
                    {(activeStage.quizAttempts.length > 0 ||
                      activeStage.config.capabilities?.quiz?.enabled) && (
                      <div className="mt-3 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-3 text-xs space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-[var(--gob-gold-light)]">
                            Quiz Attempts ({activeStage.quizAttempts.length})
                            {activeStage.capabilityState.quizOverride?.extraAttemptsGranted
                              ? ` · +${activeStage.capabilityState.quizOverride.extraAttemptsGranted} extra granted`
                              : ''}
                          </p>
                          {activeStage.config.capabilities?.quiz?.allowHrOverride !== false && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={quizOverrideMut.isPending}
                                onClick={async () => {
                                  try {
                                    await quizOverrideMut.mutateAsync({
                                      assignmentId,
                                      stageId: activeStage.stageId,
                                      action: 'RetryGranted',
                                      extraAttempts: 2,
                                      remarks: remarks.trim() || 'Granted 2 additional quiz attempts',
                                    });
                                    toast.success('Granted +2 extra quiz attempts.');
                                  } catch (e) {
                                    toast.error(e instanceof Error ? e.message : 'Override failed.');
                                  }
                                }}
                                className="gob-btn-outline-gold h-7 rounded px-2 text-[11px]"
                              >
                                +2 Retries
                              </button>
                              <button
                                type="button"
                                disabled={quizOverrideMut.isPending}
                                onClick={async () => {
                                  try {
                                    await quizOverrideMut.mutateAsync({
                                      assignmentId,
                                      stageId: activeStage.stageId,
                                      action: 'Approved',
                                      remarks: remarks.trim() || 'HR approved quiz step override',
                                    });
                                    toast.success('Quiz step approved via HR override.');
                                  } catch (e) {
                                    toast.error(e instanceof Error ? e.message : 'Override failed.');
                                  }
                                }}
                                className="rounded bg-emerald-500/20 px-2 py-1 text-[11px] text-emerald-300"
                              >
                                HR Approve Quiz
                              </button>
                            </div>
                          )}
                        </div>
                        {activeStage.quizAttempts.length > 0 && (
                          <div className="space-y-1">
                            {activeStage.quizAttempts.map((a) => (
                              <p key={a.id} className="text-[11px] text-[var(--gob-text-secondary)]">
                                Attempt #{a.attemptNumber}: {a.scorePercent}% ({a.correctCount}/
                                {a.totalQuestions}) —{' '}
                                <span className={a.passed ? 'text-emerald-300' : 'text-red-300'}>
                                  {a.isHrOverride ? 'HR OVERRIDE PASS' : a.passed ? 'PASSED' : 'FAILED'}
                                </span>
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Internal / Operations Tasks Execution */}
                    {activeStage.config.capabilities?.tasks?.enabled &&
                      (activeStage.config.capabilities.tasks.tasks?.length ?? 0) > 0 && (
                        <div className="mt-3 space-y-2">
                          <p className="text-[11px] font-semibold text-[var(--gob-gold-light)]">
                            Stage Tasks
                          </p>
                          {activeStage.config.capabilities.tasks.tasks.map((t) => {
                            const ts = activeStage.capabilityState.tasks.find(
                              (x) => x.taskId === t.id,
                            );
                            const done = ts?.status === 'Completed';
                            return (
                              <div
                                key={t.id}
                                className="flex items-center justify-between rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-2 text-xs"
                              >
                                <div>
                                  <p className="font-medium text-[var(--gob-text-primary)]">
                                    {t.title}
                                  </p>
                                  <p className="text-[10px] text-[var(--gob-text-muted)]">
                                    Owner: {t.ownerRole} · {ts?.status ?? 'Pending'}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateTaskMut.mutateAsync({
                                      assignmentId,
                                      stageId: activeStage.stageId,
                                      taskId: t.id,
                                      status: done ? 'Pending' : 'Completed',
                                    })
                                  }
                                  className={
                                    done
                                      ? 'rounded bg-emerald-500/20 px-2.5 py-1 text-[11px] text-emerald-300'
                                      : 'gob-btn-outline-gold h-7 rounded px-2.5 text-[11px]'
                                  }
                                >
                                  {done ? 'Completed ✓' : 'Mark Completed'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                    {/* Verification Checks Execution */}
                    {activeStage.config.capabilities?.verification?.enabled &&
                      (activeStage.config.capabilities.verification.checks?.length ?? 0) > 0 && (
                        <div className="mt-3 space-y-2">
                          <p className="text-[11px] font-semibold text-[var(--gob-gold-light)]">
                            Verification Checks ({activeStage.config.capabilities.verification.providerName})
                          </p>
                          {activeStage.config.capabilities.verification.checks.map((chk) => {
                            const cs = activeStage.capabilityState.verification?.checks.find(
                              (x) => x.checkId === chk.id,
                            );
                            const scoreVal = verScores[chk.id] ?? cs?.scoreOrValue ?? '';
                            const isCibilCheck =
                              activeStage.stageCode.toUpperCase().includes('CIBIL') ||
                              activeStage.stageCode.toUpperCase().includes('CREDIT') ||
                              chk.code?.toUpperCase().includes('CIBIL') ||
                              chk.name.toUpperCase().includes('CIBIL');
                            const threshold =
                              cs?.clearScoreThreshold ??
                              activeStage.config.capabilities?.verification?.cibilRuleEngine
                                ?.clearScoreThreshold ??
                              chk.autoClearMinScore ??
                              null;
                            return (
                              <div
                                key={chk.id}
                                className="space-y-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-2 text-xs"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-[180px] flex-1">
                                    <p className="font-medium text-[var(--gob-text-primary)]">
                                      {chk.name
                                        .replace(
                                          /\s*\((?:[^)]*(?:>=|≤|<=|≥|md\s*exception|rule\s*engine|threshold)[^)]*)\)\s*$/i,
                                          '',
                                        )
                                        .trim() || chk.name}
                                    </p>
                                    <p className="text-[10px] text-[var(--gob-text-muted)]">
                                      {(() => {
                                        const st = cs?.status ?? 'Pending';
                                        const score = cs?.scoreOrValue?.trim();
                                        const thr =
                                          threshold ??
                                          cs?.clearScoreThreshold ??
                                          chk.autoClearMinScore ??
                                          null;
                                        const scoreNum = score ? Number(score) : NaN;
                                        if (st === 'Cleared' && score && thr != null) {
                                          return `Passed · ${score} ≥ ${thr}`;
                                        }
                                        if (st === 'Cleared' && score) return `Passed · Score ${score}`;
                                        if (st === 'Cleared') return 'Passed';
                                        if (st === 'Exception') {
                                          return score
                                            ? `MD Exception · Score ${score}`
                                            : 'MD Exception approved';
                                        }
                                        if (score && thr != null && Number.isFinite(scoreNum)) {
                                          return scoreNum >= thr
                                            ? `Eligible · ${score} ≥ ${thr}`
                                            : `Review · ${score} < ${thr}`;
                                        }
                                        return `Status: ${st}${score ? ` · Score: ${score}` : ''}${
                                          cs?.evidenceNotes ? ` · ${cs.evidenceNotes}` : ''
                                        }`;
                                      })()}
                                    </p>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {(chk.autoClearMinScore != null || isCibilCheck) && (
                                      <input
                                        type="number"
                                        value={scoreVal}
                                        onChange={(e) =>
                                          setVerScores((prev) => ({
                                            ...prev,
                                            [chk.id]: e.target.value,
                                          }))
                                        }
                                        placeholder={
                                          threshold != null ? `Score (>=${threshold})` : 'Score'
                                        }
                                        className="gob-input h-7 w-28 rounded px-2 text-[11px]"
                                      />
                                    )}
                                    {(chk.autoClearMinScore != null || isCibilCheck) && (
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          try {
                                            await updateVerMut.mutateAsync({
                                              assignmentId,
                                              stageId: activeStage.stageId,
                                              checkId: chk.id,
                                              status: 'Auto',
                                              scoreOrValue: scoreVal || undefined,
                                              evidenceNotes: remarks.trim() || undefined,
                                            });
                                            toast.success('Score evaluated.');
                                          } catch (e) {
                                            toast.error(e instanceof Error ? e.message : 'Failed.');
                                          }
                                        }}
                                        className="gob-btn-outline-gold h-7 rounded px-2 text-[11px]"
                                      >
                                        Auto-Evaluate
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        try {
                                          await updateVerMut.mutateAsync({
                                            assignmentId,
                                            stageId: activeStage.stageId,
                                            checkId: chk.id,
                                            status: 'Cleared',
                                            scoreOrValue: scoreVal || undefined,
                                            evidenceNotes: remarks.trim() || undefined,
                                          });
                                          toast.success('Check marked Cleared.');
                                        } catch (e) {
                                          toast.error(e instanceof Error ? e.message : 'Failed.');
                                        }
                                      }}
                                      className="rounded bg-emerald-500/20 px-2 py-1 text-[11px] text-emerald-300"
                                    >
                                      Clear
                                    </button>
                                    {isCibilCheck && (
                                      <button
                                        type="button"
                                        disabled={requestCibilMut.isPending}
                                        onClick={() => {
                                          const resend = Boolean(
                                            cs?.requestStatus && cs.requestStatus !== 'NotRequested',
                                          );
                                          void requestCibilMut
                                            .mutateAsync({
                                              assignmentId,
                                              stageId: activeStage.stageId,
                                              resend,
                                            })
                                            .then(() =>
                                              toast.success(
                                                resend
                                                  ? 'CIBIL request resent.'
                                                  : 'CIBIL request sent to candidate.',
                                              ),
                                            )
                                            .catch((e) =>
                                              toast.error(
                                                e instanceof Error ? e.message : 'Request failed.',
                                              ),
                                            );
                                        }}
                                        className="gob-btn-outline-gold h-7 rounded px-2 text-[11px] disabled:opacity-50"
                                      >
                                        {cs?.requestStatus && cs.requestStatus !== 'NotRequested'
                                          ? 'Resend CIBIL Request'
                                          : 'Request CIBIL Report'}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setCibilExceptionCheckId(chk.id)}
                                      className="rounded bg-amber-500/20 px-2 py-1 text-[11px] text-amber-300"
                                    >
                                      {cs?.exceptionStatus &&
                                      cs.exceptionStatus !== 'ExceptionNotRequested'
                                        ? 'View / Update Exception'
                                        : 'MD Exception'}
                                    </button>
                                    {isCibilCheck &&
                                      (cs?.exceptionStatus === 'ExceptionSubmitted' ||
                                        cs?.exceptionStatus === 'AwaitingApprovalVerification') && (
                                        <>
                                          <button
                                            type="button"
                                            disabled={verifyCibilMut.isPending}
                                            onClick={() =>
                                              void verifyCibilMut
                                                .mutateAsync({
                                                  assignmentId,
                                                  stageId: activeStage.stageId,
                                                  checkId: chk.id,
                                                  decision: 'Approved',
                                                  reviewerRemarks: remarks.trim() || undefined,
                                                })
                                                .then(() =>
                                                  toast.success('Exception approved – Cleared.'),
                                                )
                                                .catch((e) =>
                                                  toast.error(
                                                    e instanceof Error ? e.message : 'Verify failed.',
                                                  ),
                                                )
                                            }
                                            className="rounded bg-emerald-500/20 px-2 py-1 text-[11px] text-emerald-300 disabled:opacity-50"
                                          >
                                            Verify Approve
                                          </button>
                                          <button
                                            type="button"
                                            disabled={verifyCibilMut.isPending}
                                            onClick={() =>
                                              void verifyCibilMut
                                                .mutateAsync({
                                                  assignmentId,
                                                  stageId: activeStage.stageId,
                                                  checkId: chk.id,
                                                  decision: 'Rejected',
                                                  reviewerRemarks: remarks.trim() || undefined,
                                                })
                                                .then(() => toast.success('Exception rejected.'))
                                                .catch((e) =>
                                                  toast.error(
                                                    e instanceof Error ? e.message : 'Verify failed.',
                                                  ),
                                                )
                                            }
                                            className="rounded bg-red-500/20 px-2 py-1 text-[11px] text-red-300 disabled:opacity-50"
                                          >
                                            Verify Reject
                                          </button>
                                        </>
                                      )}
                                  </div>
                                </div>
                                {isCibilCheck && (
                                  <div className="grid grid-cols-2 gap-1.5 rounded-md border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2 text-[10px] sm:grid-cols-4">
                                    <div>
                                      <p className="text-[var(--gob-text-muted)]">Eligibility</p>
                                      <p className="font-semibold text-[var(--gob-text-primary)]">
                                        {cs?.eligibilityStatus || '—'}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-[var(--gob-text-muted)]">Extraction</p>
                                      <p className="font-semibold text-[var(--gob-text-primary)]">
                                        {cs?.extractionStatus || '—'}
                                        {cs?.extractionConfidence != null
                                          ? ` (${Math.round(cs.extractionConfidence * 100)}%)`
                                          : ''}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-[var(--gob-text-muted)]">Bureau / Ref</p>
                                      <p className="font-semibold text-[var(--gob-text-primary)]">
                                        {cs?.bureauName || '—'}
                                        {cs?.reportReference ? ` · ${cs.reportReference}` : ''}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-[var(--gob-text-muted)]">Rule / Exception</p>
                                      <p className="font-semibold text-[var(--gob-text-primary)]">
                                        {cs?.appliedRuleVersion != null
                                          ? `v${cs.appliedRuleVersion}`
                                          : '—'}
                                        {cs?.exceptionStatus ? ` · ${cs.exceptionStatus}` : ''}
                                      </p>
                                    </div>
                                    {cs?.exceptionReason && (
                                      <div className="col-span-2 sm:col-span-4">
                                        <p className="text-[var(--gob-text-muted)]">Exception Reason</p>
                                        <p className="text-[var(--gob-text-primary)]">
                                          {cs.exceptionReason}
                                        </p>
                                      </div>
                                    )}
                                    {cs?.extractionRemarks && (
                                      <div className="col-span-2 sm:col-span-4">
                                        <p className="text-[var(--gob-text-muted)]">Extraction Notes</p>
                                        <p className="text-[var(--gob-text-primary)]">
                                          {cs.extractionRemarks}
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {((activeStage.config.capabilities.verification.screeningKinds?.length ??
                            0) > 0 ||
                            activeStage.config.capabilities.verification.providerType === 'API' ||
                            activeStage.stageCode.toUpperCase().includes('COMPLIANCE') ||
                            activeStage.stageCode.toUpperCase().includes('BACKGROUND')) && (
                            <SurepassScreeningPanel
                              assignmentId={assignmentId}
                              stage={activeStage}
                              candidateName={ws.candidateName}
                              defaultFatherName={
                                typeof activeStage.formData?.FATHER_NAME === 'string'
                                  ? activeStage.formData.FATHER_NAME
                                  : typeof ws.stages.find((s) =>
                                        s.stageCode.toUpperCase().includes('CANDIDATE_REGISTRATION'),
                                      )?.formData?.FATHER_NAME === 'string'
                                    ? String(
                                        ws.stages.find((s) =>
                                          s.stageCode
                                            .toUpperCase()
                                            .includes('CANDIDATE_REGISTRATION'),
                                        )?.formData?.FATHER_NAME,
                                      )
                                    : ''
                              }
                            />
                          )}
                        </div>
                      )}

                    {/* HR Review Action Panel */}
                    <div className="mt-4 space-y-2 border-t border-[var(--gob-border)] pt-3">
                      <input
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Candidate-facing correction remarks or exception reason..."
                        className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                      />
                      <input
                        value={internalNotes}
                        onChange={(e) => setInternalNotes(e.target.value)}
                        placeholder="Internal HR notes (never shown to candidate)..."
                        className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={reviewStageMut.isPending}
                          onClick={() => void handleStageReview('Approve')}
                          className="gob-btn-gold h-8 rounded-lg px-3 text-xs font-semibold"
                        >
                          Approve / Complete Stage
                        </button>
                        <button
                          type="button"
                          disabled={reviewStageMut.isPending}
                          onClick={() => void handleStageReview('RequestCorrection')}
                          className="gob-btn-outline-gold h-8 rounded-lg px-3 text-xs font-medium"
                        >
                          Request Correction
                        </button>
                        <button
                          type="button"
                          disabled={reviewStageMut.isPending}
                          onClick={() => void handleStageReview('OverrideException', true)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-medium text-amber-300"
                        >
                          <ShieldAlert className="size-3.5" /> Exception Override
                        </button>
                        {!activeStage.candidateVisible && (
                          <button
                            type="button"
                            disabled={reviewStageMut.isPending}
                            onClick={() => void handleStageReview('CompleteInternal')}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 text-xs font-medium text-sky-300"
                          >
                            <ClipboardCheck className="size-3.5" /> Complete Internal
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            </div>
          ) : activeView === 'checklist' ? (
            <div className="space-y-4">
              {ws.preHireGate && (
                <div
                  className={cn(
                    'rounded-xl border p-4',
                    ws.preHireGate.allClearForApproval
                      ? 'border-emerald-500/35 bg-emerald-500/10'
                      : 'border-amber-500/35 bg-amber-500/10',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                        Pre-hire Gate ({ws.preHireGate.countryCode})
                      </h3>
                      <p className="text-[11px] text-[var(--gob-text-secondary)]">
                        {ws.preHireGate.allClearForApproval
                          ? 'CIBIL / Compliance / BGV satisfied for Final Approval & conversion.'
                          : 'Clear or Exception (with MD evidence) required before Final Approval.'}
                      </p>
                    </div>
                    <span
                      className={
                        ws.preHireGate.allClearForApproval
                          ? 'rounded-md bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-300'
                          : 'rounded-md bg-amber-500/20 px-2.5 py-1 text-xs font-medium text-amber-300'
                      }
                    >
                      {ws.preHireGate.allClearForApproval
                        ? 'Ready'
                        : `${ws.preHireGate.blockers.length} Blocker(s)`}
                    </span>
                  </div>
                  {(ws.preHireGate.blockers.length > 0 || ws.preHireGate.checks.length > 0) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {ws.preHireGate.checks.map((c) => (
                        <span
                          key={c.checkKey}
                          className="rounded-full border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-2.5 py-1 text-[11px] text-[var(--gob-text-secondary)]"
                        >
                          {c.label}: {c.status}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {/* Dynamic Final Checklist Summary */}
              <div className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                      Dynamic Final Checklist
                    </h3>
                    <p className="text-xs text-[var(--gob-text-secondary)]">
                      Mandatory gates satisfied: {ws.finalChecklist.mandatoryCompletedCount} /{' '}
                      {ws.finalChecklist.mandatoryStagesCount} (Optional stages:{' '}
                      {ws.finalChecklist.optionalStagesCount} — never block completion)
                    </p>
                  </div>
                  <span
                    className={
                      ws.finalChecklist.allMandatoryGatesSatisfied
                        ? 'rounded-md bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-300'
                        : 'rounded-md bg-amber-500/20 px-2.5 py-1 text-xs font-medium text-amber-300'
                    }
                  >
                    {ws.finalChecklist.allMandatoryGatesSatisfied
                      ? 'Ready for Final Approval'
                      : `${ws.finalChecklist.blockers.length} Blocker(s)`}
                  </span>
                </div>

                {ws.finalChecklist.blockers.length > 0 && (
                  <div className="mt-3 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="size-4" /> Blocking Mandatory Stages
                    </p>
                    <ul className="mt-1 list-disc pl-5 space-y-0.5">
                      {ws.finalChecklist.blockers.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-3 divide-y divide-[var(--gob-border)] rounded-lg border border-[var(--gob-border)]">
                  {ws.finalChecklist.items.map((item) => (
                    <div
                      key={item.stageId}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[var(--gob-text-primary)]">
                          {item.stageName}{' '}
                          <span className="text-[10px] text-[var(--gob-text-muted)]">
                            ({item.isMandatory ? 'Mandatory' : 'Optional'} · {item.stageOwner})
                          </span>
                        </p>
                        <p className="text-[10px] text-[var(--gob-text-muted)]">
                          {item.statusReason}
                        </p>
                      </div>
                      <span
                        className={
                          item.passed
                            ? 'text-emerald-300'
                            : 'text-amber-300'
                        }
                      >
                        {item.passed ? 'Passed ✓' : item.stageStatus}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Final Approval Button */}
                {!ws.finalChecklist.isFinalApproved ? (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <input
                      value={finalNotes}
                      onChange={(e) => setFinalNotes(e.target.value)}
                      placeholder="Final HR review notes..."
                      className="gob-input h-9 flex-1 rounded-lg px-3 text-xs"
                    />
                    <button
                      type="button"
                      disabled={
                        !ws.finalChecklist.allMandatoryGatesSatisfied ||
                        (ws.preHireGate != null && !ws.preHireGate.allClearForApproval) ||
                        finalApproveMut.isPending
                      }
                      onClick={() => void handleFinalApprove()}
                      className="gob-btn-gold h-9 rounded-lg px-4 text-xs font-semibold disabled:opacity-40"
                      title={
                        ws.preHireGate != null && !ws.preHireGate.allClearForApproval
                          ? 'Clear pre-hire CIBIL / Compliance / BGV checks first'
                          : undefined
                      }
                    >
                      Approve Final Onboarding
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
                    <CheckCircle2 className="size-4" />
                    Final onboarding approved by {ws.finalChecklist.finalApprovedByName} on{' '}
                    {ws.finalChecklist.finalApprovedAtUtc
                      ? new Date(ws.finalChecklist.finalApprovedAtUtc).toLocaleString()
                      : ''}
                  </div>
                )}
              </div>

              {/* Convert to employee — same core fields as legacy convert dialog */}
              <div className="rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-4">
                <div className="flex items-center gap-2">
                  <UserCheck className="size-4 text-[var(--gob-gold)]" />
                  <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                    Convert to employee
                  </h3>
                </div>
                <p className="mt-1 text-[11px] text-[var(--gob-text-muted)]">
                  {ws.candidateName}
                  {ws.candidateEmail ? ` · ${ws.candidateEmail}` : ''}
                </p>

                {ws.finalChecklist.isConvertedToEmployee ? (
                  <div className="mt-3 space-y-3">
                    <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 p-3 text-xs text-emerald-200">
                      Converted to HRMS Employee{' '}
                      <strong>{ws.finalChecklist.convertedEmployeeCode}</strong> on{' '}
                      {ws.finalChecklist.convertedAtUtc
                        ? new Date(ws.finalChecklist.convertedAtUtc).toLocaleString()
                        : ''}
                      .
                    </div>
                    {ws.finalChecklist.convertedEmployeeId && (
                      <OnboardingAssetsPanel
                        employeeId={ws.finalChecklist.convertedEmployeeId}
                        employeeCode={ws.finalChecklist.convertedEmployeeCode}
                        employeePublicId={ws.finalChecklist.convertedEmployeePublicId}
                      />
                    )}
                  </div>
                ) : !ws.finalChecklist.isEligibleForEmployeeConversion ? (
                  <div className="mt-2 space-y-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100/95">
                    <p className="font-semibold text-amber-200">
                      Conversion locked — candidate stage completion alone is not enough.
                    </p>
                    <p className="text-[11px] leading-relaxed text-amber-100/85">
                      {convertBlockReason}
                    </p>
                    {ws.preHireGate && !ws.preHireGate.allClearForConversion && (
                      <button
                        type="button"
                        onClick={() => setActiveView('prehire')}
                        className="text-[11px] font-semibold text-[var(--gob-gold-light)] underline-offset-2 hover:underline"
                      >
                        Open Pre-hire Checks
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-[var(--gob-text-muted)] sm:col-span-2">
                      Employee code (optional)
                      <input
                        value={empCode}
                        onChange={(e) => setEmpCode(e.target.value)}
                        placeholder="e.g. EMP083"
                        className="gob-input h-8 rounded-lg px-2.5 text-xs font-normal normal-case tracking-normal"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-[var(--gob-text-muted)]">
                      Company
                      <select
                        value={orgId}
                        onChange={(e) => setOrgId(e.target.value)}
                        className="gob-input h-8 rounded-lg px-2.5 text-xs font-normal normal-case tracking-normal"
                      >
                        <option value="">Select company...</option>
                        {(catalog?.organizations ?? []).map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-[var(--gob-text-muted)]">
                      Department
                      <select
                        value={deptId}
                        onChange={(e) => setDeptId(e.target.value)}
                        className="gob-input h-8 rounded-lg px-2.5 text-xs font-normal normal-case tracking-normal"
                      >
                        <option value="">Select department...</option>
                        {(catalog?.departments ?? []).map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-[var(--gob-text-muted)]">
                      Designation
                      <select
                        value={desigId}
                        onChange={(e) => setDesigId(e.target.value)}
                        className="gob-input h-8 rounded-lg px-2.5 text-xs font-normal normal-case tracking-normal"
                      >
                        <option value="">Select designation...</option>
                        {(catalog?.designations ?? []).map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-[var(--gob-text-muted)]">
                      Shift
                      <select
                        value={shiftId}
                        onChange={(e) => setShiftId(e.target.value)}
                        className="gob-input h-8 rounded-lg px-2.5 text-xs font-normal normal-case tracking-normal"
                      >
                        <option value="">Select shift...</option>
                        {(catalog?.shifts ?? []).map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-[var(--gob-text-muted)]">
                      Join date
                      <input
                        type="date"
                        value={joinDate}
                        onChange={(e) => setJoinDate(e.target.value)}
                        className="gob-input h-8 rounded-lg px-2.5 text-xs font-normal normal-case tracking-normal"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-[var(--gob-text-muted)]">
                      Work email (optional)
                      <input
                        value={workEmail}
                        onChange={(e) => setWorkEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="gob-input h-8 rounded-lg px-2.5 text-xs font-normal normal-case tracking-normal"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-[var(--gob-text-muted)] sm:col-span-2">
                      Reporting manager
                      <select
                        value={managerId}
                        onChange={(e) => setManagerId(e.target.value)}
                        className="gob-input h-8 rounded-lg px-2.5 text-xs font-normal normal-case tracking-normal"
                      >
                        <option value="">Select reporting manager...</option>
                        {(catalog?.reportingManagers ?? []).map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} {m.subtitle ? `(${m.subtitle})` : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-[var(--gob-text-muted)] sm:col-span-2">
                      Branch / Location (optional)
                      <select
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                        className="gob-input h-8 rounded-lg px-2.5 text-xs font-normal normal-case tracking-normal"
                      >
                        <option value="">Select branch...</option>
                        {(catalog?.branches ?? []).map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--gob-text-secondary)] sm:col-span-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={createLogin}
                          onChange={(e) => setCreateLogin(e.target.checked)}
                          className="accent-[var(--gob-gold)]"
                        />
                        Create Login
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={sendCredentialsEmail}
                          disabled={!createLogin}
                          onChange={(e) => setSendCredentialsEmail(e.target.checked)}
                          className="accent-[var(--gob-gold)]"
                        />
                        Email Credentials
                      </label>
                    </div>
                    <button
                      type="button"
                      disabled={
                        convertMut.isPending ||
                        (ws.preHireGate != null && !ws.preHireGate.allClearForConversion)
                      }
                      onClick={() => void handleConvert()}
                      className="gob-btn-gold h-8 rounded-lg px-4 text-xs font-semibold disabled:opacity-40 sm:col-span-2"
                      title={
                        ws.preHireGate != null && !ws.preHireGate.allClearForConversion
                          ? 'Pre-hire CIBIL / Compliance / BGV must be Cleared or Exception first'
                          : undefined
                      }
                    >
                      {convertMut.isPending ? 'Creating employee...' : 'Create employee'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {ws.auditTrail.map((a) => (
                <div
                  key={a.id}
                  className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--gob-gold-light)]">{a.action}</span>
                    <span className="text-[10px] text-[var(--gob-text-muted)]">
                      {new Date(a.createdDate).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[var(--gob-text-secondary)]">{a.summary}</p>
                  {a.actorName && (
                    <p className="text-[10px] text-[var(--gob-text-muted)]">By: {a.actorName}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {previewDoc && (
          <DocumentPreviewModal
            open={Boolean(previewDoc)}
            fileName={previewDoc.doc.fileName}
            contentType={previewDoc.doc.contentType}
            fetchBlob={() =>
              globalOnboardingRuntimeApi.downloadDocumentForHr(
                assignmentId,
                previewDoc.stageId,
                previewDoc.doc.id,
              )
            }
            onClose={() => setPreviewDoc(null)}
          />
        )}
        {ws && activeStage && cibilExceptionCheckId && (
          <CibilMdExceptionModal
            open={Boolean(cibilExceptionCheckId)}
            onClose={() => setCibilExceptionCheckId(null)}
            assignmentId={assignmentId}
            stageId={activeStage.stageId}
            checkId={cibilExceptionCheckId}
            exceptionSource={
              activeStage.stageCode ||
              activeStage.capabilityState.verification?.checks.find(
                (c) => c.checkId === cibilExceptionCheckId,
              )?.checkCode ||
              activeStage.config.capabilities?.verification?.checks.find(
                (c) => c.id === cibilExceptionCheckId,
              )?.code
            }
            candidateName={ws.candidateName}
            candidateCode={ws.candidateCode}
            jobTitle={ws.position}
            department={ws.department}
            score={
              verScores[cibilExceptionCheckId] ||
              activeStage.capabilityState.verification?.checks.find(
                (c) => c.checkId === cibilExceptionCheckId,
              )?.scoreOrValue
            }
            threshold={
              activeStage.capabilityState.verification?.checks.find(
                (c) => c.checkId === cibilExceptionCheckId,
              )?.clearScoreThreshold ??
              activeStage.config.capabilities?.verification?.cibilRuleEngine?.clearScoreThreshold ??
              null
            }
            eligibilityStatus={
              activeStage.capabilityState.verification?.checks.find(
                (c) => c.checkId === cibilExceptionCheckId,
              )?.eligibilityStatus || 'REVIEW REQUIRED'
            }
            appliedRuleVersion={
              activeStage.capabilityState.verification?.checks.find(
                (c) => c.checkId === cibilExceptionCheckId,
              )?.appliedRuleVersion
            }
          />
        )}
      </div>
  );

  if (mode === 'inline') return shell;

  return createPortal(
    <div
      className="gob-theme fixed inset-0 z-[1050] flex justify-end bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      {shell}
    </div>,
    document.body,
  );
}
