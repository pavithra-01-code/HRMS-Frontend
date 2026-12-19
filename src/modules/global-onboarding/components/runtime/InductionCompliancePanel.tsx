import { BookOpen, CheckCircle2, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

import { useGobQuizOverride } from '../../hooks/useGlobalOnboardingRuntime';
import type { GobHrAssignmentWorkspace, GobHrStageWorkspace } from '../../types/runtime.types';

interface InductionCompliancePanelProps {
  assignmentId: string;
  workspace: GobHrAssignmentWorkspace;
  onSelectStage: (stageId: string) => void;
}

function findInductionStage(stages: GobHrStageWorkspace[]) {
  return (
    stages.find((s) => s.stageCode.toUpperCase().includes('INDUCTION')) ??
    stages.find(
      (s) =>
        s.config.capabilities?.quiz?.enabled ||
        (s.config.capabilities?.policies?.enabled &&
          (s.config.capabilities.policies.items?.length ?? 0) > 0),
    )
  );
}

export function InductionCompliancePanel({
  assignmentId,
  workspace,
  onSelectStage,
}: InductionCompliancePanelProps) {
  const quizOverrideMut = useGobQuizOverride();
  const stage = findInductionStage(workspace.stages);
  if (!stage) return null;

  const quizEnabled = stage.config.capabilities?.quiz?.enabled;
  const policies = stage.capabilityState.policies ?? [];
  const policyItems = stage.config.capabilities?.policies?.policies ?? [];
  const hasPolicies =
    (policyItems.length > 0 || policies.length > 0) &&
    stage.config.capabilities?.policies?.enabled !== false;

  if (!quizEnabled && !hasPolicies) return null;

  const attempts = stage.quizAttempts ?? [];
  const best = attempts.reduce((max, a) => Math.max(max, a.scorePercent), 0);
  const passed =
    stage.capabilityState.quizOverride?.hrApprovedOverride ||
    attempts.some((a) => a.passed || a.isHrOverride);
  const canOverride = stage.config.capabilities?.quiz?.allowHrOverride !== false;

  return (
    <div className="space-y-3 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <BookOpen className="mt-0.5 size-4 text-[var(--gob-gold)]" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              Quiz &amp; Policies
            </h3>
            <p className="text-[11px] text-[var(--gob-text-muted)]">
              Induction compliance review (V1 Review → Quiz &amp; Policies).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelectStage(stage.stageId)}
          className="gob-btn-ghost h-7 rounded px-2 text-[11px]"
        >
          Open {stage.stageName}
        </button>
      </div>

      {quizEnabled && (
        <div className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-[var(--gob-text-primary)]">
                {stage.config.capabilities?.quiz?.title || 'Induction Quiz'}
              </p>
              <p className="text-[10px] text-[var(--gob-text-muted)]">
                Attempts: {attempts.length}
                {stage.config.capabilities?.quiz?.maxAttempts
                  ? ` / ${stage.config.capabilities.quiz.maxAttempts}`
                  : ''}
                {stage.capabilityState.quizOverride?.extraAttemptsGranted
                  ? ` · +${stage.capabilityState.quizOverride.extraAttemptsGranted} extra`
                  : ''}
                {' · '}Best score: {best.toFixed(0)}%
                {' · '}
                <span className={passed ? 'text-emerald-300' : 'text-amber-300'}>
                  {passed ? 'Passed' : 'Not passed'}
                </span>
              </p>
            </div>
            {canOverride && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={quizOverrideMut.isPending}
                  onClick={async () => {
                    try {
                      await quizOverrideMut.mutateAsync({
                        assignmentId,
                        stageId: stage.stageId,
                        action: 'RetryGranted',
                        extraAttempts: 2,
                        remarks: 'Granted 2 additional quiz attempts from Review dashboard',
                      });
                      toast.success('Granted +2 quiz attempts.');
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : 'Quiz override failed.');
                    }
                  }}
                  className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded px-2 text-[11px]"
                >
                  <RotateCcw className="size-3" /> Allow Retry
                </button>
                <button
                  type="button"
                  disabled={quizOverrideMut.isPending}
                  onClick={async () => {
                    try {
                      await quizOverrideMut.mutateAsync({
                        assignmentId,
                        stageId: stage.stageId,
                        action: 'Approved',
                        remarks: 'HR approved quiz step from Review dashboard',
                      });
                      toast.success('Quiz step approved by HR.');
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : 'Quiz approval failed.');
                    }
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded bg-emerald-500/20 px-2 text-[11px] text-emerald-300"
                >
                  <CheckCircle2 className="size-3" /> Approve Quiz Step
                </button>
              </div>
            )}
          </div>

          {attempts.length > 0 && (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-[11px]">
                <thead className="text-[var(--gob-text-muted)]">
                  <tr>
                    <th className="px-2 py-1 font-medium">#</th>
                    <th className="px-2 py-1 font-medium">Score</th>
                    <th className="px-2 py-1 font-medium">Result</th>
                    <th className="px-2 py-1 font-medium">When</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((a) => (
                    <tr key={a.id} className="border-t border-[var(--gob-border)]/60">
                      <td className="px-2 py-1">{a.attemptNumber}</td>
                      <td className="px-2 py-1">
                        {a.correctCount}/{a.totalQuestions} ({a.scorePercent.toFixed(0)}%)
                      </td>
                      <td className="px-2 py-1">
                        {a.isHrOverride ? 'HR Override' : a.passed ? 'Passed' : 'Failed'}
                      </td>
                      <td className="px-2 py-1 text-[var(--gob-text-muted)]">
                        {new Date(a.attemptedAtUtc).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {hasPolicies && (
        <div className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] p-3 text-xs">
          <p className="mb-2 font-semibold text-[var(--gob-gold-light)]">
            Policy Acknowledgements ({policies.filter((p) => p.acknowledged).length}/
            {Math.max(policyItems.length, policies.length)})
          </p>
          <div className="space-y-1.5">
            {(policyItems.length > 0
              ? policyItems
              : policies.map((p) => ({
                  id: p.policyId,
                  title: p.policyId,
                  version: '',
                  mandatory: true,
                }))
            ).map((item) => {
              const state = policies.find((p) => p.policyId === item.id);
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--gob-border)]/70 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[var(--gob-text-primary)]">
                      {item.title}
                      {item.version ? ` · v${item.version}` : ''}
                    </p>
                  </div>
                  <span className={state?.acknowledged ? 'text-emerald-300' : 'text-amber-300'}>
                    {state?.acknowledged
                      ? `Acknowledged${state.acknowledgedAtUtc ? ` · ${new Date(state.acknowledgedAtUtc).toLocaleString()}` : ''}`
                      : 'Pending'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
