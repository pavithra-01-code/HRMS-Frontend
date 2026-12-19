import { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  Lock,
  Save,
} from 'lucide-react';

import { globalOnboardingPortalApi } from '../../services/globalOnboarding.runtime.api';
import type {
  GobPortalDocumentSubmission,
  GobPortalSession,
  GobPortalStageDetail,
} from '../../types/runtime.types';
import type { GobDocumentRequirement, GobFormSectionConfig } from '../../types/stageConfiguration.types';
import { CandidateCapabilitiesRuntime } from '../../components/portal/CandidateCapabilitiesRuntime';
import { CandidateReviewRenderer } from './CandidateReviewRenderer';
import { CorrectionBanner } from './CorrectionBanner';
import { DynamicDocumentRenderer } from './DynamicDocumentRenderer';
import { DynamicFormRenderer } from './DynamicFormRenderer';
import { SaveProgressIndicator } from './SaveProgressIndicator';
import { StageHeader } from './StageHeader';

function classifyRegistrationDoc(req: GobDocumentRequirement): 'education' | 'experience' | 'other' {
  const category = (req.category || '').toLowerCase();
  const code = (req.code || '').toLowerCase();
  const name = (req.name || '').toLowerCase();
  if (
    category.includes('education') ||
    code.includes('education') ||
    code.includes('degree') ||
    code.includes('mark_sheet') ||
    code.includes('marksheet') ||
    name.includes('education') ||
    name.includes('degree') ||
    name.includes('mark sheet')
  ) {
    return 'education';
  }
  if (
    category.includes('employment') ||
    category.includes('experience') ||
    code.includes('experience') ||
    code.includes('relieving') ||
    code.includes('payslip') ||
    name.includes('experience') ||
    name.includes('relieving') ||
    name.includes('payslip')
  ) {
    return 'experience';
  }
  return 'other';
}

function isExperienceSection(section: GobFormSectionConfig | null): boolean {
  if (!section) return false;
  const key = (section.key || '').toLowerCase();
  const title = (section.title || '').toLowerCase();
  return (
    key.includes('work_experience') ||
    key.includes('employment') ||
    title === 'experience' ||
    title.includes('work experience') ||
    title.includes('employment')
  );
}

interface DynamicStageRendererProps {
  token: string;
  session: GobPortalSession;
  stage: GobPortalStageDetail;
  stageDescription?: string | null;
  formData: Record<string, unknown>;
  photoPreviewUrl?: string | null;
  saving: boolean;
  dirty: boolean;
  submitting: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onFormChange: (next: Record<string, unknown>) => void;
  onSaveDraft: () => Promise<void>;
  onSubmitStage: () => Promise<void>;
  onUploadDocument: (params: {
    documentCode: string;
    side: string;
    file: File;
    documentNumber?: string;
    issueDate?: string;
    expiryDate?: string;
  }) => Promise<void>;
  onDownloadDocument: (doc: GobPortalDocumentSubmission) => Promise<void>;
  onDeleteDocument: (doc: GobPortalDocumentSubmission) => Promise<void>;
  onUploadPhoto: (file: File) => Promise<void>;
  onCapabilityStageUpdated: (updated: GobPortalStageDetail) => void;
  onNavigatePrev: () => void;
  onNavigateStage: (stageId: string) => void;
  onFinalSubmit: (payload: {
    declarationAcceptedName: string;
    declarationConfirmed: boolean;
  }) => Promise<void>;
}

