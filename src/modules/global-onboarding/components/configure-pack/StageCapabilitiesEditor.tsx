import { useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  HelpCircle,
  PlayCircle,
  Plug,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';

import { cn } from '@/utils/cn';

import { useGobReferenceCatalog } from '../../hooks/useGlobalOnboardingRuntime';
import {
  GOB_CAPABILITY_REGISTRY,
  type GobCapabilityKey,
  type GobStageCapabilitiesConfig,
} from '../../types/stageConfiguration.types';
import {
  CibilRuleEngineEditor,
  createDefaultCibilRuleEngine,
} from './CibilRuleEngineEditor';

interface StageCapabilitiesEditorProps {
  capabilities: GobStageCapabilitiesConfig;
  onChange: (next: GobStageCapabilitiesConfig) => void;
  /** When set, renders ONLY the contextual inline editor for that single activity without the legacy grid. */
  focusedCapabilityKey?: GobCapabilityKey | null;
  onCloseFocused?: () => void;
}

const CAP_ICONS: Record<GobCapabilityKey, typeof BookOpen> = {
  policies: BookOpen,
  videos: PlayCircle,
  quiz: HelpCircle,
  acknowledgement: CheckCircle2,
  eSign: FileSignature,
  photo: Camera,
  verification: ShieldCheck,
  tasks: ClipboardCheck,
  integration: Plug,
  customActivity: Sparkles,
};

function defaultCapability(key: GobCapabilityKey): Record<string, unknown> {
  switch (key) {
    case 'policies':
      return {
        enabled: true,
        required: true,
        order: 1,
        requireSequentialReading: false,
        acknowledgementWording: 'I have read, understood, and agree to comply with this policy.',
        policies: [],
      };
    case 'videos':
      return {
        enabled: true,
        required: true,
        order: 2,
        requirePoliciesFirst: true,
        videos: [],
      };
    case 'quiz':
      return {
        enabled: true,
        required: true,
        order: 3,
        title: 'Onboarding Assessment',
        description: 'Verify understanding of onboarding policies and orientation.',
        passingScorePercent: 80,
        maxAttempts: 3,
        requirePoliciesFirst: true,
        requireVideosFirst: true,
        allowHrOverride: true,
        questions: [],
      };
    case 'acknowledgement':
      return {
        enabled: true,
        required: true,
        order: 4,
        title: 'Candidate Acknowledgement',
        statementText: 'I confirm that the submitted information and documents are accurate.',
        requireTypedName: true,
        requireCheckbox: true,
        checklistItems: [],
      };
    case 'eSign':
      return {
        enabled: true,
        required: true,
        order: 5,
        documentTitle: 'Onboarding Declaration',
        documentSummary: '',
        consentText: 'By typing my legal name and signing below, I consent to electronically sign.',
        requireFullNameMatch: false,
        signerRole: 'Candidate',
      };
    case 'photo':
      return {
        enabled: true,
        required: true,
        order: 6,
        allowCameraCapture: true,
        allowUpload: true,
        allowedFormats: ['JPG', 'JPEG', 'PNG'],
        maxSizeMb: 5,
        instructions: 'Upload a recent passport-size photograph with a plain light background.',
      };
    case 'verification':
      return {
        enabled: true,
        required: true,
        order: 7,
        providerType: 'Manual',
        providerName: 'Internal Compliance',
        requireCandidateConsent: true,
        consentText: 'I authorize the company to perform the configured verification checks.',
        allowExceptionOverride: true,
        checks: [],
      };
    case 'tasks':
      return {
        enabled: true,
        required: true,
        order: 8,
        tasks: [],
      };
    case 'integration':
      return {
        enabled: true,
        required: false,
        order: 9,
        integrationType: 'EmployeeIdProvisioning',
        targetReference: 'HRMS Employee Directory',
        triggerMode: 'OnApproval',
        notes: '',
      };
    case 'customActivity':
      return {
        enabled: true,
        required: false,
        order: 10,
        title: 'Custom Onboarding Activity',
        description: '',
        instructions: '',
        requireConfirmation: true,
        requireAttachment: false,
      };
  }
}

export function StageCapabilitiesEditor({
  capabilities,
  onChange,
  focusedCapabilityKey,
  onCloseFocused,
}: StageCapabilitiesEditorProps) {
  const [internalSelectedKey, setInternalSelectedKey] = useState<GobCapabilityKey | null>(null);
  const selectedKey = focusedCapabilityKey !== undefined ? focusedCapabilityKey : internalSelectedKey;
  const setSelectedKey = (k: GobCapabilityKey | null) => {
    if (focusedCapabilityKey !== undefined) {
      if (k === null) onCloseFocused?.();
    } else {
      setInternalSelectedKey(k);
    }
  };
  const catalogQuery = useGobReferenceCatalog(true);
  const catalog = catalogQuery.data;

  function isEnabled(key: GobCapabilityKey): boolean {
    const item = capabilities[key] as { enabled?: boolean } | null | undefined;
    return Boolean(item?.enabled);
  }

  function isConfigured(key: GobCapabilityKey): boolean {
    const c = capabilities[key];
    if (!c) return false;
    if (key === 'policies') return (capabilities.policies?.policies?.length ?? 0) > 0;
    if (key === 'videos') return (capabilities.videos?.videos?.length ?? 0) > 0;
    if (key === 'quiz') return (capabilities.quiz?.questions?.length ?? 0) > 0 || Boolean(capabilities.quiz?.linkedQuizGuid);
    if (key === 'tasks') return (capabilities.tasks?.tasks?.length ?? 0) > 0;
    if (key === 'verification') return (capabilities.verification?.checks?.length ?? 0) > 0;
    return true;
  }

  function toggleCapability(key: GobCapabilityKey) {
    const current = capabilities[key] as Record<string, unknown> | null | undefined;
    if (!current) {
      onChange({ ...capabilities, [key]: defaultCapability(key) });
      setSelectedKey(key);
    } else {
      const nextEnabled = !current.enabled;
      // Preserve configuration when disabling!
      onChange({ ...capabilities, [key]: { ...current, enabled: nextEnabled } });
      if (nextEnabled) setSelectedKey(key);
    }
  }

  function patchCap<K extends GobCapabilityKey>(key: K, patch: Partial<NonNullable<GobStageCapabilitiesConfig[K]>>) {
    const base = (capabilities[key] ?? defaultCapability(key)) as NonNullable<GobStageCapabilitiesConfig[K]>;
    onChange({ ...capabilities, [key]: { ...base, ...patch } });
  }

  return (
    <div className="space-y-4">
      {focusedCapabilityKey === undefined && (
        <>
          <div className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2 text-[11px] text-[var(--gob-text-secondary)]">
            Attach optional reusable capabilities to <strong className="text-[var(--gob-text-primary)]">any stage</strong>.
            Disabling a capability hides it from candidate runtime while preserving its configuration.
          </div>

          {/* Capability Cards Grid */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {GOB_CAPABILITY_REGISTRY.map((meta) => {
              const Icon = CAP_ICONS[meta.key] ?? Sliders;
              const enabled = isEnabled(meta.key);
              const configured = isConfigured(meta.key);
              const selected = selectedKey === meta.key;

              return (
                <div
                  key={meta.key}
                  className={cn(
                    'rounded-xl border p-2.5 transition-colors',
                    selected
                      ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)]'
                      : enabled
                        ? 'border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)]'
                        : 'border-[var(--gob-border)] bg-[var(--gob-bg-secondary)]',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <div className="gob-icon-badge mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg">
                        <Icon className="size-3.5 text-[var(--gob-gold)]" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                          {meta.label}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[10px] text-[var(--gob-text-muted)]">
                          {meta.description}
                        </p>
                      </div>
                    </div>

                    <label className="inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        aria-label={`Enable ${meta.label}`}
                        checked={enabled}
                        onChange={() => toggleCapability(meta.key)}
                        className="accent-[var(--gob-gold)]"
                      />
                    </label>
                  </div>

                  <div className="mt-2 flex items-center justify-between border-t border-[var(--gob-border)] pt-1.5 text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'rounded px-1.5 py-0.5 font-medium',
                          enabled
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-[var(--gob-bg-panel)] text-[var(--gob-text-muted)]',
                        )}
                      >
                        {enabled ? 'Enabled' : 'Disabled'}
                      </span>
                      {enabled && (
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5',
                            configured
                              ? 'bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                              : 'bg-amber-500/15 text-amber-300',
                          )}
                        >
                          {configured ? 'Configured' : 'Needs Setup'}
                        </span>
                      )}
                    </div>

                    {enabled && (
                      <button
                        type="button"
                        onClick={() => setSelectedKey(selected ? null : meta.key)}
                        className="font-medium text-[var(--gob-gold-light)] hover:underline"
                      >
                        {selected ? 'Close' : 'Configure'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Selected Capability Detailed Editor */}
      {selectedKey === 'policies' && capabilities.policies?.enabled && (
        <div className="space-y-3 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">
              Policies Capability Configuration
            </h4>
            <button
              type="button"
              onClick={() =>
                patchCap('policies', {
                  policies: [
                    ...(capabilities.policies?.policies ?? []),
                    {
                      id: `pol-${Date.now()}`,
                      title: 'New Company Policy',
                      version: '1.0',
                      category: 'Corporate Policy',
                      content: 'Enter full policy text here...',
                      mandatory: true,
                      requireFullRead: true,
                      minReadSeconds: 3,
                      sortOrder: (capabilities.policies?.policies?.length ?? 0) + 1,
                    },
                  ],
                })
              }
              className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px]"
            >
              <Plus className="size-3" /> Add Policy
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <label className="flex items-center gap-2 text-[var(--gob-text-secondary)]">
              <input
                type="checkbox"
                checked={capabilities.policies.required}
                onChange={(e) => patchCap('policies', { required: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              Required for Stage Completion
            </label>
            <label className="flex items-center gap-2 text-[var(--gob-text-secondary)]">
              <input
                type="checkbox"
                checked={capabilities.policies.requireSequentialReading}
                onChange={(e) => patchCap('policies', { requireSequentialReading: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              Sequential Policy Reading
            </label>
          </div>

          <div className="space-y-2">
            {(capabilities.policies.policies ?? []).map((pol, idx) => (
              <div
                key={pol.id}
                className="space-y-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    value={pol.title}
                    onChange={(e) => {
                      const next = [...(capabilities.policies?.policies ?? [])];
                      next[idx] = { ...pol, title: e.target.value };
                      patchCap('policies', { policies: next });
                    }}
                    placeholder="Policy title"
                    className="gob-input h-7 flex-1 rounded px-2 text-xs"
                  />
                  <input
                    value={pol.version}
                    onChange={(e) => {
                      const next = [...(capabilities.policies?.policies ?? [])];
                      next[idx] = { ...pol, version: e.target.value };
                      patchCap('policies', { policies: next });
                    }}
                    placeholder="1.0"
                    className="gob-input h-7 w-16 rounded px-2 text-xs"
                  />
                  <label className="flex items-center gap-1 text-[10px] text-[var(--gob-text-secondary)]">
                    <input
                      type="checkbox"
                      checked={pol.mandatory}
                      onChange={(e) => {
                        const next = [...(capabilities.policies?.policies ?? [])];
                        next[idx] = { ...pol, mandatory: e.target.checked };
                        patchCap('policies', { policies: next });
                      }}
                      className="accent-[var(--gob-gold)]"
                    />
                    Mandatory
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const next = (capabilities.policies?.policies ?? []).filter((x) => x.id !== pol.id);
                      patchCap('policies', { policies: next });
                    }}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>

                {catalog && catalog.existingPolicies.length > 0 && (
                  <select
                    value={pol.linkedPolicyGuid ?? ''}
                    onChange={(e) => {
                      const next = [...(capabilities.policies?.policies ?? [])];
                      const chosen = catalog.existingPolicies.find((x) => x.id === e.target.value);
                      const detail = catalog.policyDetails?.find((x) => x.id === e.target.value);
                      next[idx] = {
                        ...pol,
                        linkedPolicyGuid: e.target.value || null,
                        title: detail?.title ?? chosen?.name ?? pol.title,
                        version: detail?.version ?? pol.version,
                        category: detail?.category ?? pol.category,
                        content: detail?.content || pol.content,
                        mandatory: detail ? detail.isMandatory : pol.mandatory,
                      };
                      patchCap('policies', { policies: next });
                    }}
                    className="gob-input h-7 w-full rounded px-2 text-[11px]"
                  >
                    <option value="">Inline policy text (or import from Content Library…)</option>
                    {catalog.existingPolicies.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        Content Library: {ep.name} ({ep.subtitle})
                      </option>
                    ))}
                  </select>
                )}

                <textarea
                  rows={2}
                  value={pol.content}
                  onChange={(e) => {
                    const next = [...(capabilities.policies?.policies ?? [])];
                    next[idx] = { ...pol, content: e.target.value };
                    patchCap('policies', { policies: next });
                  }}
                  placeholder="Policy content displayed to candidates..."
                  className="gob-input w-full rounded px-2 py-1.5 text-[11px]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedKey === 'videos' && capabilities.videos?.enabled && (
        <div className="space-y-3 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">
              Videos Capability Configuration
            </h4>
            <button
              type="button"
              onClick={() =>
                patchCap('videos', {
                  videos: [
                    ...(capabilities.videos?.videos ?? []),
                    {
                      id: `vid-${Date.now()}`,
                      title: 'Orientation Video',
                      description: '',
                      videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
                      durationSeconds: 120,
                      minWatchPercent: 80,
                      mandatory: true,
                      sortOrder: (capabilities.videos?.videos?.length ?? 0) + 1,
                    },
                  ],
                })
              }
              className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px]"
            >
              <Plus className="size-3" /> Add Video
            </button>
          </div>

          <label className="flex items-center gap-2 text-[11px] text-[var(--gob-text-secondary)]">
            <input
              type="checkbox"
              checked={capabilities.videos.requirePoliciesFirst}
              onChange={(e) => patchCap('videos', { requirePoliciesFirst: e.target.checked })}
              className="accent-[var(--gob-gold)]"
            />
            Enforce mandatory policies acknowledged before unlocking videos
          </label>

          <div className="space-y-2">
            {(capabilities.videos.videos ?? []).map((v, idx) => (
              <div
                key={v.id}
                className="space-y-1.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    value={v.title}
                    onChange={(e) => {
                      const next = [...(capabilities.videos?.videos ?? [])];
                      next[idx] = { ...v, title: e.target.value };
                      patchCap('videos', { videos: next });
                    }}
                    placeholder="Video title"
                    className="gob-input h-7 flex-1 rounded px-2 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={v.minWatchPercent}
                    onChange={(e) => {
                      const next = [...(capabilities.videos?.videos ?? [])];
                      next[idx] = { ...v, minWatchPercent: Number(e.target.value) || 80 };
                      patchCap('videos', { videos: next });
                    }}
                    title="Minimum Watch %"
                    className="gob-input h-7 w-16 rounded px-2 text-xs"
                  />
                  <span className="text-[10px] text-[var(--gob-text-muted)]">%</span>
                  <button
                    type="button"
                    onClick={() =>
                      patchCap('videos', {
                        videos: (capabilities.videos?.videos ?? []).filter((x) => x.id !== v.id),
                      })
                    }
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <input
                  value={v.videoUrl}
                  onChange={(e) => {
                    const next = [...(capabilities.videos?.videos ?? [])];
                    next[idx] = { ...v, videoUrl: e.target.value };
                    patchCap('videos', { videos: next });
                  }}
                  placeholder="YouTube or MP4 video URL"
                  className="gob-input h-7 w-full rounded px-2 text-[11px]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedKey === 'quiz' && capabilities.quiz?.enabled && (
        <div className="space-y-3 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">
              Quiz / Assessment Configuration
            </h4>
            <button
              type="button"
              onClick={() =>
                patchCap('quiz', {
                  questions: [
                    ...(capabilities.quiz?.questions ?? []),
                    {
                      id: `q-${Date.now()}`,
                      prompt: 'Enter assessment question...',
                      options: ['Option A', 'Option B', 'Option C', 'Option D'],
                      correctOptionIndex: 0,
                    },
                  ],
                })
              }
              className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px]"
            >
              <Plus className="size-3" /> Add Question
            </button>
          </div>

          {catalog && (catalog.quizDetails?.length ?? 0) > 0 && (
            <div className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2">
              <label className="text-[10px] font-semibold text-[var(--gob-gold-light)]">
                Import Quiz &amp; Questions from Content Library
              </label>
              <select
                value={capabilities.quiz.linkedQuizGuid ?? ''}
                onChange={(e) => {
                  const detail = catalog.quizDetails?.find((x) => x.id === e.target.value);
                  if (!detail) {
                    patchCap('quiz', { linkedQuizGuid: null });
                    return;
                  }
                  patchCap('quiz', {
                    linkedQuizGuid: detail.id,
                    title: detail.title,
                    description: detail.description ?? capabilities.quiz?.description ?? '',
                    passingScorePercent: detail.passingScorePercent,
                    maxAttempts: detail.maxAttempts,
                    questions: detail.questions.map((q) => ({
                      id: q.id,
                      prompt: q.prompt,
                      options: q.options,
                      correctOptionIndex: q.correctIndex,
                      explanation: q.explanation ?? undefined,
                    })),
                  });
                }}
                className="gob-input mt-1 h-7 w-full rounded px-2 text-[11px]"
              >
                <option value="">Custom inline quiz (or import from Content Library…)</option>
                {catalog.quizDetails?.map((qd) => (
                  <option key={qd.id} value={qd.id}>
                    {qd.title} ({qd.questions.length} Qs · Pass {qd.passingScorePercent}%)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-[var(--gob-text-muted)]">Quiz Title</label>
              <input
                value={capabilities.quiz.title}
                onChange={(e) => patchCap('quiz', { title: e.target.value })}
                className="gob-input mt-0.5 h-7 w-full rounded px-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--gob-text-muted)]">Pass Score (%)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={capabilities.quiz.passingScorePercent}
                onChange={(e) => patchCap('quiz', { passingScorePercent: Number(e.target.value) || 80 })}
                className="gob-input mt-0.5 h-7 w-full rounded px-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--gob-text-muted)]">Max Attempts</label>
              <input
                type="number"
                min={1}
                max={20}
                value={capabilities.quiz.maxAttempts}
                onChange={(e) => patchCap('quiz', { maxAttempts: Number(e.target.value) || 3 })}
                className="gob-input mt-0.5 h-7 w-full rounded px-2 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] text-[var(--gob-text-secondary)]">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={capabilities.quiz.requirePoliciesFirst}
                onChange={(e) => patchCap('quiz', { requirePoliciesFirst: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              Policies required first
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={capabilities.quiz.requireVideosFirst}
                onChange={(e) => patchCap('quiz', { requireVideosFirst: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              Videos required first
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={capabilities.quiz.allowHrOverride}
                onChange={(e) => patchCap('quiz', { allowHrOverride: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              Allow HR Override
            </label>
          </div>

          <div className="space-y-2">
            {(capabilities.quiz.questions ?? []).map((q, qIdx) => (
              <div
                key={q.id}
                className="space-y-1.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-[var(--gob-gold)]">Q{qIdx + 1}</span>
                  <input
                    value={q.prompt}
                    onChange={(e) => {
                      const next = [...(capabilities.quiz?.questions ?? [])];
                      next[qIdx] = { ...q, prompt: e.target.value };
                      patchCap('quiz', { questions: next });
                    }}
                    className="gob-input h-7 flex-1 rounded px-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patchCap('quiz', {
                        questions: (capabilities.quiz?.questions ?? []).filter((x) => x.id !== q.id),
                      })
                    }
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {q.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-1">
                      <input
                        type="radio"
                        name={`correct-${q.id}`}
                        checked={q.correctOptionIndex === oIdx}
                        onChange={() => {
                          const next = [...(capabilities.quiz?.questions ?? [])];
                          next[qIdx] = { ...q, correctOptionIndex: oIdx };
                          patchCap('quiz', { questions: next });
                        }}
                        title="Mark as correct answer"
                        className="accent-[var(--gob-gold)]"
                      />
                      <input
                        value={opt}
                        onChange={(e) => {
                          const next = [...(capabilities.quiz?.questions ?? [])];
                          const opts = [...q.options];
                          opts[oIdx] = e.target.value;
                          next[qIdx] = { ...q, options: opts };
                          patchCap('quiz', { questions: next });
                        }}
                        className="gob-input h-6 flex-1 rounded px-1.5 text-[11px]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedKey === 'acknowledgement' && capabilities.acknowledgement?.enabled && (
        <div className="space-y-2 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
          <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">Acknowledgement Configuration</h4>
          <input
            value={capabilities.acknowledgement.title}
            onChange={(e) => patchCap('acknowledgement', { title: e.target.value })}
            placeholder="Title"
            className="gob-input h-7 w-full rounded px-2 text-xs"
          />
          <textarea
            rows={2}
            value={capabilities.acknowledgement.statementText}
            onChange={(e) => patchCap('acknowledgement', { statementText: e.target.value })}
            placeholder="Acknowledgement statement..."
            className="gob-input w-full rounded px-2 py-1.5 text-xs"
          />
          <div className="flex gap-4 text-[11px] text-[var(--gob-text-secondary)]">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={capabilities.acknowledgement.requireTypedName}
                onChange={(e) => patchCap('acknowledgement', { requireTypedName: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              Require Typed Name
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={capabilities.acknowledgement.requireCheckbox}
                onChange={(e) => patchCap('acknowledgement', { requireCheckbox: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              Require Checkbox
            </label>
          </div>
        </div>
      )}

      {selectedKey === 'eSign' && capabilities.eSign?.enabled && (
        <div className="space-y-2 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
          <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">eSign Configuration</h4>
          <input
            value={capabilities.eSign.documentTitle}
            onChange={(e) => patchCap('eSign', { documentTitle: e.target.value })}
            placeholder="Document Title"
            className="gob-input h-7 w-full rounded px-2 text-xs"
          />
          <textarea
            rows={2}
            value={capabilities.eSign.consentText}
            onChange={(e) => patchCap('eSign', { consentText: e.target.value })}
            placeholder="eSign legal consent wording..."
            className="gob-input w-full rounded px-2 py-1.5 text-xs"
          />
        </div>
      )}

      {selectedKey === 'photo' && capabilities.photo?.enabled && (
        <div className="space-y-2 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
          <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">Photo Capability Configuration</h4>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-1.5 text-[11px] text-[var(--gob-text-secondary)]">
              <input
                type="checkbox"
                checked={capabilities.photo.allowCameraCapture}
                onChange={(e) => patchCap('photo', { allowCameraCapture: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              Allow Camera Capture
            </label>
            <div className="flex items-center gap-2 text-[11px] text-[var(--gob-text-secondary)]">
              <span>Max MB</span>
              <input
                type="number"
                min={1}
                max={25}
                value={capabilities.photo.maxSizeMb}
                onChange={(e) => patchCap('photo', { maxSizeMb: Number(e.target.value) || 5 })}
                className="gob-input h-7 w-16 rounded px-2 text-xs"
              />
            </div>
          </div>
          <input
            value={capabilities.photo.instructions ?? ''}
            onChange={(e) => patchCap('photo', { instructions: e.target.value })}
            placeholder="Candidate photo instructions..."
            className="gob-input h-7 w-full rounded px-2 text-xs"
          />
        </div>
      )}

      {selectedKey === 'verification' && capabilities.verification?.enabled && (
        <div className="space-y-2 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">Verification Capability</h4>
            <button
              type="button"
              onClick={() =>
                patchCap('verification', {
                  checks: [
                    ...(capabilities.verification?.checks ?? []),
                    {
                      id: `chk-${Date.now()}`,
                      code: `CHECK_${(capabilities.verification?.checks?.length ?? 0) + 1}`,
                      name: 'New Verification Check',
                      category: 'Verification',
                      mandatory: true,
                    },
                  ],
                })
              }
              className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px]"
            >
              <Plus className="size-3" /> Add Check
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={capabilities.verification.providerName}
              onChange={(e) => patchCap('verification', { providerName: e.target.value })}
              placeholder="Provider Name (e.g., CIBIL, AECB, BGV)"
              className="gob-input h-7 rounded px-2 text-xs"
            />
            <select
              value={capabilities.verification.providerType}
              onChange={(e) => patchCap('verification', { providerType: e.target.value })}
              className="gob-input h-7 rounded px-2 text-xs"
            >
              <option value="Manual">Manual Review</option>
              <option value="API">API Provider</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--gob-text-secondary)]">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={capabilities.verification.enforceCountryConvertGate ?? true}
                onChange={(e) =>
                  patchCap('verification', { enforceCountryConvertGate: e.target.checked })
                }
                className="accent-[var(--gob-gold)]"
              />
              Block Employee ID until Cleared / MD Exception
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={capabilities.verification.requireMdApprovalForException ?? true}
                onChange={(e) =>
                  patchCap('verification', { requireMdApprovalForException: e.target.checked })
                }
                className="accent-[var(--gob-gold)]"
              />
              Require MD Approval Evidence for Exception
            </label>
          </div>
          {(capabilities.verification.checks ?? []).map((chk, idx) => (
            <div
              key={chk.id}
              className="space-y-1.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2"
            >
              <div className="flex items-center gap-2">
                <input
                  value={chk.name}
                  onChange={(e) => {
                    const next = [...(capabilities.verification?.checks ?? [])];
                    next[idx] = { ...chk, name: e.target.value };
                    patchCap('verification', { checks: next });
                  }}
                  className="gob-input h-7 flex-1 rounded px-2 text-xs"
                />
                <input
                  type="number"
                  value={chk.autoClearMinScore ?? ''}
                  onChange={(e) => {
                    const next = [...(capabilities.verification?.checks ?? [])];
                    next[idx] = {
                      ...chk,
                      autoClearMinScore: e.target.value ? Number(e.target.value) : null,
                    };
                    patchCap('verification', { checks: next });
                  }}
                  placeholder="Min score (legacy)"
                  title="Legacy auto-clear minimum score (synced from Rule Engine when enabled)"
                  className="gob-input h-7 w-28 rounded px-2 text-[11px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    patchCap('verification', {
                      checks: (capabilities.verification?.checks ?? []).filter(
                        (x) => x.id !== chk.id,
                      ),
                    })
                  }
                  className="text-red-400"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[10px] text-[var(--gob-text-muted)]">
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={chk.allowZeroScoreClear ?? false}
                    onChange={(e) => {
                      const next = [...(capabilities.verification?.checks ?? [])];
                      next[idx] = { ...chk, allowZeroScoreClear: e.target.checked };
                      patchCap('verification', { checks: next });
                    }}
                    className="accent-[var(--gob-gold)]"
                  />
                  Score 0 = Cleared (No credit history)
                </label>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={chk.blockEmployeeConversion ?? true}
                    onChange={(e) => {
                      const next = [...(capabilities.verification?.checks ?? [])];
                      next[idx] = { ...chk, blockEmployeeConversion: e.target.checked };
                      patchCap('verification', { checks: next });
                    }}
                    className="accent-[var(--gob-gold)]"
                  />
                  Gate Employee Conversion
                </label>
              </div>
            </div>
          ))}

          {(capabilities.verification.providerName.toUpperCase().includes('CIBIL')
            || (capabilities.verification.checks ?? []).some((c) =>
              c.code.toUpperCase().includes('CREDIT') || c.name.toUpperCase().includes('CIBIL'),
            )) && (
            <CibilRuleEngineEditor
              value={capabilities.verification.cibilRuleEngine ?? createDefaultCibilRuleEngine(700)}
              onChange={(next) => {
                const checks = [...(capabilities.verification?.checks ?? [])];
                if (checks[0]) {
                  checks[0] = {
                    ...checks[0],
                    autoClearMinScore: next.clearScoreThreshold,
                    allowZeroScoreClear: next.zeroScoreHandling === 'Clear',
                    requireMdApprovalOnException: next.mdExceptionRequired,
                  };
                }
                patchCap('verification', { cibilRuleEngine: next, checks });
              }}
            />
          )}
        </div>
      )}

      {selectedKey === 'tasks' && capabilities.tasks?.enabled && (
        <div className="space-y-2 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">Task Management Capability</h4>
            <button
              type="button"
              onClick={() =>
                patchCap('tasks', {
                  tasks: [
                    ...(capabilities.tasks?.tasks ?? []),
                    {
                      id: `tsk-${Date.now()}`,
                      code: `TASK_${(capabilities.tasks?.tasks?.length ?? 0) + 1}`,
                      title: 'New Onboarding Task',
                      ownerRole: 'IT Admin',
                      candidateVisible: false,
                      mandatory: true,
                      slaDays: 2,
                      requireEvidence: false,
                      sortOrder: (capabilities.tasks?.tasks?.length ?? 0) + 1,
                    },
                  ],
                })
              }
              className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px]"
            >
              <Plus className="size-3" /> Add Task
            </button>
          </div>
          {(capabilities.tasks.tasks ?? []).map((t, idx) => (
            <div key={t.id} className="flex flex-wrap items-center gap-2 rounded border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2">
              <input
                value={t.title}
                onChange={(e) => {
                  const next = [...(capabilities.tasks?.tasks ?? [])];
                  next[idx] = { ...t, title: e.target.value };
                  patchCap('tasks', { tasks: next });
                }}
                className="gob-input h-7 flex-1 rounded px-2 text-xs"
              />
              <input
                value={t.ownerRole}
                onChange={(e) => {
                  const next = [...(capabilities.tasks?.tasks ?? [])];
                  next[idx] = { ...t, ownerRole: e.target.value };
                  patchCap('tasks', { tasks: next });
                }}
                className="gob-input h-7 w-28 rounded px-2 text-xs"
              />
              <label className="flex items-center gap-1 text-[10px] text-[var(--gob-text-secondary)]">
                <input
                  type="checkbox"
                  checked={t.candidateVisible}
                  onChange={(e) => {
                    const next = [...(capabilities.tasks?.tasks ?? [])];
                    next[idx] = { ...t, candidateVisible: e.target.checked };
                    patchCap('tasks', { tasks: next });
                  }}
                  className="accent-[var(--gob-gold)]"
                />
                Candidate Visible
              </label>
              <button
                type="button"
                onClick={() =>
                  patchCap('tasks', {
                    tasks: (capabilities.tasks?.tasks ?? []).filter((x) => x.id !== t.id),
                  })
                }
                className="text-red-400"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedKey === 'integration' && capabilities.integration?.enabled && (
        <div className="space-y-2 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
          <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">Integration Capability</h4>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={capabilities.integration.integrationType}
              onChange={(e) => patchCap('integration', { integrationType: e.target.value })}
              className="gob-input h-7 rounded px-2 text-xs"
            >
              <option value="EmployeeIdProvisioning">Employee ID Provisioning</option>
              <option value="PayrollSetup">Payroll Module Setup</option>
              <option value="WorkforceSync">Workforce Sync</option>
              <option value="Webhook">External Webhook</option>
            </select>
            <select
              value={capabilities.integration.triggerMode}
              onChange={(e) => patchCap('integration', { triggerMode: e.target.value })}
              className="gob-input h-7 rounded px-2 text-xs"
            >
              <option value="OnApproval">On Approval Gate</option>
              <option value="OnCompletion">On Completion</option>
              <option value="Manual">Manual HR Trigger</option>
            </select>
          </div>
          <input
            value={capabilities.integration.notes ?? ''}
            onChange={(e) => patchCap('integration', { notes: e.target.value })}
            placeholder="Integration notes / target reference..."
            className="gob-input h-7 w-full rounded px-2 text-xs"
          />
        </div>
      )}

      {selectedKey === 'customActivity' && capabilities.customActivity?.enabled && (
        <div className="space-y-2 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
          <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">Custom Activity Configuration</h4>
          <input
            value={capabilities.customActivity.title}
            onChange={(e) => patchCap('customActivity', { title: e.target.value })}
            placeholder="Activity Title"
            className="gob-input h-7 w-full rounded px-2 text-xs"
          />
          <textarea
            rows={2}
            value={capabilities.customActivity.instructions ?? ''}
            onChange={(e) => patchCap('customActivity', { instructions: e.target.value })}
            placeholder="Instructions shown to candidate..."
            className="gob-input w-full rounded px-2 py-1.5 text-xs"
          />
        </div>
      )}
    </div>
  );
}
