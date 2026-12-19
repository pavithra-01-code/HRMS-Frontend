import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { AlertCircle, ListChecks, Loader2, ShieldAlert, X } from 'lucide-react';
import { toast } from 'sonner';

import '../../theme/global-onboarding.css';

import { globalOnboardingPortalApi } from '../../services/globalOnboarding.runtime.api';
import type {
  GobPortalDocumentSubmission,
  GobPortalSession,
  GobPortalStageDetail,
  GobPortalStageSummary,
} from '../../types/runtime.types';
import { CibilReportUploadBanner } from '../components/CibilReportUploadBanner';
import { DynamicStageNavigation } from '../components/DynamicStageNavigation';
import { DynamicStageRenderer } from '../components/DynamicStageRenderer';
import { OnboardingProgressRail } from '../components/OnboardingProgressRail';
import { PortalHeader } from '../components/PortalHeader';
import { PortalWelcomeLanding } from '../components/PortalWelcomeLanding';
import { WelcomeBanner } from '../components/WelcomeBanner';

type PortalView = 'landing' | 'workspace';

function hasMeaningfulProgress(s: GobPortalSession): boolean {
  if ((s.completedStages ?? 0) > 0 || (s.progressPercent ?? 0) > 0) return true;
  return (s.stages ?? []).some((st) => {
    if (!st.isApplicable || st.stageStatus === 'NotApplicable') return false;
    return (
      st.stageStatus === 'InProgress' ||
      st.stageStatus === 'Submitted' ||
      st.stageStatus === 'UnderReview' ||
      st.stageStatus === 'CorrectionRequired' ||
      st.stageStatus === 'Completed' ||
      st.stageStatus === 'Approved'
    );
  });
}

function resolvePreferredStageId(
  s: GobPortalSession,
  preferredStageId?: string | null,
  currentActiveId?: string | null,
): string | null {
  return (
    preferredStageId ??
    currentActiveId ??
    s.stages.find(
      (st) =>
        st.isApplicable &&
        !st.isLocked &&
        (st.stageStatus === 'CorrectionRequired' || st.stageStatus === 'InProgress'),
    )?.stageId ??
    s.stages.find(
      (st) =>
        st.isApplicable &&
        !st.isLocked &&
        st.stageStatus !== 'Completed' &&
        st.stageStatus !== 'Approved',
    )?.stageId ??
    s.stages.find((st) => st.isApplicable)?.stageId ??
    null
  );
}

