import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  HelpCircle,
  Lock,
  PlayCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';

import type { GobPortalStageDetail, SubmitGobQuizAttemptResponse } from '../../types/runtime.types';

interface CandidateCapabilitiesRuntimeProps {
  stage: GobPortalStageDetail;
  candidateName: string;
  disabled?: boolean;
  /** Secure download URL for the uploaded candidate photo (shown as live preview). */
  photoPreviewUrl?: string | null;
  onRecordPolicyRead: (policyId: string, readSeconds: number, readCompleted: boolean) => Promise<void>;
  onAcknowledgePolicy: (policyId: string, acceptedName: string) => Promise<void>;
  onRecordVideoProgress: (videoId: string, watchedSeconds: number, watchPercent: number) => Promise<void>;
  onSubmitQuiz: (answers: Record<string, number>) => Promise<SubmitGobQuizAttemptResponse>;
  onUploadPhoto: (file: File) => Promise<void>;
  onSubmitESign: (
    signerName: string,
    consentConfirmed: boolean,
    signatureData?: string,
  ) => Promise<void>;
  onSubmitAcknowledgement: (typedName: string, checkboxConfirmed: boolean) => Promise<void>;
  onRecordVerificationConsent: (consentGiven: boolean) => Promise<void>;
  onCompleteTask: (taskId: string, notes?: string) => Promise<void>;
  onCompleteCustomActivity: (confirmed: boolean, notes?: string) => Promise<void>;
}

function toYoutubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com')) {
      const id = u.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function CandidateCapabilitiesRuntime({
  stage,
  candidateName,
  disabled = false,
  photoPreviewUrl = null,
  onRecordPolicyRead,
  onAcknowledgePolicy,
  onRecordVideoProgress,
  onSubmitQuiz,
  onUploadPhoto,
  onSubmitESign,
  onSubmitAcknowledgement,
  onRecordVerificationConsent,
  onCompleteTask,
  onCompleteCustomActivity,
}: CandidateCapabilitiesRuntimeProps) {
  const caps = stage.sanitizedCapabilities;
  const state = stage.capabilityState;
  const gates = stage.gates;

  const [policyNames, setPolicyNames] = useState<Record<string, string>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [esignName, setEsignName] = useState(candidateName);
  const [esignConsent, setEsignConsent] = useState(false);
  const [ackName, setAckName] = useState(candidateName);
  const [ackChecked, setAckChecked] = useState(false);
  const [customNotes, setCustomNotes] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Webcam Photo Capture state (V1 Photo step parity)
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // eSign Canvas Signature Pad + Upload Signature Image state (V1 eSign step parity)
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [hasDrawnSig, setHasDrawnSig] = useState(false);
  const [sigMode, setSigMode] = useState<'draw' | 'upload'>('draw');
  const [uploadedSigData, setUploadedSigData] = useState<string | null>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      toast.error('Unable to access webcam. Please upload a JPG/PNG photograph instead.');
    }
  };

  const captureCameraPhoto = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth || 640;
    canvas.height = vid.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9),
    );
    if (!blob) return;
    const file = new File([blob], `candidate-photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
    stopCamera();
    try {
      await onUploadPhoto(file);
      toast.success('Photograph captured and uploaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Photo upload failed.');
    }
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * e.currentTarget.width) / rect.width,
      y: ((e.clientY - rect.top) * e.currentTarget.height) / rect.height,
    };
  };

  const handleSigPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = sigCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const { x, y } = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleSigPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = sigCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawnSig(true);
  };

  const handleSigPointerUp = () => {
    isDrawingRef.current = false;
  };

  const clearSignature = () => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnSig(false);
  };

  // Dynamic ordering from Stage-to-Activity mapping (honors HR-configured Induction sequence)
  const getOrder = (activityType: string, fallback: number): number => {
    const found = stage.activities?.find(
      (a) => a.activityType.toUpperCase() === activityType.toUpperCase(),
    );
    return found?.sortOrder ?? fallback;
  };

  const policyGate = gates.activityGates?.POLICY ?? gates.activityGates?.policy;
  const policiesUnlocked = policyGate ? policyGate.unlocked : true;
  const policiesLockReason = policyGate?.lockReason;

  return (
    <div className="flex flex-col gap-4">
      {/* 1. POLICIES CAPABILITY */}
      {caps.policies?.enabled && (
        <section
          style={{ order: getOrder('POLICY', caps.policies.order ?? 1) }}
          className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="size-4 text-[var(--gob-gold)]" />
              <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                Company Policies &amp; Acknowledgement
              </h3>
            </div>
            <span
              className={
                !policiesUnlocked
                  ? 'inline-flex items-center gap-1 rounded bg-[var(--gob-bg-secondary)] px-2 py-0.5 text-[11px] text-[var(--gob-text-muted)]'
                  : gates.policiesComplete
                    ? 'rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300'
                    : 'rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300'
              }
            >
              {!policiesUnlocked ? (
                <>
                  <Lock className="size-3" /> Locked
                </>
              ) : gates.policiesComplete ? (
                'All Mandatory Acknowledged'
              ) : (
                'Action Required'
              )}
            </span>
          </div>

          {!policiesUnlocked ? (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
              <Lock className="size-4 shrink-0" />
              <span>
                {policiesLockReason ||
                  'Complete prerequisite activities before acknowledging company policies.'}
              </span>
            </div>
          ) : (
            <div className="space-y-3">
            {(caps.policies.policies ?? []).map((pol) => {
              const pState = state.policies.find((x) => x.policyId === pol.id);
              const readDone = Boolean(pState?.readCompleted);
              const acked = Boolean(pState?.acknowledged);
              const typed = policyNames[pol.id] ?? candidateName;

              return (
                <div
                  key={pol.id}
                  className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[var(--gob-text-primary)]">
                        {pol.title}{' '}
                        <span className="font-normal text-[var(--gob-text-muted)]">
                          (v{pol.version})
                        </span>
                      </p>
                      <span className="text-[10px] text-[var(--gob-gold-light)]">
                        {pol.mandatory ? 'Mandatory' : 'Optional'} · {pol.category}
                      </span>
                    </div>
                    {acked && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        <CheckCircle2 className="size-3" /> Acknowledged
                      </span>
                    )}
                  </div>

                  <div className="max-h-36 overflow-y-auto rounded border border-[var(--gob-border)] bg-[var(--gob-bg-primary)] p-2.5 text-xs leading-relaxed text-[var(--gob-text-secondary)]">
                    {pol.content}
                  </div>

                  {!acked && !disabled && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {!readDone && (
                        <button
                          type="button"
                          disabled={busyKey === `read-${pol.id}`}
                          onClick={async () => {
                            setBusyKey(`read-${pol.id}`);
                            try {
                              await onRecordPolicyRead(pol.id, Math.max(pol.minReadSeconds, 5), true);
                              toast.success(`Marked '${pol.title}' as read.`);
                            } catch (e) {
                              toast.error(e instanceof Error ? e.message : 'Failed');
                            } finally {
                              setBusyKey(null);
                            }
                          }}
                          className="gob-btn-outline-gold h-8 rounded-lg px-3 text-xs font-medium"
                        >
                          Mark Policy as Read
                        </button>
                      )}
                      {readDone && (
                        <>
                          <input
                            value={typed}
                            onChange={(e) =>
                              setPolicyNames((prev) => ({ ...prev, [pol.id]: e.target.value }))
                            }
                            placeholder="Type your full name to acknowledge"
                            className="gob-input h-8 flex-1 min-w-[180px] rounded-lg px-2.5 text-xs"
                          />
                          <button
                            type="button"
                            disabled={busyKey === `ack-${pol.id}`}
                            onClick={async () => {
                              setBusyKey(`ack-${pol.id}`);
                              try {
                                await onAcknowledgePolicy(pol.id, typed);
                                toast.success(`Acknowledged '${pol.title}'.`);
                              } catch (e) {
                                toast.error(e instanceof Error ? e.message : 'Failed');
                              } finally {
                                setBusyKey(null);
                              }
                            }}
                            className="gob-btn-gold h-8 rounded-lg px-3 text-xs font-semibold"
                          >
                            Acknowledge Policy
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          )}
        </section>
      )}

      {/* 2. VIDEOS CAPABILITY */}
      {caps.videos?.enabled && (
        <section
          style={{ order: getOrder('VIDEO', caps.videos.order ?? 2) }}
          className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PlayCircle className="size-4 text-[var(--gob-gold)]" />
              <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                Orientation Videos
              </h3>
            </div>
            <span
              className={
                !gates.videosUnlocked
                  ? 'inline-flex items-center gap-1 rounded bg-[var(--gob-bg-secondary)] px-2 py-0.5 text-[11px] text-[var(--gob-text-muted)]'
                  : gates.videosComplete
                    ? 'rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300'
                    : 'rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300'
              }
            >
              {!gates.videosUnlocked ? (
                <>
                  <Lock className="size-3" /> Locked
                </>
              ) : gates.videosComplete ? (
                'All Mandatory Videos Watched'
              ) : (
                'In Progress'
              )}
            </span>
          </div>

          {!gates.videosUnlocked ? (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
              <Lock className="size-4 shrink-0" />
              {gates.videosLockReason || 'Complete mandatory policy acknowledgements first.'}
            </div>
          ) : (
            <div className="space-y-3">
              {(caps.videos.videos ?? []).map((vid) => {
                const vState = state.videos.find((x) => x.videoId === vid.id);
                const pct = vState?.watchPercent ?? 0;
                const embed = toYoutubeEmbedUrl(vid.videoUrl);
                return (
                  <div
                    key={vid.id}
                    className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-[var(--gob-text-primary)]">
                          {vid.title}
                        </p>
                        <p className="text-[10px] text-[var(--gob-text-muted)]">
                          Required watch threshold: {vid.minWatchPercent}% · Watched: {pct}%
                        </p>
                      </div>
                      {vState?.completed && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                          <CheckCircle2 className="size-3" /> Completed
                        </span>
                      )}
                    </div>

                    {embed && (
                      <div className="aspect-video w-full max-w-md overflow-hidden rounded-lg border border-[var(--gob-border)] bg-black">
                        <iframe
                          src={embed}
                          title={vid.title}
                          className="h-full w-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    )}

                    {!vState?.completed && !disabled && (
                      <button
                        type="button"
                        disabled={busyKey === `vid-${vid.id}`}
                        onClick={async () => {
                          setBusyKey(`vid-${vid.id}`);
                          try {
                            await onRecordVideoProgress(vid.id, vid.durationSeconds, 100);
                            toast.success(`Completed video '${vid.title}'.`);
                          } catch (e) {
                            toast.error(e instanceof Error ? e.message : 'Failed');
                          } finally {
                            setBusyKey(null);
                          }
                        }}
                        className="gob-btn-gold h-8 rounded-lg px-3 text-xs font-semibold"
                      >
                        Confirm Video Watched (100%)
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3. QUIZ / ASSESSMENT CAPABILITY */}
      {stage.quiz?.enabled && (
        <section
          style={{ order: getOrder('QUIZ', caps.quiz?.order ?? 3) }}
          className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HelpCircle className="size-4 text-[var(--gob-gold)]" />
              <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                {stage.quiz.title}
              </h3>
            </div>
            <span className="text-[11px] text-[var(--gob-text-secondary)]">
              Pass: {stage.quiz.passingScorePercent}% · Attempts: {stage.quiz.attemptsUsed}/
              {stage.quiz.maxAttempts}
            </span>
          </div>

          {stage.quiz.passed ? (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3 py-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="size-4" />
              Assessment passed! You may proceed to complete this stage.
            </div>
          ) : stage.quiz.isLocked ? (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
              <Lock className="size-4 shrink-0" />
              {stage.quiz.lockReason || 'Assessment is locked until prerequisites are satisfied.'}
            </div>
          ) : (
            <div className="space-y-3">
              {stage.quiz.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-3 space-y-2"
                >
                  <p className="text-xs font-medium text-[var(--gob-text-primary)]">
                    {idx + 1}. {q.prompt}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className="flex cursor-pointer items-center gap-2 rounded-md border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-2.5 py-1.5 text-xs text-[var(--gob-text-secondary)] hover:border-[var(--gob-gold)]"
                      >
                        <input
                          type="radio"
                          disabled={disabled}
                          name={`quiz-${q.id}`}
                          checked={quizAnswers[q.id] === oIdx}
                          onChange={() =>
                            setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                          }
                          className="accent-[var(--gob-gold)]"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <button
                type="button"
                disabled={disabled || busyKey === 'quiz'}
                onClick={async () => {
                  setBusyKey('quiz');
                  try {
                    const res = await onSubmitQuiz(quizAnswers);
                    if (res.passed) toast.success(res.message);
                    else toast.warning(res.message);
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : 'Quiz submission failed.');
                  } finally {
                    setBusyKey(null);
                  }
                }}
                className="gob-btn-gold h-9 rounded-lg px-4 text-xs font-semibold"
              >
                Submit Assessment Attempt
              </button>
            </div>
          )}

          {stage.quiz.attempts.length > 0 && (
            <div className="border-t border-[var(--gob-border)] pt-2 text-[11px] text-[var(--gob-text-muted)]">
              Previous attempts:{' '}
              {stage.quiz.attempts
                .map((a) => `#${a.attemptNumber}: ${a.scorePercent}% (${a.passed ? 'Pass' : 'Fail'})`)
                .join(' · ')}
            </div>
          )}
        </section>
      )}

      {/* 4. PHOTO CAPABILITY */}
      {caps.photo?.enabled && (
        <section
          style={{ order: getOrder('PHOTO', caps.photo.order ?? 4) }}
          className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4 space-y-2"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Camera className="size-4 text-[var(--gob-gold)]" />
              <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                Candidate Photograph
              </h3>
            </div>
            {state.photo?.uploaded && (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                <CheckCircle2 className="size-3" /> {state.photo.fileName}
              </span>
            )}
          </div>
          {caps.photo.instructions && (
            <p className="text-xs text-[var(--gob-text-secondary)]">{caps.photo.instructions}</p>
          )}
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <div className="flex size-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-secondary)]">
              {state.photo?.uploaded && photoPreviewUrl ? (
                <img
                  src={photoPreviewUrl}
                  alt={state.photo.fileName || 'Candidate photograph'}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-[var(--gob-text-muted)]">
                  <Camera className="size-8 opacity-40" />
                  <span className="text-[10px]">No preview yet</span>
                </div>
              )}
            </div>
            {!disabled && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {caps.photo.allowUpload !== false && (
                    <label className="gob-btn-outline-gold inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium">
                      <Camera className="size-3.5" />
                      {state.photo?.uploaded ? 'Replace Photo' : 'Upload Photograph'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            await onUploadPhoto(f);
                            toast.success('Photograph uploaded.');
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : 'Photo upload failed.');
                          }
                        }}
                      />
                    </label>
                  )}
                  {caps.photo.allowCameraCapture !== false && !cameraOpen && (
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
                    >
                      <Camera className="size-3.5" />
                      Take Photo with Camera
                    </button>
                  )}
                </div>
                {cameraOpen && (
                  <div className="max-w-sm space-y-2 rounded-lg border border-[var(--gob-border-gold)] bg-black/50 p-3">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full rounded-md bg-black"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void captureCameraPhoto()}
                        className="gob-btn-gold h-8 flex-1 rounded-lg px-3 text-xs font-semibold"
                      >
                        Capture &amp; Upload
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="h-8 rounded-lg border border-[var(--gob-border)] px-3 text-xs text-[var(--gob-text-secondary)]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. ESIGN CAPABILITY */}
      {caps.eSign?.enabled && (
        <section
          style={{ order: getOrder('ESIGN', caps.eSign.order ?? 5) }}
          className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSignature className="size-4 text-[var(--gob-gold)]" />
              <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                eSign: {caps.eSign.documentTitle}
              </h3>
            </div>
            {state.eSign?.signed && (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                <CheckCircle2 className="size-3" /> Signed by {state.eSign.signerName}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--gob-text-secondary)]">{caps.eSign.consentText}</p>
          {!state.eSign?.signed && !disabled && (
            <div className="space-y-2.5">
              {/* Segmented Toggle: Draw Signature vs Upload Signature Image */}
              <div className="inline-flex rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSigMode('draw')}
                  className={`rounded-md px-3 py-1 font-semibold transition ${
                    sigMode === 'draw'
                      ? 'bg-[var(--gob-gold)] text-[#0b0b0c]'
                      : 'text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]'
                  }`}
                >
                  Draw Signature
                </button>
                <button
                  type="button"
                  onClick={() => setSigMode('upload')}
                  className={`rounded-md px-3 py-1 font-semibold transition ${
                    sigMode === 'upload'
                      ? 'bg-[var(--gob-gold)] text-[#0b0b0c]'
                      : 'text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]'
                  }`}
                >
                  Upload Signature Image
                </button>
              </div>

              {sigMode === 'draw' ? (
                <div className="max-w-md space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[var(--gob-text-muted)]">
                    <span>Draw your signature below</span>
                    {hasDrawnSig && (
                      <button
                        type="button"
                        onClick={clearSignature}
                        className="text-[var(--gob-gold-light)] hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <canvas
                    ref={sigCanvasRef}
                    width={420}
                    height={110}
                    onPointerDown={handleSigPointerDown}
                    onPointerMove={handleSigPointerMove}
                    onPointerUp={handleSigPointerUp}
                    onPointerLeave={handleSigPointerUp}
                    className="w-full touch-none rounded-lg border border-dashed border-[var(--gob-border-gold)] bg-[var(--gob-bg-secondary)] cursor-crosshair"
                  />
                </div>
              ) : (
                <div className="max-w-md space-y-2">
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[var(--gob-border-gold)] bg-[var(--gob-bg-secondary)] px-4 py-4 text-center text-xs text-[var(--gob-text-secondary)] hover:border-[var(--gob-gold)]">
                    <span>Click to upload PNG/JPG signature image (max 2 MB)</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        if (file.size > 2 * 1024 * 1024) {
                          toast.error('Signature image must be under 2 MB.');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setUploadedSigData(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  {uploadedSigData && (
                    <div className="flex items-center justify-between rounded-lg border border-[var(--gob-border)] bg-white p-2">
                      <img
                        src={uploadedSigData}
                        alt="Uploaded signature preview"
                        className="max-h-14 object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => setUploadedSigData(null)}
                        className="rounded px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              )}

              <input
                value={esignName}
                onChange={(e) => setEsignName(e.target.value)}
                placeholder="Type your full legal name"
                className="gob-input h-9 w-full max-w-sm rounded-lg px-3 text-xs"
              />
              <label className="flex items-center gap-2 text-xs text-[var(--gob-text-secondary)]">
                <input
                  type="checkbox"
                  checked={esignConsent}
                  onChange={(e) => setEsignConsent(e.target.checked)}
                  className="accent-[var(--gob-gold)]"
                />
                I agree to sign electronically.
              </label>
              <button
                type="button"
                disabled={busyKey === 'esign'}
                onClick={async () => {
                  setBusyKey('esign');
                  try {
                    const sigData =
                      sigMode === 'upload'
                        ? (uploadedSigData ?? undefined)
                        : hasDrawnSig && sigCanvasRef.current
                          ? sigCanvasRef.current.toDataURL('image/png')
                          : undefined;
                    await onSubmitESign(esignName, esignConsent, sigData);
                    toast.success('Electronic signature recorded.');
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : 'Failed');
                  } finally {
                    setBusyKey(null);
                  }
                }}
                className="gob-btn-gold h-8 rounded-lg px-4 text-xs font-semibold"
              >
                Sign Document
              </button>
            </div>
          )}
        </section>
      )}

      {/* 6. ACKNOWLEDGEMENT CAPABILITY */}
      {caps.acknowledgement?.enabled && (
        <section
          style={{ order: getOrder('ACKNOWLEDGEMENT', caps.acknowledgement.order ?? 6) }}
          className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-[var(--gob-gold)]" />
              <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                {caps.acknowledgement.title}
              </h3>
            </div>
            {state.acknowledgement?.acknowledged && (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                <CheckCircle2 className="size-3" /> Confirmed
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--gob-text-secondary)]">
            {caps.acknowledgement.statementText}
          </p>
          {!state.acknowledgement?.acknowledged && !disabled && (
            <div className="space-y-2">
              {caps.acknowledgement.requireTypedName && (
                <input
                  value={ackName}
                  onChange={(e) => setAckName(e.target.value)}
                  placeholder="Type your full name"
                  className="gob-input h-8 w-full max-w-sm rounded-lg px-3 text-xs"
                />
              )}
              {caps.acknowledgement.requireCheckbox && (
                <label className="flex items-center gap-2 text-xs text-[var(--gob-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={ackChecked}
                    onChange={(e) => setAckChecked(e.target.checked)}
                    className="accent-[var(--gob-gold)]"
                  />
                  I confirm and acknowledge the statement above.
                </label>
              )}
              <button
                type="button"
                disabled={busyKey === 'ack'}
                onClick={async () => {
                  setBusyKey('ack');
                  try {
                    await onSubmitAcknowledgement(ackName, ackChecked);
                    toast.success('Acknowledgement saved.');
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : 'Failed');
                  } finally {
                    setBusyKey(null);
                  }
                }}
                className="gob-btn-gold h-8 rounded-lg px-4 text-xs font-semibold"
              >
                Confirm Acknowledgement
              </button>
            </div>
          )}
        </section>
      )}

      {/* 7. VERIFICATION CONSENT */}
      {caps.verification?.enabled && caps.verification.requireCandidateConsent && (
        <section
          style={{ order: getOrder('VERIFICATION_CONSENT', caps.verification.order ?? 7) }}
          className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4 space-y-2"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-[var(--gob-gold)]" />
              <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                Verification Consent ({caps.verification.providerName})
              </h3>
            </div>
            {state.verification?.consentGiven && (
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                Consent Recorded
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--gob-text-secondary)]">
            {caps.verification.consentText}
          </p>
          {!state.verification?.consentGiven && !disabled && (
            <button
              type="button"
              onClick={async () => {
                await onRecordVerificationConsent(true);
                toast.success('Verification consent recorded.');
              }}
              className="gob-btn-gold h-8 rounded-lg px-4 text-xs font-semibold"
            >
              Grant Verification Consent
            </button>
          )}
        </section>
      )}

      {/* 8. CANDIDATE-VISIBLE TASKS */}
      {caps.tasks?.enabled && (caps.tasks.tasks?.length ?? 0) > 0 && (
        <section
          style={{ order: getOrder('TASK', caps.tasks.order ?? 8) }}
          className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4 space-y-2"
        >
          <div className="flex items-center gap-2">
            <ClipboardCheck className="size-4 text-[var(--gob-gold)]" />
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">Stage Tasks</h3>
          </div>
          {(caps.tasks.tasks ?? []).map((t) => {
            const ts = state.tasks.find((x) => x.taskId === t.id);
            const done = ts?.status === 'Completed';
            return (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-medium text-[var(--gob-text-primary)]">{t.title}</p>
                  {t.description && (
                    <p className="text-[11px] text-[var(--gob-text-muted)]">{t.description}</p>
                  )}
                </div>
                {done ? (
                  <span className="text-emerald-300">Completed</span>
                ) : (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => void onCompleteTask(t.id)}
                    className="gob-btn-outline-gold h-7 rounded px-2.5 text-[11px]"
                  >
                    Mark Done
                  </button>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* 9. CUSTOM ACTIVITY */}
      {caps.customActivity?.enabled && (
        <section
          style={{ order: getOrder('CUSTOM_ACTIVITY', caps.customActivity.order ?? 9) }}
          className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4 space-y-2"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-[var(--gob-gold)]" />
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              {caps.customActivity.title}
            </h3>
          </div>
          {caps.customActivity.instructions && (
            <p className="text-xs text-[var(--gob-text-secondary)]">
              {caps.customActivity.instructions}
            </p>
          )}
          {state.customActivity?.confirmed ? (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
              <CheckCircle2 className="size-3" /> Completed
            </span>
          ) : (
            !disabled && (
              <div className="flex gap-2">
                <input
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="Optional notes..."
                  className="gob-input h-8 flex-1 rounded-lg px-2.5 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await onCompleteCustomActivity(true, customNotes);
                    toast.success('Activity confirmed.');
                  }}
                  className="gob-btn-gold h-8 rounded-lg px-3 text-xs font-semibold"
                >
                  Confirm Complete
                </button>
              </div>
            )
          )}
        </section>
      )}
    </div>
  );
}
