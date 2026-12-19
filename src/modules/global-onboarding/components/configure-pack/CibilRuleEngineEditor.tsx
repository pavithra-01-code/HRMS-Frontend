import { Plus, Trash2 } from 'lucide-react';

import type {
  GobCibilEligibilityRule,
  GobCibilRuleEngineConfig,
} from '../../types/stageConfiguration.types';

function defaultRules(threshold: number): GobCibilEligibilityRule[] {
  return [
    {
      id: 'rule-gte-clear',
      name: `Score ≥ ${threshold}`,
      enabled: true,
      conditionType: 'ScoreGte',
      minScore: threshold,
      maxScore: null,
      decision: 'Clear',
      mdExceptionRequired: false,
      sortOrder: 1,
    },
    {
      id: 'rule-eq-zero',
      name: 'Score = 0',
      enabled: true,
      conditionType: 'ScoreEq',
      minScore: 0,
      maxScore: 0,
      decision: 'Clear',
      mdExceptionRequired: false,
      sortOrder: 2,
    },
    {
      id: 'rule-below',
      name: `Score > 0 and < ${threshold}`,
      enabled: true,
      conditionType: 'ScoreBetween',
      minScore: 1,
      maxScore: Math.max(0, threshold - 1),
      decision: 'ReviewRequired',
      mdExceptionRequired: true,
      sortOrder: 3,
    },
  ];
}

export function createDefaultCibilRuleEngine(threshold = 700): GobCibilRuleEngineConfig {
  return {
    enabled: true,
    ruleName: 'India CIBIL Eligibility',
    status: 'Active',
    ruleVersion: 1,
    effectiveFrom: new Date().toISOString().slice(0, 10),
    effectiveTo: null,
    clearScoreThreshold: threshold,
    zeroScoreHandling: 'Clear',
    belowThresholdDecision: 'ReviewRequired',
    mdExceptionRequired: true,
    recruiterNotificationEnabled: true,
    manualVerificationOnExtractionFailure: true,
    rules: defaultRules(threshold),
  };
}

export function validateCibilRuleEngine(engine: GobCibilRuleEngineConfig): string[] {
  const errors: string[] = [];
  if (!engine.enabled) return errors;
  if (!engine.ruleName.trim()) errors.push('Rule Name is required.');
  if (engine.clearScoreThreshold < 0 || engine.clearScoreThreshold > 900) {
    errors.push('Clear Score Threshold must be between 0 and 900.');
  }
  const enabledRules = engine.rules.filter((r) => r.enabled);
  if (enabledRules.length === 0) errors.push('At least one enabled eligibility rule is required.');
  for (const rule of enabledRules) {
    if (!rule.name.trim()) errors.push('Every rule must have a name.');
    if (rule.conditionType === 'ScoreBetween' && (rule.minScore == null || rule.maxScore == null || rule.maxScore < rule.minScore)) {
      errors.push(`Rule "${rule.name}" has an invalid score range.`);
    }
  }
  return errors;
}

interface CibilRuleEngineEditorProps {
  value: GobCibilRuleEngineConfig;
  onChange: (next: GobCibilRuleEngineConfig) => void;
}