export function DynamicCandidatePortalPage() {
  const { token = '' } = useParams<{ token: string }>();

  const [session, setSession] = useState<GobPortalSession | null>(null);
  const [portalView, setPortalView] = useState<PortalView>('landing');
  const [activeStageId, setActiveStageId] = useState<string | null>(null);
  const [stageDetail, setStageDetail] = useState<GobPortalStageDetail | null>(null);
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [dirty, setDirty] = useState(false);

  const [loading, setLoading] = useState(true);
  const [stageLoading, setStageLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exited, setExited] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [photoCacheBust, setPhotoCacheBust] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [stagePhotoPreviewUrl, setStagePhotoPreviewUrl] = useState<string | null>(null);

  const autosaveTimerRef = useRef<number | null>(null);
  const autosaveInFlightRef = useRef(false);

  const applicableStages = useMemo(
    () => (session?.stages ?? []).filter((s) => s.isApplicable && s.stageStatus !== 'NotApplicable'),
    [session],
  );

  const loadStage = useCallback(
    async (
      stageId: string,
      options?: {
        /** Soft refresh — keep form mounted (no skeleton). */
        silent?: boolean;
        /** Keep in-progress form edits; only refresh server-owned stage fields (e.g. uploads). */
        preserveFormData?: boolean;
      },
    ) => {
      if (!token) return;
      const silent = Boolean(options?.silent);
      const preserveFormData = Boolean(options?.preserveFormData);
      if (!silent) setStageLoading(true);
      try {
        const detail = await globalOnboardingPortalApi.getStageDetail(token, stageId);
        if (preserveFormData) {
          setStageDetail((prev) =>
            prev
              ? {
                  ...detail,
                  // Keep local draft values; refresh documents / capability state from server.
                  formData: prev.formData,
                }
              : detail,
          );
        } else {
          setStageDetail(detail);
          setFormData(detail.formData ?? {});
          setDirty(false);
        }
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Unable to load onboarding stage.');
      } finally {
        if (!silent) setStageLoading(false);
      }
    },
    [token],
  );

  const refreshSession = useCallback(
    async (preferredStageId?: string, options?: { enterWorkspace?: boolean }) => {
      if (!token) {
        setError('Invalid onboarding invitation link.');
        setLoading(false);
        return;
      }
      try {
        const s = await globalOnboardingPortalApi.getSession(token);
        setSession(s);
        setError(null);

        // Always land on the welcome front page first (mockup). Workspace opens only via
        // Get Started / Continue or an explicit enterWorkspace refresh after stage work.
        const enterWorkspace = options?.enterWorkspace === true;
        setPortalView(enterWorkspace ? 'workspace' : 'landing');

        if (!enterWorkspace) {
          setActiveStageId(null);
          setStageDetail(null);
          return;
        }

        const targetId = resolvePreferredStageId(s, preferredStageId, activeStageId);
        if (targetId) {
          setActiveStageId(targetId);
          await loadStage(targetId);
        }
      } catch (e) {
        // Keep success UI if final submit already completed but a later reload timed out.
        setSession((prev) => {
          if (prev?.hasFinalSubmitted) {
            setError(null);
            return prev;
          }
          setError(
            e instanceof Error
              ? e.message
              : 'Unable to load your onboarding portal. The link may have expired.',
          );
          return prev;
        });
      } finally {
        setLoading(false);
      }
    },
    [token, activeStageId, loadStage],
  );

  const handleEnterWorkspace = useCallback(async () => {
    if (!session) return;
    setPortalView('workspace');
    const targetId = resolvePreferredStageId(session, null, activeStageId);
    if (targetId) {
      setActiveStageId(targetId);
      await loadStage(targetId);
    }
  }, [session, activeStageId, loadStage]);

  useEffect(() => {
    void refreshSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Debounced autosave for form edits (only when stage is editable and dirty).
  // Keep debounce wide and skip overlapping calls — remote draft saves can take
  // 15–40s, and a 2.5s stampede was stacking requests until Axios timed out.
  useEffect(() => {
    if (!dirty || !token || !activeStageId || !stageDetail) return;
    const isEditable =
      !stageDetail.isLocked &&
      stageDetail.stageStatus !== 'Completed' &&
      stageDetail.stageStatus !== 'Approved';
    if (!isEditable) return;

    if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(async () => {
      if (autosaveInFlightRef.current) return;
      autosaveInFlightRef.current = true;
      try {
        setSaving(true);
        const updated = await globalOnboardingPortalApi.saveDraft(token, activeStageId, formData);
        setStageDetail(updated);
        setDirty(false);
      } catch {
        // Silent background autosave failure; user still has manual Save as Draft
      } finally {
        autosaveInFlightRef.current = false;
        setSaving(false);
      }
    }, 8000);

    return () => {
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    };
  }, [dirty, formData, token, activeStageId, stageDetail]);

  // Load photos as blob object URLs (same pattern as HR review). Direct <img src="/api/...">
  // often breaks behind the Vite proxy / Content-Disposition attachment response.
  useEffect(() => {
    if (!token || !session?.hasProfilePhoto || !session.photoStageId) {
      setAvatarUrl(null);
      return;
    }
    let active = true;
    let objectUrl: string | null = null;
    globalOnboardingPortalApi
      .downloadPhoto(token, session.photoStageId)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setAvatarUrl(objectUrl);
      })
      .catch(() => {
        if (active) setAvatarUrl(null);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, session?.hasProfilePhoto, session?.photoStageId, photoCacheBust]);

  useEffect(() => {
    if (!token || !activeStageId || !stageDetail?.capabilityState?.photo?.uploaded) {
      setStagePhotoPreviewUrl(null);
      return;
    }
    let active = true;
    let objectUrl: string | null = null;
    globalOnboardingPortalApi
      .downloadPhoto(token, activeStageId)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setStagePhotoPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) setStagePhotoPreviewUrl(null);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, activeStageId, stageDetail?.capabilityState?.photo?.uploaded, photoCacheBust]);

  const activeIndex = useMemo(
    () => applicableStages.findIndex((s) => s.stageId === activeStageId),
    [applicableStages, activeStageId],
  );

  const activeSummary = useMemo(
    () => session?.stages.find((s) => s.stageId === activeStageId) ?? null,
    [session, activeStageId],
  );

  async function handleSelectStage(stage: GobPortalStageSummary) {
    if (!stage.isApplicable || stage.stageStatus === 'NotApplicable') return;
    if (dirty && activeStageId && stageDetail && !stageDetail.isLocked) {
      try {
        await globalOnboardingPortalApi.saveDraft(token, activeStageId, formData);
      } catch {
        // continue switching even if draft autosave skipped
      }
    }
    setActiveStageId(stage.stageId);
    setMobileNavOpen(false);
    await loadStage(stage.stageId);
  }

  async function handleJumpToStageId(stageId: string) {
    const found = session?.stages.find((s) => s.stageId === stageId);
    if (found) await handleSelectStage(found);
  }

  function cancelPendingAutosave() {
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
  }

  /** Clear debounce timer; briefly wait for an in-flight draft (backend retries VersionNo races). */
  async function settleAutosave(maxWaitMs = 2500) {
    cancelPendingAutosave();
    const started = Date.now();
    while (autosaveInFlightRef.current && Date.now() - started < maxWaitMs) {
      await new Promise((resolve) => window.setTimeout(resolve, 100));
    }
  }

  async function handleSaveDraft() {
    if (!activeStageId) return;
    await settleAutosave();
    setSaving(true);
    try {
      const updated = await globalOnboardingPortalApi.saveDraft(token, activeStageId, formData);
      setStageDetail(updated);
      setDirty(false);
      toast.success('Progress saved as draft.');
      const refreshed = await globalOnboardingPortalApi.getSession(token);
      setSession(refreshed);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to save draft.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitStage() {
    if (!activeStageId) return;
    await settleAutosave();
    setSubmitting(true);
    try {
      const updated = await globalOnboardingPortalApi.submitStage(token, activeStageId, formData);
      setStageDetail(updated);
      setDirty(false);
      toast.success(`Submitted '${updated.stageName}' successfully.`);

      const refreshed = await globalOnboardingPortalApi.getSession(token);
      setSession(refreshed);

      const nextStage = refreshed.stages.find(
        (s) => s.isApplicable && s.stageOrder > updated.stageOrder && !s.isLocked,
      );
      if (nextStage) {
        setActiveStageId(nextStage.stageId);
        await loadStage(nextStage.stageId);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Stage submission failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUploadDocument(params: {
    documentCode: string;
    side: string;
    file: File;
    documentNumber?: string;
    issueDate?: string;
    expiryDate?: string;
  }) {
    if (!activeStageId) return;
    // Don't wait on slow draft autosave / session sync — upload should feel instant.
    cancelPendingAutosave();
    const uploaded = await globalOnboardingPortalApi.uploadDocument(token, activeStageId, params);
    setStageDetail((prev) => {
      if (!prev) return prev;
      const rest = (prev.uploadedDocuments ?? []).filter(
        (d) =>
          !(
            d.documentCode.toLowerCase() === uploaded.documentCode.toLowerCase() &&
            d.side.toLowerCase() === uploaded.side.toLowerCase()
          ),
      );
      return { ...prev, uploadedDocuments: [uploaded, ...rest] };
    });
  }

  async function handleDownloadDocument(doc: GobPortalDocumentSubmission) {
    if (!activeStageId) return;
    try {
      const blob = await globalOnboardingPortalApi.downloadDocument(token, activeStageId, doc.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.fileName;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to download document.');
    }
  }

  async function handleDeleteDocument(doc: GobPortalDocumentSubmission) {
    if (!activeStageId) return;
    try {
      cancelPendingAutosave();
      await globalOnboardingPortalApi.deleteDocument(token, activeStageId, doc.id);
      toast.success(`Removed '${doc.fileName}'.`);
      setStageDetail((prev) =>
        prev
          ? {
              ...prev,
              uploadedDocuments: (prev.uploadedDocuments ?? []).filter((d) => d.id !== doc.id),
            }
          : prev,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to remove document.');
    }
  }

  async function handleUploadPhoto(file: File) {
    if (!activeStageId) return;
    cancelPendingAutosave();
    const updated = await globalOnboardingPortalApi.uploadPhoto(token, activeStageId, file);
    setStageDetail(updated);
    setPhotoCacheBust((n) => n + 1);
  }

  async function handleFinalSubmit(payload: {
    declarationAcceptedName: string;
    declarationConfirmed: boolean;
  }) {
    setSubmitting(true);
    try {
      const updatedSession = await globalOnboardingPortalApi.finalSubmit(token, payload);
      setSession({
        ...updatedSession,
        hasFinalSubmitted: true,
        canFinalSubmit: false,
      });
      toast.success('All stages submitted successfully. Your package is under HR review.');
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Final submission failed.';
      toast.error(
        message.toLowerCase().includes('unexpected')
          ? 'Final submission failed. Please try again in a moment.'
          : message,
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleExitSession() {
    if (dirty && activeStageId && stageDetail && !stageDetail.isLocked) {
      try {
        await globalOnboardingPortalApi.saveDraft(token, activeStageId, formData);
      } catch {
        // ignore on exit
      }
    }
    setExited(true);
  }

  if (loading) {
    return (
      <div className="gob-theme flex min-h-screen flex-col items-center justify-center bg-[var(--gob-bg-primary)] p-6">
        <Loader2 className="size-8 animate-spin text-[var(--gob-gold)]" />
        <p className="mt-3 text-xs text-[var(--gob-text-secondary)]">
          Loading your personalized onboarding portal...
        </p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="gob-theme flex min-h-screen items-center justify-center bg-[var(--gob-bg-primary)] p-6">
        <div className="max-w-md rounded-2xl border border-red-500/35 bg-[var(--gob-bg-secondary)] p-6 text-center shadow-2xl">
          <ShieldAlert className="mx-auto size-10 text-red-400" />
          <h1 className="mt-3 text-base font-bold text-[var(--gob-text-primary)]">
            Onboarding Portal Unavailable
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--gob-text-secondary)]">
            {error || 'This onboarding invitation link is invalid or has expired.'}
          </p>
        </div>
      </div>
    );
  }

  if (exited) {
    return (
      <div className="gob-theme flex min-h-screen items-center justify-center bg-[var(--gob-bg-primary)] p-6">
        <div className="max-w-md rounded-2xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-secondary)] p-6 text-center shadow-2xl">
          <h1 className="text-base font-bold text-[var(--gob-text-primary)]">
            Progress Safely Saved
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[var(--gob-text-secondary)]">
            Thank you, {session.candidateName}. Your progress has been saved securely. You can
            resume anytime using your private invitation link.
          </p>
          <button
            type="button"
            onClick={() => setExited(false)}
            className="gob-btn-gold mt-4 inline-flex h-9 items-center rounded-xl px-5 text-xs font-bold"
          >
            Resume Onboarding
          </button>
        </div>
      </div>
    );
  }

  const showLanding = portalView === 'landing';

  return (
    <div
      className={`gob-theme bg-[var(--gob-bg-primary)] text-[var(--gob-text-primary)] ${
        showLanding ? 'flex min-h-screen flex-col' : 'min-h-screen'
      }`}
    >
      {/* Top Bar */}
      <PortalHeader
        session={session}
        avatarUrl={avatarUrl}
        variant={showLanding ? 'landing' : 'workspace'}
        onExitSession={() => void handleExitSession()}
      />

      {showLanding ? (
        <div className="flex-1">
          <PortalWelcomeLanding
            session={session}
            resumeMode={hasMeaningfulProgress(session)}
            onGetStarted={() => void handleEnterWorkspace()}
          />
        </div>
      ) : (
        /* Workspace: journey rail + stage form. Landing owns Progress / Need Help. */
        <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
          <WelcomeBanner session={session} avatarUrl={avatarUrl} />

          <CibilReportUploadBanner
            token={token}
            session={session}
            onUploaded={setSession}
          />

          <div className="flex items-center justify-between lg:hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-panel)] px-3.5 py-2 text-xs font-semibold text-[var(--gob-gold-light)]"
            >
              <ListChecks className="size-4" />
              Onboarding Journey ({session.completedStages}/{session.totalStages})
            </button>
            <span className="text-xs font-semibold text-[var(--gob-gold-light)]">
              {session.progressPercent}% Complete
            </span>
          </div>

          {mobileNavOpen && (
            <div className="fixed inset-0 z-50 flex bg-black/75 backdrop-blur-xs lg:hidden">
              <div className="relative h-full w-[min(100%,22rem)] overflow-y-auto overflow-x-visible bg-[var(--gob-bg-primary)] p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] text-[var(--gob-text-muted)]">
                    Select a stage to continue
                  </p>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Close journey menu"
                    className="rounded-lg border border-[var(--gob-border)] p-1.5 text-[var(--gob-text-secondary)]"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <DynamicStageNavigation
                  session={session}
                  activeStageId={activeStageId}
                  variant="drawer"
                  onSelectStage={(st) => void handleSelectStage(st)}
                />
              </div>
              <button
                type="button"
                className="h-full flex-1 cursor-default"
                aria-label="Dismiss journey menu"
                onClick={() => setMobileNavOpen(false)}
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_260px]">
            <div className="relative z-30 hidden lg:block">
              <div className="sticky top-20">
                <DynamicStageNavigation
                  session={session}
                  activeStageId={activeStageId}
                  variant="rail"
                  onSelectStage={(st) => void handleSelectStage(st)}
                />
              </div>
            </div>

            <main className="min-w-0">
              {stageLoading ? (
                <div className="space-y-4 rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-6">
                  <div className="h-7 w-1/3 animate-pulse rounded-lg bg-white/5" />
                  <div className="h-4 w-2/3 animate-pulse rounded-lg bg-white/5" />
                  <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2">
                    <div className="h-12 animate-pulse rounded-xl bg-white/5" />
                    <div className="h-12 animate-pulse rounded-xl bg-white/5" />
                    <div className="h-12 animate-pulse rounded-xl bg-white/5" />
                    <div className="h-12 animate-pulse rounded-xl bg-white/5" />
                  </div>
                </div>
              ) : !stageDetail ? (
                <div className="rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-8 text-center text-xs text-[var(--gob-text-muted)]">
                  <AlertCircle className="mx-auto mb-2 size-6 text-[var(--gob-gold)]" />
                  Select a stage from your onboarding journey to begin.
                </div>
              ) : (
                <DynamicStageRenderer
                  token={token}
                  session={session}
                  stage={stageDetail}
                  stageDescription={activeSummary?.description}
                  formData={formData}
                  photoPreviewUrl={stagePhotoPreviewUrl}
                  saving={saving}
                  dirty={dirty}
                  submitting={submitting}
                  hasPrev={activeIndex > 0}
                  hasNext={activeIndex >= 0 && activeIndex < applicableStages.length - 1}
                  onFormChange={(next) => {
                    setFormData(next);
                    setDirty(true);
                  }}
                  onSaveDraft={handleSaveDraft}
                  onSubmitStage={handleSubmitStage}
                  onUploadDocument={handleUploadDocument}
                  onDownloadDocument={handleDownloadDocument}
                  onDeleteDocument={handleDeleteDocument}
                  onUploadPhoto={handleUploadPhoto}
                  onCapabilityStageUpdated={(updated) => {
                    setStageDetail(updated);
                    setPhotoCacheBust((n) => n + 1);
                    void globalOnboardingPortalApi.getSession(token).then(setSession);
                  }}
                  onNavigatePrev={() => {
                    if (activeIndex > 0) {
                      void handleSelectStage(applicableStages[activeIndex - 1]);
                    }
                  }}
                  onNavigateStage={(id) => void handleJumpToStageId(id)}
                  onFinalSubmit={handleFinalSubmit}
                />
              )}
            </main>

            <aside className="hidden xl:block">
              <div className="sticky top-20">
                <OnboardingProgressRail session={session} showExtras={false} />
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