export function DynamicStageRenderer({
  token,
  session,
  stage,
  stageDescription,
  formData,
  photoPreviewUrl,
  saving,
  dirty,
  submitting,
  hasPrev,
  hasNext,
  onFormChange,
  onSaveDraft,
  onSubmitStage,
  onUploadDocument,
  onDownloadDocument,
  onDeleteDocument,
  onUploadPhoto,
  onCapabilityStageUpdated,
  onNavigatePrev,
  onNavigateStage,
  onFinalSubmit,
}: DynamicStageRendererProps) {
  const stageCodeUpper = stage.stageCode.toUpperCase();
  const stageTypeLower = stage.stageType.toLowerCase();
  const stageNameLower = stage.stageName.toLowerCase();
  // Package final UI: FINAL_* codes, Acknowledgement / Final Checklist, or last candidate stage.
  const isFinalReviewStage =
    !hasNext ||
    stageCodeUpper.includes('FINAL') ||
    stageCodeUpper.includes('ACKNOWLEDG') ||
    stageTypeLower === 'review' ||
    stageTypeLower.includes('final checklist') ||
    stageTypeLower.includes('checklist') ||
    stageNameLower.includes('acknowledgement');

  const isCompletedOrApproved =
    stage.stageStatus === 'Completed' || stage.stageStatus === 'Approved';
  const isEditable = !stage.isLocked && !isCompletedOrApproved;

  const hasFormFields = stage.formFields.length > 0;
  const inlinePhotoEnabled = Boolean(
    hasFormFields && stage.sanitizedCapabilities?.photo?.enabled,
  );
  const [activeFormSection, setActiveFormSection] = useState<GobFormSectionConfig | null>(null);
  const handleActiveSectionChange = useCallback((section: GobFormSectionConfig | null) => {
    setActiveFormSection(section);
  }, []);

  const isFresher = Boolean(
    formData.IS_FRESHER === true || formData.IS_FRESHER === 'true' || formData.IS_FRESHER === 1,
  );
  const isCandidateRegistration = stage.stageCode.toUpperCase() === 'CANDIDATE_REGISTRATION';
  const educationCertificateReq = useMemo(() => {
    const eduDocs = stage.documentRequirements.filter(
      (req) => classifyRegistrationDoc(req) === 'education' && req.candidateUpload !== false,
    );
    return (
      eduDocs.find((r) => (r.code || '').toUpperCase() === 'EDUCATION_CERTIFICATE') ??
      eduDocs.find((r) => (r.code || '').toUpperCase() === 'DEGREE_CERTIFICATE') ??
      eduDocs.find((r) => r.mandatory) ??
      eduDocs[0] ??
      null
    );
  }, [stage.documentRequirements]);

  const visibleDocumentRequirements = useMemo(() => {
    const reqs = stage.documentRequirements;
    // Only Candidate Registration scopes Education/Experience uploads to their related tabs.
    if (!isCandidateRegistration) return reqs;

    return reqs.filter((req) => {
      const kind = classifyRegistrationDoc(req);
      // Education certificates render inside each Education entry card — hide standalone block.
      if (kind === 'education') return false;
      if (kind === 'experience') {
        if (isFresher) return false;
        return isExperienceSection(activeFormSection);
      }
      return false;
    });
  }, [stage.documentRequirements, isCandidateRegistration, activeFormSection, isFresher]);

  // If Photo is already shown inline beside the form section, hide duplicate Photo block in Capabilities
  const capabilitiesForRuntime: GobPortalStageDetail = inlinePhotoEnabled
    ? {
        ...stage,
        sanitizedCapabilities: {
          ...stage.sanitizedCapabilities,
          photo: {
            ...stage.sanitizedCapabilities.photo!,
            enabled: false,
          },
        },
      }
    : stage;

  const infoMessage =
    stage.instructionsDuring ||
    stage.instructionsAfter ||
    'Ensure the details match your government-issued documents. You can save your progress and continue later.';

  return (
    <section
      aria-label={stage.stageName}
      className="flex flex-col overflow-hidden rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] shadow-xl"
    >
      {/* Stage Title & Required Badge */}
      <StageHeader stage={stage} description={stageDescription} />

      {/* HR Correction Banner */}
      <CorrectionBanner remarks={stage.correctionRemarks} />

      {/* Locked State */}
      {stage.isLocked ? (
        <div className="p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-[var(--gob-border)] bg-[var(--gob-bg-card)] text-[var(--gob-text-muted)]">
            <Lock className="size-5" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-[var(--gob-text-primary)]">
            Stage Currently Locked
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-[var(--gob-text-secondary)]">
            {stage.lockReason ||
              'Complete and submit the prerequisite onboarding stages to unlock this step.'}
          </p>
        </div>
      ) : (
        <>
          {/* Dynamic Stage Body (Extensible Component Registry) */}
          <div className="space-y-5 p-5">
            {isCompletedOrApproved && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 text-xs text-emerald-200">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                <span>
                  This stage is <strong>{stage.stageStatus}</strong> and locked for your protection.
                </span>
              </div>
            )}

            {/* 1. Dynamic Multi-Section / Single-Section Form + Inline Photo */}
            {hasFormFields && (
              <DynamicFormRenderer
                sections={stage.formSections}
                fields={stage.formFields}
                value={formData}
                disabled={!isEditable}
                photoConfig={inlinePhotoEnabled ? stage.sanitizedCapabilities.photo : null}
                photoState={stage.capabilityState?.photo}
                photoPreviewUrl={photoPreviewUrl}
                onUploadPhoto={onUploadPhoto}
                educationCertificateReq={
                  isCandidateRegistration ? educationCertificateReq : null
                }
                uploadedDocuments={stage.uploadedDocuments}
                onUploadEducationCertificate={
                  isCandidateRegistration ? onUploadDocument : undefined
                }
                onDeleteEducationCertificate={
                  isCandidateRegistration ? onDeleteDocument : undefined
                }
                onChange={onFormChange}
                onActiveSectionChange={handleActiveSectionChange}
              />
            )}

            {/* 2. Document uploads — scoped to related tabs (Education / Experience) on multi-section forms */}
            {visibleDocumentRequirements.length > 0 && (
              <DynamicDocumentRenderer
                requirements={visibleDocumentRequirements}
                uploaded={stage.uploadedDocuments}
                formData={formData}
                uploadInstructions={stage.uploadInstructions}
                disabled={!isEditable}
                onUpload={onUploadDocument}
                onDownload={onDownloadDocument}
                onPreviewBlob={(doc) =>
                  globalOnboardingPortalApi.downloadDocument(token, stage.stageId, doc.id)
                }
                onDelete={onDeleteDocument}
              />
            )}

            {/* 3. Composite Capability Runtime (ordered dynamically from published Stage-to-Activity snapshot) */}
            <CandidateCapabilitiesRuntime
              stage={capabilitiesForRuntime}
              candidateName={session.candidateName}
              disabled={!isEditable}
              photoPreviewUrl={photoPreviewUrl}
              onRecordPolicyRead={async (policyId, readSeconds, readCompleted) => {
                const updated = await globalOnboardingPortalApi.recordPolicyRead(
                  token,
                  stage.stageId,
                  { policyId, readSeconds, readCompleted },
                );
                onCapabilityStageUpdated(updated);
              }}
              onAcknowledgePolicy={async (policyId, acceptedName) => {
                const updated = await globalOnboardingPortalApi.acknowledgePolicy(
                  token,
                  stage.stageId,
                  { policyId, acceptedName },
                );
                onCapabilityStageUpdated(updated);
              }}
              onRecordVideoProgress={async (videoId, watchedSeconds, watchPercent) => {
                const updated = await globalOnboardingPortalApi.recordVideoProgress(
                  token,
                  stage.stageId,
                  { videoId, watchedSeconds, watchPercent },
                );
                onCapabilityStageUpdated(updated);
              }}
              onSubmitQuiz={async (answers) => {
                const res = await globalOnboardingPortalApi.submitQuizAttempt(
                  token,
                  stage.stageId,
                  answers,
                );
                const refreshed = await globalOnboardingPortalApi.getStageDetail(
                  token,
                  stage.stageId,
                );
                onCapabilityStageUpdated(refreshed);
                return res;
              }}
              onUploadPhoto={onUploadPhoto}
              onSubmitESign={async (signerName, consentConfirmed, signatureData) => {
                const updated = await globalOnboardingPortalApi.submitESign(
                  token,
                  stage.stageId,
                  { signerName, consentConfirmed, signatureData },
                );
                onCapabilityStageUpdated(updated);
              }}
              onSubmitAcknowledgement={async (typedName, checkboxConfirmed) => {
                const updated = await globalOnboardingPortalApi.submitAcknowledgement(
                  token,
                  stage.stageId,
                  { typedName, checkboxConfirmed },
                );
                onCapabilityStageUpdated(updated);
              }}
              onRecordVerificationConsent={async (consentGiven) => {
                const updated = await globalOnboardingPortalApi.recordVerificationConsent(
                  token,
                  stage.stageId,
                  consentGiven,
                );
                onCapabilityStageUpdated(updated);
              }}
              onCompleteTask={async (taskId, notes) => {
                const updated = await globalOnboardingPortalApi.completeTask(
                  token,
                  stage.stageId,
                  taskId,
                  notes,
                );
                onCapabilityStageUpdated(updated);
              }}
              onCompleteCustomActivity={async (confirmed, notes) => {
                const updated = await globalOnboardingPortalApi.completeCustomActivity(
                  token,
                  stage.stageId,
                  { confirmed, notes },
                );
                onCapabilityStageUpdated(updated);
              }}
            />

            {/* 4. Dynamic Final Review & Final Onboarding Submission */}
            {isFinalReviewStage && (
              <CandidateReviewRenderer
                session={session}
                submitting={submitting}
                onNavigateStage={onNavigateStage}
                onFinalSubmit={onFinalSubmit}
              />
            )}

            {/* Gold-bordered Instruction Notice Bar */}
            {!isFinalReviewStage && (
              <div className="flex items-center gap-2.5 rounded-xl border border-[var(--gob-border-gold)]/70 bg-[var(--gob-gold-soft)] px-4 py-3 text-xs text-[var(--gob-gold-light)]/90">
                <Info className="size-4 shrink-0 text-[var(--gob-gold)]" />
                <span>{infoMessage}</span>
              </div>
            )}
          </div>

          {/* Sticky Footer Action Bar */}
          {!isFinalReviewStage && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gob-border)] bg-[var(--gob-bg-primary)] px-5 py-3.5">
              <div className="flex items-center gap-3">
                {isEditable && (
                  <button
                    type="button"
                    disabled={saving || submitting}
                    onClick={() => void onSaveDraft()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-4 text-xs font-medium text-[var(--gob-text-primary)] transition hover:border-[var(--gob-border-gold)] disabled:opacity-50"
                  >
                    <Save className="size-3.5 text-[var(--gob-gold)]" />
                    {saving ? 'Saving...' : 'Save as Draft'}
                  </button>
                )}
                <SaveProgressIndicator
                  saving={saving}
                  dirty={dirty}
                  lastSavedAtUtc={stage.lastSavedAtUtc}
                />
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={onNavigatePrev}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-4 text-xs font-medium text-[var(--gob-text-secondary)] transition hover:border-[var(--gob-border-gold)] hover:text-[var(--gob-text-primary)] disabled:opacity-40"
                >
                  <ArrowLeft className="size-3.5" /> Previous
                </button>

                {isEditable && (
                  <button
                    type="button"
                    disabled={submitting || saving}
                    onClick={() => void onSubmitStage()}
                    className="gob-btn-gold inline-flex h-9 items-center gap-1.5 rounded-xl px-5 text-xs font-bold shadow-md disabled:opacity-50"
                  >
                    {submitting
                      ? 'Submitting...'
                      : hasNext
                        ? 'Save & Continue'
                        : 'Submit Stage'}
                    <ArrowRight className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
