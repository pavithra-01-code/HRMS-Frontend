import { useEffect, useMemo, useState } from 'react';
import { Eye, RefreshCw, Scale, Search, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';

import {
  useGobFetchScreening,
  useGobRunScreening,
  useGobScreeningConfig,
} from '../../hooks/useGlobalOnboardingRuntime';
import type { GobHrStageWorkspace, GobScreeningRunResult } from '../../types/runtime.types';

interface SurepassScreeningPanelProps {
  assignmentId: string;
  stage: GobHrStageWorkspace;
  candidateName: string;
  defaultFatherName?: string;
}

function riskBadgeClass(risk: string) {
  switch (risk.toLowerCase()) {
    case 'none':
      return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
    case 'low':
      return 'border-sky-500/40 bg-sky-500/15 text-sky-300';
    case 'medium':
      return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
    case 'high':
      return 'border-red-500/40 bg-red-500/15 text-red-300';
    default:
      return 'border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] text-[var(--gob-text-secondary)]';
  }
}

export function SurepassScreeningPanel({
  assignmentId,
  stage,
  candidateName,
  defaultFatherName = '',
}: SurepassScreeningPanelProps) {
  const configQuery = useGobScreeningConfig(true);
  const runMut = useGobRunScreening();
  const fetchMut = useGobFetchScreening();

  const [nameOverride, setNameOverride] = useState(candidateName);
  const [fatherName, setFatherName] = useState(defaultFatherName);
  const [stateName, setStateName] = useState('');
  const [districtName, setDistrictName] = useState('');
  const [category, setCategory] = useState<'court' | 'efir' | 'defaulter' | 'comprehensive'>(
    'comprehensive',
  );
  const [checkTypes, setCheckTypes] = useState<string[]>(['court', 'efir', 'defaulter']);
  const [manualRisk, setManualRisk] = useState<'None' | 'Low' | 'Medium' | 'High'>('None');
  const [manualSummary, setManualSummary] = useState('');
  const [detailsItem, setDetailsItem] = useState<GobScreeningRunResult | null>(null);

  useEffect(() => {
    setNameOverride(candidateName);
  }, [candidateName]);

  useEffect(() => {
    setFatherName(defaultFatherName);
  }, [defaultFatherName]);

  const config = configQuery.data;
  const history: GobScreeningRunResult[] = stage.capabilityState.verification?.screenings ?? [];
  const isManualMode = config?.providerMode !== 'Live';

  const enabledKinds = useMemo(() => {
    const configured = (stage.config.capabilities?.verification?.screeningKinds ?? [])
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    const fallback = ['pep', 'ecourtadvance', 'ecourtindividual'];
    const source = configured.length > 0 ? configured : fallback;
    return {
      ecourtAdvance: source.some((k) => k.includes('ecourtadvance') || k === 'ecourt' || k.includes('advance')),
      ecourtIndividual: source.some((k) => k.includes('ecourtindividual') || k.includes('individual')),
      pep: source.some((k) => k === 'pep' || k.includes('pep')),
    };
  }, [stage.config.capabilities?.verification?.screeningKinds]);

  async function runCheck(kind: 'EcourtAdvance' | 'EcourtIndividual' | 'Pep') {
    try {
      const searchCategory =
        kind === 'EcourtIndividual'
          ? checkTypes.length === 3
            ? 'comprehensive'
            : (checkTypes[0] as 'court' | 'efir' | 'defaulter' | 'comprehensive') ?? category
          : undefined;

      await runMut.mutateAsync({
        assignmentId,
        stageId: stage.stageId,
        kind,
        candidateNameOverride: nameOverride.trim() || undefined,
        fatherNameOverride: fatherName.trim() || undefined,
        searchCategory: searchCategory ?? (kind === 'EcourtIndividual' ? category : undefined),
        stateName: stateName.trim() || undefined,
        districtName: districtName.trim() || undefined,
        manualRiskLevel: isManualMode ? manualRisk : undefined,
        manualSummary: isManualMode && manualSummary.trim() ? manualSummary.trim() : undefined,
      });
      toast.success(`${kind} screening executed.`);
      setManualSummary('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Screening failed.');
    }
  }

  async function fetchAsync(item: GobScreeningRunResult) {
    if (!item.externalCaseId) return;
    try {
      await fetchMut.mutateAsync({
        assignmentId,
        stageId: stage.stageId,
        kind: item.kind as 'EcourtAdvance' | 'EcourtIndividual' | 'Pep',
        caseId: item.externalCaseId,
      });
      toast.success(`Fetched screening results for Case ${item.externalCaseId}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to fetch screening results.');
    }
  }

  function toggleCheckType(value: string) {
    setCheckTypes((prev) => {
      if (prev.includes(value)) {
        const next = prev.filter((v) => v !== value);
        return next.length === 0 ? prev : next;
      }
      return [...prev, value];
    });
  }

  const latestByKind = useMemo(() => {
    const map = new Map<string, GobScreeningRunResult>();
    for (const item of history) {
      if (!map.has(item.kind)) map.set(item.kind, item);
    }
    return map;
  }, [history]);

  return (
    <div className="space-y-3 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="size-4 text-[var(--gob-gold)]" />
          <div>
            <h4 className="text-xs font-bold text-[var(--gob-text-primary)]">
              Background Screening (Surepass)
            </h4>
            <p className="text-[11px] text-[var(--gob-text-muted)]">
              {config?.statusMessage ||
                'Run E-Court Advance, E-Court Individual, or PEP checks. Results are informational and do not gate Approve/Convert.'}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
            isManualMode
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
          }`}
        >
          {isManualMode ? (
            <ShieldAlert className="size-3" />
          ) : (
            <ShieldCheck className="size-3" />
          )}
          {isManualMode ? 'Manual / Sandbox Mode' : 'Surepass Live API'}
        </span>
      </div>

      {/* Kind status chips */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { key: 'EcourtAdvance', label: 'E-Court Advance', show: enabledKinds.ecourtAdvance },
          { key: 'EcourtIndividual', label: 'E-Court Individual', show: enabledKinds.ecourtIndividual },
          { key: 'Pep', label: 'PEP Details', show: enabledKinds.pep },
        ]
          .filter((k) => k.show)
          .map((k) => {
            const latest = latestByKind.get(k.key);
            return (
              <span
                key={k.key}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${
                  latest
                    ? riskBadgeClass(latest.riskLevel)
                    : 'border-[var(--gob-border)] text-[var(--gob-text-muted)]'
                }`}
              >
                {k.label}: {latest ? `${latest.status} · ${latest.riskLevel}` : 'Not run'}
              </span>
            );
          })}
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-[10px] font-medium text-[var(--gob-text-muted)]">
            Candidate Legal Name
          </label>
          <input
            value={nameOverride}
            onChange={(e) => setNameOverride(e.target.value)}
            className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-medium text-[var(--gob-text-muted)]">
            Father&apos;s Name (E-Court)
          </label>
          <input
            value={fatherName}
            onChange={(e) => setFatherName(e.target.value)}
            placeholder="Optional — improves match precision"
            className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-medium text-[var(--gob-text-muted)]">
            State
          </label>
          <input
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            placeholder="e.g. Tamil Nadu"
            className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-medium text-[var(--gob-text-muted)]">
            District
          </label>
          <input
            value={districtName}
            onChange={(e) => setDistrictName(e.target.value)}
            placeholder="Optional"
            className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[10px] font-medium text-[var(--gob-text-muted)]">
            E-Court Individual Sections
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'court', label: 'Court' },
              { id: 'efir', label: 'e-FIR' },
              { id: 'defaulter', label: 'Defaulter' },
            ].map((opt) => (
              <label
                key={opt.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-2.5 py-1.5 text-[11px] text-[var(--gob-text-secondary)]"
              >
                <input
                  type="checkbox"
                  checked={checkTypes.includes(opt.id)}
                  onChange={() => toggleCheckType(opt.id)}
                />
                {opt.label}
              </label>
            ))}
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as 'court' | 'efir' | 'defaulter' | 'comprehensive')
              }
              className="gob-input h-8 rounded-lg px-2.5 text-xs"
            >
              <option value="comprehensive">Fallback: Comprehensive</option>
              <option value="court">Fallback: Court Only</option>
              <option value="efir">Fallback: e-FIR Only</option>
              <option value="defaulter">Fallback: Defaulter Only</option>
            </select>
          </div>
        </div>
      </div>

      {isManualMode && (
        <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5 sm:grid-cols-[150px_1fr]">
          <div>
            <label className="mb-1 block text-[10px] text-[var(--gob-text-muted)]">
              Manual Risk Score
            </label>
            <select
              value={manualRisk}
              onChange={(e) =>
                setManualRisk(e.target.value as 'None' | 'Low' | 'Medium' | 'High')
              }
              className="gob-input h-8 w-full rounded-lg px-2 text-xs"
            >
              <option value="None">None (Clear)</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] text-[var(--gob-text-muted)]">
              Offline / Manual Verification Summary
            </label>
            <input
              value={manualSummary}
              onChange={(e) => setManualSummary(e.target.value)}
              placeholder="e.g., Checked eCourts portal manually — zero pending cases found."
              className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
            />
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        {enabledKinds.ecourtAdvance && (
          <button
            type="button"
            disabled={runMut.isPending || (!config?.surepassConfigured && !isManualMode)}
            onClick={() => void runCheck('EcourtAdvance')}
            className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold disabled:opacity-50"
          >
            <Search className="size-3.5" /> Check E-Court Advance
          </button>
        )}
        {enabledKinds.ecourtIndividual && (
          <button
            type="button"
            disabled={runMut.isPending || (!config?.surepassConfigured && !isManualMode)}
            onClick={() => void runCheck('EcourtIndividual')}
            className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold disabled:opacity-50"
          >
            <Search className="size-3.5" /> Check E-Court Individual
          </button>
        )}
        {enabledKinds.pep && (
          <button
            type="button"
            disabled={runMut.isPending || (!config?.surepassConfigured && !isManualMode)}
            onClick={() => void runCheck('Pep')}
            className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold disabled:opacity-50"
          >
            <ShieldCheck className="size-3.5" /> Check PEP
          </button>
        )}
      </div>

      {/* Screening History */}
      {history.length > 0 && (
        <div className="space-y-2 border-t border-[var(--gob-border)] pt-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--gob-text-muted)]">
            Screening Audit History ({history.length})
          </p>
          {history.map((item, i) => (
            <div
              key={`${item.kind}-${item.executedAtUtc}-${i}`}
              className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-2.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--gob-text-primary)]">{item.kind}</span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${riskBadgeClass(item.riskLevel)}`}
                  >
                    Risk: {item.riskLevel}
                  </span>
                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-[var(--gob-text-muted)]">
                    {item.providerMode} · {item.status}
                  </span>
                  {item.matchedRecordsCount > 0 && (
                    <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-[var(--gob-text-muted)]">
                      Matches: {item.matchedRecordsCount}
                    </span>
                  )}
                  {item.externalCaseId && (
                    <span className="font-mono text-[10px] text-[var(--gob-text-muted)]">
                      Case: {item.externalCaseId}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[var(--gob-text-secondary)]">{item.summary}</p>
                <p className="mt-0.5 text-[10px] text-[var(--gob-text-muted)]">
                  By {item.executedBy} · {new Date(item.executedAtUtc).toLocaleString()}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(item.rawPayloadPreview || item.summary) && (
                  <button
                    type="button"
                    onClick={() => setDetailsItem(item)}
                    className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px]"
                  >
                    <Eye className="size-3" /> Details
                  </button>
                )}
                {item.status === 'PendingFetch' && item.externalCaseId && (
                  <button
                    type="button"
                    disabled={fetchMut.isPending}
                    onClick={() => void fetchAsync(item)}
                    className="gob-btn-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold"
                  >
                    <RefreshCw className="size-3" /> Fetch Results
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {detailsItem && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[80vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--gob-border)] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[var(--gob-text-primary)]">
                  {detailsItem.kind} Details
                </p>
                <p className="text-[11px] text-[var(--gob-text-muted)]">
                  {detailsItem.status} · Risk {detailsItem.riskLevel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailsItem(null)}
                className="rounded-lg border border-[var(--gob-border)] p-1.5 text-[var(--gob-text-secondary)]"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="gob-scrollbar max-h-[65vh] overflow-auto p-4 text-xs text-[var(--gob-text-secondary)]">
              <p className="mb-3 text-[var(--gob-text-primary)]">{detailsItem.summary}</p>
              <pre className="whitespace-pre-wrap rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-primary)] p-3 font-mono text-[11px] text-[var(--gob-text-muted)]">
                {detailsItem.rawPayloadPreview || 'No raw payload captured for this run.'}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
