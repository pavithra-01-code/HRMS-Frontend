import { useState } from 'react';
import { AlertTriangle, Eye, Plus, Trash2 } from 'lucide-react';

import type { GobStage } from '../../types/globalOnboarding.types';
import {
  APPROVAL_ROLES,
  CONDITION_FIELDS,
  CONDITION_OPERATORS,
  DEPENDENCY_MODES,
  VALIDATION_RULE_TYPES,
  type GobApprovalStep,
  type GobConditionGroup,
  type GobConditionRule,
  type GobStageApproval,
  type GobStageDependency,
  type GobStageCompletionCriteria,
  type GobStageInstructions,
  type GobValidationRule,
} from '../../types/stageConfiguration.types';

/* ───────────────────────── 1. VALIDATION RULES EDITOR ───────────────────────── */
export function ValidationRulesEditor({
  rules,
  onChange,
}: {
  rules: GobValidationRule[];
  onChange: (next: GobValidationRule[]) => void;
}) {
  function addRule() {
    onChange([
      ...rules,
      {
        id: `val-${Date.now()}`,
        name: 'New Validation Rule',
        targetType: 'Stage',
        targetCode: '',
        ruleType: 'Required',
        value: '',
        errorMessage: 'This requirement must be satisfied before completing the stage.',
        enabled: true,
      },
    ]);
  }

  function updateRule(id: string, patch: Partial<GobValidationRule>) {
    onChange(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-semibold text-[var(--gob-text-primary)]">
            Stage, Field & Document Validation Rules
          </h4>
          <p className="text-[11px] text-[var(--gob-text-secondary)]">
            Enforced server-side during submission and publishing validation.
          </p>
        </div>
        <button
          type="button"
          onClick={addRule}
          className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium"
        >
          <Plus className="size-3.5" />
          Add Rule
        </button>
      </div>

      {rules.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--gob-border)] p-6 text-center text-xs text-[var(--gob-text-muted)]">
          No custom validation rules configured yet.
        </div>
      ) : (
        <div className="space-y-2">
          {rules.map((rule) => (
            <div key={rule.id} className="gob-card space-y-2.5 rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={rule.name}
                  onChange={(e) => updateRule(rule.id, { name: e.target.value })}
                  className="gob-input h-7 flex-1 rounded-md px-2 text-xs font-medium"
                  placeholder="Rule Name"
                />
                <button
                  type="button"
                  role="switch"
                  aria-checked={rule.enabled}
                  data-checked={rule.enabled ? 'true' : 'false'}
                  onClick={() => updateRule(rule.id, { enabled: !rule.enabled })}
                  className="gob-switch"
                >
                  <span className="gob-switch-thumb" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(rules.filter((r) => r.id !== rule.id))}
                  className="flex size-7 items-center justify-center rounded-md text-[var(--gob-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                <select
                  value={rule.targetType}
                  onChange={(e) => updateRule(rule.id, { targetType: e.target.value })}
                  className="gob-input h-7 rounded-md px-2 text-[11px]"
                >
                  <option value="Stage">Target: Stage</option>
                  <option value="Document">Target: Document</option>
                  <option value="Field">Target: Form Field</option>
                </select>
                <select
                  value={rule.ruleType}
                  onChange={(e) => updateRule(rule.id, { ruleType: e.target.value })}
                  className="gob-input h-7 rounded-md px-2 text-[11px]"
                >
                  {VALIDATION_RULE_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      Rule: {rt}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={rule.value ?? ''}
                  onChange={(e) => updateRule(rule.id, { value: e.target.value })}
                  placeholder="Threshold / Regex / Format..."
                  className="gob-input h-7 rounded-md px-2 text-[11px]"
                />
              </div>

              <input
                type="text"
                value={rule.errorMessage}
                onChange={(e) => updateRule(rule.id, { errorMessage: e.target.value })}
                placeholder="Custom validation error message..."
                className="gob-input h-7 w-full rounded-md px-2 text-[11px]"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── 2. NO-CODE CONDITIONS BUILDER ───────────────────────── */
export function ConditionsBuilder({
  conditions,
  customFieldNames,
  onChange,
}: {
  conditions: GobConditionGroup;
  customFieldNames: string[];
  onChange: (next: GobConditionGroup) => void;
}) {
  const allFields = Array.from(new Set([...CONDITION_FIELDS, ...customFieldNames]));
  const rules = conditions.rules ?? [];

  function buildSummary(combinator: string, list: GobConditionRule[]): string {
    if (list.length === 0) return '';
    return list
      .map((r) => {
        if (r.operator === 'IsEmpty') return `${r.field} is empty`;
        if (r.operator === 'IsNotEmpty') return `${r.field} is not empty`;
        return `${r.field} ${r.operator} "${r.value ?? ''}"`;
      })
      .join(` ${combinator} `);
  }

  function updateAll(combinator: string, nextRules: GobConditionRule[]) {
    onChange({
      combinator,
      rules: nextRules,
      summary: buildSummary(combinator, nextRules) || null,
    });
  }

  function addRule() {
    const next: GobConditionRule = {
      id: `cond-${Date.now()}`,
      field: allFields[0] ?? 'Visa Type',
      operator: 'Equals',
      value: '',
    };
    updateAll(conditions.combinator || 'AND', [...rules, next]);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--gob-text-primary)]">Match</span>
          <select
            value={conditions.combinator || 'AND'}
            onChange={(e) => updateAll(e.target.value, rules)}
            className="gob-input h-7 rounded-md px-2 text-xs font-semibold text-[var(--gob-gold-light)]"
          >
            <option value="AND">ALL conditions (AND)</option>
            <option value="OR">ANY condition (OR)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={addRule}
          className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium"
        >
          <Plus className="size-3.5" />
          Add Condition
        </button>
      </div>

      {rules.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--gob-border)] p-6 text-center text-xs text-[var(--gob-text-muted)]">
          No conditions configured — this stage applies unconditionally to all candidates in the pack.
        </div>
      ) : (
        <div className="space-y-2">
          {rules.map((r, idx) => (
            <div key={r.id} className="gob-card flex flex-wrap items-center gap-2 rounded-xl p-2.5">
              {idx > 0 && (
                <span className="rounded bg-[var(--gob-gold-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--gob-gold-light)]">
                  {conditions.combinator}
                </span>
              )}
              <select
                value={r.field}
                onChange={(e) =>
                  updateAll(
                    conditions.combinator,
                    rules.map((x) => (x.id === r.id ? { ...x, field: e.target.value } : x)),
                  )
                }
                className="gob-input h-7 min-w-[140px] flex-1 rounded-md px-2 text-xs"
              >
                {allFields.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <select
                value={r.operator}
                onChange={(e) =>
                  updateAll(
                    conditions.combinator,
                    rules.map((x) => (x.id === r.id ? { ...x, operator: e.target.value } : x)),
                  )
                }
                className="gob-input h-7 rounded-md px-2 text-xs"
              >
                {CONDITION_OPERATORS.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>

              {r.operator !== 'IsEmpty' && r.operator !== 'IsNotEmpty' && (
                <input
                  type="text"
                  value={r.value ?? ''}
                  onChange={(e) =>
                    updateAll(
                      conditions.combinator,
                      rules.map((x) => (x.id === r.id ? { ...x, value: e.target.value } : x)),
                    )
                  }
                  placeholder="Value..."
                  className="gob-input h-7 min-w-[130px] flex-1 rounded-md px-2 text-xs"
                />
              )}

              <button
                type="button"
                onClick={() =>
                  updateAll(
                    conditions.combinator,
                    rules.filter((x) => x.id !== r.id),
                  )
                }
                className="flex size-7 items-center justify-center rounded-md text-[var(--gob-text-muted)] hover:bg-red-500/15 hover:text-red-400"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {conditions.summary && (
        <div className="rounded-lg border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-3 py-2 text-xs text-[var(--gob-gold-light)]">
          <strong>Rule Summary:</strong> {conditions.summary}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── 3. DEPENDENCIES EDITOR ───────────────────────── */
export function DependenciesEditor({
  currentStageId,
  allStages,
  dependencies,
  onChange,
}: {
  currentStageId: string;
  allStages: GobStage[];
  dependencies: GobStageDependency;
  onChange: (next: GobStageDependency) => void;
}) {
  const otherStages = allStages.filter((s) => s.id !== currentStageId);
  const selectedIds = dependencies.dependsOnStageIds ?? [];

  function toggleStage(stageId: string) {
    const nextIds = selectedIds.includes(stageId)
      ? selectedIds.filter((id) => id !== stageId)
      : [...selectedIds, stageId];
    const names = otherStages.filter((s) => nextIds.includes(s.id)).map((s) => s.name);
    onChange({
      ...dependencies,
      dependsOnStageIds: nextIds,
      summary:
        names.length > 0
          ? `${dependencies.executionMode}: after ${names.join(', ')} (${dependencies.completionRequirement})`
          : null,
    });
  }

  return (
    <div className="space-y-3.5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
            Execution Trigger Mode
          </label>
          <select
            value={dependencies.executionMode || 'Sequential'}
            onChange={(e) => onChange({ ...dependencies, executionMode: e.target.value })}
            className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
          >
            {DEPENDENCY_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
            Prerequisite Completion Requirement
          </label>
          <select
            value={dependencies.completionRequirement || 'Completed'}
            onChange={(e) => onChange({ ...dependencies, completionRequirement: e.target.value })}
            className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
          >
            <option value="Completed">Stage Completed</option>
            <option value="Approved">Stage Approved</option>
            <option value="Submitted">Candidate Submitted</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
          Depends On Stages ({selectedIds.length} selected)
        </label>
        <div className="gob-scrollbar grid max-h-56 gap-1.5 overflow-y-auto rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5 sm:grid-cols-2">
          {otherStages.map((st) => {
            const checked = selectedIds.includes(st.id);
            return (
              <label
                key={st.id}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                  checked
                    ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                    : 'border-[var(--gob-border)] bg-[var(--gob-bg-card)] text-[var(--gob-text-primary)] hover:border-[var(--gob-border-strong)]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStage(st.id)}
                    className="size-3.5 accent-[#D4AF37]"
                  />
                  <span className="truncate">{st.name}</span>
                </span>
                {!st.isEnabled && (
                  <span title="This prerequisite stage is currently disabled" className="text-amber-300">
                    <AlertTriangle className="size-3.5" />
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </div>

      {dependencies.summary && (
        <div className="rounded-lg border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-3 py-2 text-xs text-[var(--gob-gold-light)]">
          {dependencies.summary}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── 4. APPROVALS EDITOR ───────────────────────── */
export function ApprovalsEditor({
  approvals,
  onChange,
}: {
  approvals: GobStageApproval;
  onChange: (next: GobStageApproval) => void;
}) {
  const approvers = approvals.approvers ?? [];

  function addApprover() {
    const next: GobApprovalStep = {
      id: `apr-${Date.now()}`,
      order: approvers.length + 1,
      role: APPROVAL_ROLES[0],
      specificUser: '',
      escalationDays: 2,
    };
    onChange({ ...approvals, approvers: [...approvers, next] });
  }

  return (
    <div className="space-y-3.5">
      <div className="gob-card flex items-center justify-between rounded-xl px-3.5 py-2.5">
        <div>
          <p className="text-xs font-semibold text-[var(--gob-text-primary)]">
            Require Stage Approval Gate
          </p>
          <p className="text-[11px] text-[var(--gob-text-secondary)]">
            Route stage output for formal sign-off before advancing the candidate.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={approvals.approvalRequired}
          data-checked={approvals.approvalRequired ? 'true' : 'false'}
          onClick={() => onChange({ ...approvals, approvalRequired: !approvals.approvalRequired })}
          className="gob-switch"
        >
          <span className="gob-switch-thumb" />
        </button>
      </div>

      {approvals.approvalRequired && (
        <>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Approval Flow Mode
              </label>
              <select
                value={approvals.approvalMode || 'Sequential'}
                onChange={(e) => onChange({ ...approvals, approvalMode: e.target.value })}
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              >
                <option value="Sequential">Sequential (In Order)</option>
                <option value="Parallel">Parallel (All Approvers)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Exception Approver Role
              </label>
              <select
                value={approvals.exceptionApproverRole ?? ''}
                onChange={(e) =>
                  onChange({ ...approvals, exceptionApproverRole: e.target.value || null })
                }
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              >
                <option value="">None</option>
                {APPROVAL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {[
              { key: 'allowRejection' as const, label: 'Allow Rejection' },
              { key: 'allowCorrectionRequest' as const, label: 'Correction Req.' },
              { key: 'requireCommentsOnReject' as const, label: 'Reject Comment' },
              { key: 'allowExceptionApproval' as const, label: 'Exception Gate' },
            ].map((item) => (
              <div
                key={item.key}
                className="gob-card flex h-9 items-center justify-between gap-2 rounded-lg px-2.5"
              >
                <span className="truncate text-[11px] text-[var(--gob-text-primary)]">{item.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={approvals[item.key]}
                  data-checked={approvals[item.key] ? 'true' : 'false'}
                  onClick={() => onChange({ ...approvals, [item.key]: !approvals[item.key] })}
                  className="gob-switch"
                >
                  <span className="gob-switch-thumb" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--gob-text-primary)]">
                Approver Chain ({approvers.length})
              </span>
              <button
                type="button"
                onClick={addApprover}
                className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium"
              >
                <Plus className="size-3.5" />
                Add Approver
              </button>
            </div>

            {approvers.map((step, idx) => (
              <div key={step.id} className="gob-card flex flex-wrap items-center gap-2 rounded-xl p-2.5">
                <span className="font-mono text-[11px] text-[var(--gob-gold)]">#{idx + 1}</span>
                <select
                  value={step.role}
                  onChange={(e) =>
                    onChange({
                      ...approvals,
                      approvers: approvers.map((a) =>
                        a.id === step.id ? { ...a, role: e.target.value } : a,
                      ),
                    })
                  }
                  className="gob-input h-7 min-w-[140px] flex-1 rounded-md px-2 text-xs"
                >
                  {APPROVAL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={step.specificUser ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...approvals,
                      approvers: approvers.map((a) =>
                        a.id === step.id ? { ...a, specificUser: e.target.value } : a,
                      ),
                    })
                  }
                  placeholder="Specific user (optional)"
                  className="gob-input h-7 min-w-[130px] flex-1 rounded-md px-2 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={step.escalationDays ?? 2}
                  onChange={(e) =>
                    onChange({
                      ...approvals,
                      approvers: approvers.map((a) =>
                        a.id === step.id ? { ...a, escalationDays: Number(e.target.value) || 2 } : a,
                      ),
                    })
                  }
                  title="Escalation SLA (days)"
                  className="gob-input h-7 w-16 rounded-md px-2 text-center text-xs"
                />
                <span className="text-[10px] text-[var(--gob-text-muted)]">days</span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...approvals,
                      approvers: approvers
                        .filter((a) => a.id !== step.id)
                        .map((a, i) => ({ ...a, order: i + 1 })),
                    })
                  }
                  className="flex size-7 items-center justify-center rounded-md text-[var(--gob-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ───────────────────────── 5. INSTRUCTIONS EDITOR ───────────────────────── */
export function InstructionsEditor({
  instructions,
  onChange,
}: {
  instructions: GobStageInstructions;
  onChange: (next: GobStageInstructions) => void;
}) {
  const [previewCandidate, setPreviewCandidate] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-semibold text-[var(--gob-text-primary)]">
            Candidate Instructions & Internal HR Notes
          </h4>
          <p className="text-[11px] text-[var(--gob-text-secondary)]">
            Internal HR notes are strictly hidden from candidates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPreviewCandidate((v) => !v)}
          className="gob-btn-ghost inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium"
        >
          <Eye className="size-3.5 text-[var(--gob-gold)]" />
          {previewCandidate ? 'Edit Instructions' : 'Candidate Preview'}
        </button>
      </div>

      {previewCandidate ? (
        <div className="space-y-2.5 rounded-xl border border-[var(--gob-gold-soft-border)] bg-[var(--gob-bg-secondary)] p-4 text-xs">
          <p className="font-semibold text-[var(--gob-gold-light)]">Candidate Portal View</p>
          {instructions.beforeStage && (
            <div>
              <p className="text-[10px] font-semibold text-[var(--gob-text-muted)] uppercase">
                Before Starting
              </p>
              <p className="mt-0.5 text-[var(--gob-text-primary)]">{instructions.beforeStage}</p>
            </div>
          )}
          <div>
            <p className="text-[10px] font-semibold text-[var(--gob-text-muted)] uppercase">
              Stage Guidance
            </p>
            <p className="mt-0.5 text-[var(--gob-text-primary)]">
              {instructions.duringStage || 'No candidate instructions configured yet.'}
            </p>
          </div>
          {instructions.uploadInstructions && (
            <div>
              <p className="text-[10px] font-semibold text-[var(--gob-text-muted)] uppercase">
                Upload Guidelines
              </p>
              <p className="mt-0.5 text-[var(--gob-text-secondary)]">
                {instructions.uploadInstructions}
              </p>
            </div>
          )}
          {instructions.afterSubmission && (
            <div>
              <p className="text-[10px] font-semibold text-[var(--gob-text-muted)] uppercase">
                After Submission
              </p>
              <p className="mt-0.5 text-[var(--gob-text-secondary)]">
                {instructions.afterSubmission}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Display Before Stage
              </label>
              <textarea
                rows={2}
                value={instructions.beforeStage ?? ''}
                onChange={(e) => onChange({ ...instructions, beforeStage: e.target.value || null })}
                placeholder="Preparation notes shown before candidate starts..."
                className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Display After Submission
              </label>
              <textarea
                rows={2}
                value={instructions.afterSubmission ?? ''}
                onChange={(e) =>
                  onChange({ ...instructions, afterSubmission: e.target.value || null })
                }
                placeholder="Confirmation message & next steps..."
                className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
              Main Stage Instructions (Candidate-Facing)
            </label>
            <textarea
              rows={3}
              value={instructions.duringStage ?? ''}
              onChange={(e) => onChange({ ...instructions, duringStage: e.target.value || null })}
              placeholder="Clear step-by-step instructions for candidates..."
              className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
              Document Upload Instructions
            </label>
            <input
              type="text"
              value={instructions.uploadInstructions ?? ''}
              onChange={(e) =>
                onChange({ ...instructions, uploadInstructions: e.target.value || null })
              }
              placeholder="e.g. Upload colour scans in PDF, JPG, or PNG under 5 MB."
              className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-amber-300/90">
              Internal HR Notes (Never Shown to Candidates)
            </label>
            <textarea
              rows={2}
              value={instructions.internalHrNotes ?? ''}
              onChange={(e) =>
                onChange({ ...instructions, internalHrNotes: e.target.value || null })
              }
              placeholder="Verification SOP or internal escalation notes for HR team..."
              className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── 6. COMPLETION CRITERIA EDITOR ────────────────────────────────────────── */
interface CompletionCriteriaEditorProps {
  criteria: GobStageCompletionCriteria;
  onChange: (next: GobStageCompletionCriteria) => void;
}

export function CompletionCriteriaEditor({ criteria, onChange }: CompletionCriteriaEditorProps) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-xs font-semibold text-[var(--gob-text-primary)]">
          Stage Completion Criteria
        </h3>
        <p className="text-[11px] text-[var(--gob-text-secondary)]">
          Control what must be satisfied before this stage is marked complete. Disabled or
          non-applicable stages never block final onboarding completion.
        </p>
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
          Evaluation Mode
        </label>
        <select
          value={criteria.mode}
          onChange={(e) =>
            onChange({
              ...criteria,
              mode: e.target.value as GobStageCompletionCriteria['mode'],
            })
          }
          className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
        >
          <option value="AllRequired">All selected criteria must pass (AND)</option>
          <option value="AnyRequired">Any selected criterion passes (OR)</option>
          <option value="Custom">Custom gate rule</option>
        </select>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {[
          {
            key: 'requireAllMandatoryFields',
            label: 'All Mandatory Form Fields Completed',
          },
          {
            key: 'requireAllMandatoryDocuments',
            label: 'All Required Documents Uploaded',
          },
          {
            key: 'requireDocumentApproval',
            label: 'Uploaded Documents Approved by HR',
          },
          {
            key: 'requireHrReview',
            label: 'HR Review Sign-off Completed',
          },
          {
            key: 'requireApprovalGate',
            label: 'Approval Workflow Completed',
          },
          {
            key: 'requireCandidateAcknowledgement',
            label: 'Candidate Policy Acknowledgement Signed',
          },
          {
            key: 'requireVideoWatched',
            label: 'Induction / Briefing Video Watched',
          },
          {
            key: 'allowOptionalStageSkip',
            label: 'Allow Skipping When Optional / Not Applicable',
          },
          {
            key: 'allowExceptionOverride',
            label: 'Allow Authorized Exception Override',
          },
        ].map((item) => {
          const checked = Boolean(criteria[item.key as keyof GobStageCompletionCriteria]);
          return (
            <label
              key={item.key}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2 text-xs"
            >
              <span className="text-[var(--gob-text-primary)]">{item.label}</span>
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) =>
                  onChange({ ...criteria, [item.key]: e.target.checked })
                }
                className="accent-[var(--gob-gold)]"
              />
            </label>
          );
        })}

        <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3 py-2 text-xs">
          <label className="flex items-center gap-2 text-[var(--gob-text-primary)]">
            <input
              type="checkbox"
              checked={criteria.requireQuizPass}
              onChange={(e) =>
                onChange({
                  ...criteria,
                  requireQuizPass: e.target.checked,
                  minQuizScorePercent: e.target.checked
                    ? (criteria.minQuizScorePercent ?? 80)
                    : null,
                })
              }
              className="accent-[var(--gob-gold)]"
            />
            Require Quiz Pass (%)
          </label>
          {criteria.requireQuizPass && (
            <input
              type="number"
              min={1}
              max={100}
              value={criteria.minQuizScorePercent ?? 80}
              onChange={(e) =>
                onChange({
                  ...criteria,
                  minQuizScorePercent: Number(e.target.value) || 80,
                })
              }
              className="gob-input h-6 w-16 rounded px-1.5 text-center text-xs"
            />
          )}
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
          Completion Gate Summary / Notes
        </label>
        <textarea
          rows={2}
          value={criteria.customSummary ?? ''}
          onChange={(e) => onChange({ ...criteria, customSummary: e.target.value || null })}
          placeholder="Optional note describing completion gate criteria for HR reviewers..."
          className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
        />
      </div>
    </div>
  );
}