export function CibilRuleEngineEditor({ value, onChange }: CibilRuleEngineEditorProps) {
  const patch = (partial: Partial<GobCibilRuleEngineConfig>) => onChange({ ...value, ...partial });

  const syncThreshold = (threshold: number) => {
    const nextRules = value.rules.map((rule) => {
      if (rule.id === 'rule-gte-clear' || rule.conditionType === 'ScoreGte') {
        return { ...rule, name: `Score ≥ ${threshold}`, minScore: threshold };
      }
      if (rule.id === 'rule-below' || (rule.conditionType === 'ScoreBetween' && rule.minScore === 1)) {
        return { ...rule, name: `Score > 0 and < ${threshold}`, maxScore: Math.max(0, threshold - 1) };
      }
      return rule;
    });
    patch({ clearScoreThreshold: threshold, rules: nextRules.length ? nextRules : defaultRules(threshold) });
  };

  return (
    <div className="space-y-3 rounded-xl border border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold text-[var(--gob-gold-light)]">CIBIL Eligibility Rule Engine</h4>
          <p className="text-[10px] text-[var(--gob-text-muted)]">
            Configurable thresholds — no hardcoded eligibility in runtime evaluation.
          </p>
        </div>
        <label className="flex items-center gap-1.5 text-[11px] text-[var(--gob-text-secondary)]">
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => patch({ enabled: e.target.checked })}
            className="accent-[var(--gob-gold)]"
          />
          Enable CIBIL Rule Engine
        </label>
      </div>

      {value.enabled && (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              value={value.ruleName}
              onChange={(e) => patch({ ruleName: e.target.value })}
              placeholder="Rule Name"
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            />
            <select
              value={value.status}
              onChange={(e) => patch({ status: e.target.value })}
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            >
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
            </select>
            <input
              type="number"
              value={value.clearScoreThreshold}
              onChange={(e) => syncThreshold(Number(e.target.value || 0))}
              placeholder="Clear Score Threshold"
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            />
            <input
              type="number"
              value={value.ruleVersion}
              onChange={(e) => patch({ ruleVersion: Number(e.target.value || 1) })}
              placeholder="Rule Version"
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            />
            <input
              type="date"
              value={value.effectiveFrom ?? ''}
              onChange={(e) => patch({ effectiveFrom: e.target.value || null })}
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            />
            <input
              type="date"
              value={value.effectiveTo ?? ''}
              onChange={(e) => patch({ effectiveTo: e.target.value || null })}
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] text-[var(--gob-text-secondary)]">
            <label className="flex items-center gap-1.5">
              Zero Score:
              <select
                value={value.zeroScoreHandling}
                onChange={(e) => patch({ zeroScoreHandling: e.target.value })}
                className="gob-input h-7 rounded px-2 text-[11px]"
              >
                <option value="Clear">Clear</option>
                <option value="ReviewRequired">Review Required</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              Below Threshold:
              <select
                value={value.belowThresholdDecision}
                onChange={(e) => patch({ belowThresholdDecision: e.target.value })}
                className="gob-input h-7 rounded px-2 text-[11px]"
              >
                <option value="ReviewRequired">Review Required</option>
                <option value="Clear">Clear</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={value.mdExceptionRequired}
                onChange={(e) => patch({ mdExceptionRequired: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              MD Exception Required
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={value.recruiterNotificationEnabled}
                onChange={(e) => patch({ recruiterNotificationEnabled: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              Recruiter Notification
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={value.manualVerificationOnExtractionFailure}
                onChange={(e) => patch({ manualVerificationOnExtractionFailure: e.target.checked })}
                className="accent-[var(--gob-gold)]"
              />
              Manual Verification on Extraction Failure
            </label>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--gob-border)]">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-[var(--gob-bg-secondary)] text-[10px] uppercase text-[var(--gob-text-muted)]">
                <tr>
                  <th className="px-2 py-1.5">Enabled</th>
                  <th className="px-2 py-1.5">Rule Condition</th>
                  <th className="px-2 py-1.5">Decision</th>
                  <th className="px-2 py-1.5">MD Exception</th>
                  <th className="px-2 py-1.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--gob-border)]">
                {value.rules.map((rule, idx) => (
                  <tr key={rule.id}>
                    <td className="px-2 py-1.5">
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onChange={(e) => {
                          const rules = [...value.rules];
                          rules[idx] = { ...rule, enabled: e.target.checked };
                          patch({ rules });
                        }}
                        className="accent-[var(--gob-gold)]"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        value={rule.name}
                        onChange={(e) => {
                          const rules = [...value.rules];
                          rules[idx] = { ...rule, name: e.target.value };
                          patch({ rules });
                        }}
                        className="gob-input h-7 w-full min-w-[160px] rounded px-2 text-[11px]"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <select
                        value={rule.decision}
                        onChange={(e) => {
                          const rules = [...value.rules];
                          rules[idx] = { ...rule, decision: e.target.value };
                          patch({ rules });
                        }}
                        className="gob-input h-7 rounded px-2 text-[11px]"
                      >
                        <option value="Clear">Clear</option>
                        <option value="ReviewRequired">Review Required</option>
                      </select>
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="checkbox"
                        checked={rule.mdExceptionRequired}
                        onChange={(e) => {
                          const rules = [...value.rules];
                          rules[idx] = { ...rule, mdExceptionRequired: e.target.checked };
                          patch({ rules });
                        }}
                        className="accent-[var(--gob-gold)]"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => patch({ rules: value.rules.filter((r) => r.id !== rule.id) })}
                        className="text-red-400"
                        title="Delete rule"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={() =>
              patch({
                rules: [
                  ...value.rules,
                  {
                    id: `rule-${Date.now()}`,
                    name: 'New Rule',
                    enabled: true,
                    conditionType: 'ScoreBetween',
                    minScore: 1,
                    maxScore: value.clearScoreThreshold - 1,
                    decision: 'ReviewRequired',
                    mdExceptionRequired: true,
                    sortOrder: value.rules.length + 1,
                  },
                ],
              })
            }
            className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px]"
          >
            <Plus className="size-3" /> Add Rule
          </button>
        </>
      )}
    </div>
  );
}
