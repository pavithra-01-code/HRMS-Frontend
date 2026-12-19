import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Archive,
  CheckCircle2,
  Clock,
  Copy,
  FileJson,
  FileText,
  History,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

import type {
  CloneGobConfigurationPayload,
  GobAuditLog,
  GobConfigurationSummary,
  GobStarterTemplate,
  GobVersion,
  ImportGobStagePayload,
  ImportGobTemplatePayload,
  UseGobTemplatePayload,
} from '../types/globalOnboarding.types';
import { CountryFlagIcon, PackStatusBadge } from './PackStatusBadge';

function useEscapeClose(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/* ───────────────────────── 1. USE STARTER TEMPLATE DRAWER ───────────────────────── */
export function UseTemplateDrawer({
  template,
  open,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  template: GobStarterTemplate | null;
  open: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (templateCode: string, payload: UseGobTemplatePayload) => Promise<void> | void;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [countryCode, setCountryCode] = useState('IN');
  const [countryName, setCountryName] = useState('India');
  const [legalEntityName, setLegalEntityName] = useState('');
  const [employeeTypeScope, setEmployeeTypeScope] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!open || !template) return;
    setName(`${template.name} Draft`);
    setCode('');
    setCountryCode(template.countryCode === 'GL' ? 'IN' : template.countryCode);
    setCountryName(template.countryCode === 'GL' ? 'India' : template.countryName);
    setLegalEntityName('');
    setEmployeeTypeScope('');
    setDescription(template.description);
  }, [open, template]);

  useEscapeClose(open, onClose);
  if (!open || !template || typeof document === 'undefined') return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!template || !name.trim()) return;
    await onSubmit(template.templateCode, {
      name: name.trim(),
      code: code.trim() || null,
      countryCode: countryCode.trim().toUpperCase() || template.countryCode,
      countryName: countryName.trim() || template.countryName,
      description: description.trim() || null,
      legalEntityName: legalEntityName.trim() || null,
      employeeTypeScope: employeeTypeScope.trim() || null,
    });
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Use ${template.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[460px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <CountryFlagIcon countryCode={template.countryCode} size="md" />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-[var(--gob-text-primary)]">
                Use {template.name}
              </h3>
              <p className="text-[11px] text-[var(--gob-text-secondary)]">
                Creates an editable Draft pack with {template.stageCount} starter stages.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close use template drawer"
            className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="gob-scrollbar flex-1 space-y-3.5 overflow-y-auto p-4">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                New Pack Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Pack Code (Optional)
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Auto-generated"
                  className="gob-input h-8 w-full rounded-lg px-2.5 font-mono text-xs uppercase"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Country Code *
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={countryCode}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setCountryCode(val);
                    if (val === 'IN') setCountryName('India');
                    else if (val === 'AE') setCountryName('UAE');
                    else if (val === 'SG') setCountryName('Singapore');
                    else if (val === 'UK' || val === 'GB') setCountryName('United Kingdom');
                    else if (val === 'US') setCountryName('United States');
                  }}
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Country Name
                </label>
                <input
                  type="text"
                  value={countryName}
                  onChange={(e) => setCountryName(e.target.value)}
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Employee Type
                </label>
                <input
                  type="text"
                  value={employeeTypeScope}
                  onChange={(e) => setEmployeeTypeScope(e.target.value)}
                  placeholder="Full-Time, Contract..."
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Legal Entity
              </label>
              <input
                type="text"
                value={legalEntityName}
                onChange={(e) => setLegalEntityName(e.target.value)}
                placeholder="Optional legal entity scope"
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              />
            </div>

            {/* Included Stages Preview */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[var(--gob-text-secondary)]">
                Included Stages ({template.stageCount})
              </p>
              <div className="gob-scrollbar max-h-52 space-y-1 overflow-y-auto rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-primary)] p-2">
                {template.stages.map((st, idx) => (
                  <div
                    key={st.stageCode}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[var(--gob-bg-card)] px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="font-mono text-[10px] text-[var(--gob-gold)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate font-medium text-[var(--gob-text-primary)]">
                        {st.name}
                      </span>
                    </div>
                    {st.isConditional && (
                      <span className="shrink-0 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0 text-[9px] text-amber-300">
                        Conditional
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              className="gob-btn-ghost h-8 rounded-lg px-3 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs"
            >
              <Plus className="size-3.5" />
              {isSubmitting ? 'Creating Draft...' : 'Create Draft & Configure'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

/* ───────────────────────── 2. IMPORT TEMPLATE DRAWER ───────────────────────── */
export function ImportTemplateDrawer({
  templates,
  open,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  templates: GobStarterTemplate[];
  open: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (payload: ImportGobTemplatePayload) => Promise<void> | void;
}) {
  const [mode, setMode] = useState<'template' | 'json'>('template');
  const [selectedTemplateCode, setSelectedTemplateCode] = useState('INDIA_STARTER');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [countryCode, setCountryCode] = useState('IN');
  const [countryName, setCountryName] = useState('India');
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [parsedStages, setParsedStages] = useState<ImportGobStagePayload[] | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode('template');
    const first = templates[0];
    setSelectedTemplateCode(first?.templateCode ?? 'INDIA_STARTER');
    setName(first ? `${first.name} (Imported)` : 'Imported Onboarding Pack');
    setCode('');
    setCountryCode(first?.countryCode && first.countryCode !== 'GL' ? first.countryCode : 'IN');
    setCountryName(first?.countryName && first.countryCode !== 'GL' ? first.countryName : 'India');
    setJsonText('');
    setJsonError(null);
    setParsedStages(null);
  }, [open, templates]);

  useEscapeClose(open, onClose);
  if (!open || typeof document === 'undefined') return null;

  function validateJsonInput(raw: string) {
    setJsonText(raw);
    setJsonError(null);
    setParsedStages(null);
    if (!raw.trim()) return;
    try {
      const obj = JSON.parse(raw) as {
        name?: string;
        code?: string;
        countryCode?: string;
        countryName?: string;
        stages?: ImportGobStagePayload[];
      };
      if (!obj || typeof obj !== 'object') {
        setJsonError('JSON root must be an object with a "stages" array.');
        return;
      }
      if (!Array.isArray(obj.stages) || obj.stages.length === 0) {
        setJsonError('JSON must contain a non-empty "stages" array.');
        return;
      }
      const seen = new Set<string>();
      for (const st of obj.stages) {
        if (!st?.name || typeof st.name !== 'string') {
          setJsonError('Every stage must have a non-empty string "name".');
          return;
        }
        if (st.stageCode) {
          const upper = st.stageCode.trim().toUpperCase();
          if (seen.has(upper)) {
            setJsonError(`Duplicate stageCode "${upper}" detected.`);
            return;
          }
          seen.add(upper);
        }
      }
      if (obj.name && !name.trim()) setName(obj.name);
      if (obj.countryCode) setCountryCode(obj.countryCode.toUpperCase());
      if (obj.countryName) setCountryName(obj.countryName);
      setParsedStages(obj.stages);
    } catch {
      setJsonError('Invalid JSON syntax. Please verify brackets and quotes.');
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json')) {
      setJsonError('Only .json onboarding template files are supported.');
      return;
    }
    const text = await file.text();
    validateJsonInput(text);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !countryCode.trim()) return;
    if (mode === 'json' && (!parsedStages || jsonError)) return;
    await onSubmit({
      sourceTemplateCode: mode === 'template' ? selectedTemplateCode : null,
      name: name.trim(),
      code: code.trim() || null,
      countryCode: countryCode.trim().toUpperCase(),
      countryName: countryName.trim() || countryCode.trim().toUpperCase(),
      stages: mode === 'json' ? parsedStages : null,
    });
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Import Onboarding Template"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[460px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              Import Onboarding Template
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
              Import a starter pack or validated JSON definition as a new Draft.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import template drawer"
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="gob-scrollbar flex-1 space-y-3.5 overflow-y-auto p-4">
            {/* Source Switcher */}
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-primary)] p-1">
              <button
                type="button"
                onClick={() => setMode('template')}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors ${
                  mode === 'template'
                    ? 'bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                    : 'text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]'
                }`}
              >
                <Layers className="size-3.5" />
                Built-in Template
              </button>
              <button
                type="button"
                onClick={() => setMode('json')}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors ${
                  mode === 'json'
                    ? 'bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                    : 'text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]'
                }`}
              >
                <FileJson className="size-3.5" />
                JSON File / Paste
              </button>
            </div>

            {mode === 'template' ? (
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Select Source Template
                </label>
                <div className="space-y-1.5">
                  {templates.map((tpl) => {
                    const selected = selectedTemplateCode === tpl.templateCode;
                    return (
                      <button
                        key={tpl.templateCode}
                        type="button"
                        onClick={() => {
                          setSelectedTemplateCode(tpl.templateCode);
                          setName(`${tpl.name} (Imported)`);
                          if (tpl.countryCode !== 'GL') {
                            setCountryCode(tpl.countryCode);
                            setCountryName(tpl.countryName);
                          }
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                          selected
                            ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)]'
                            : 'border-[var(--gob-border)] bg-[var(--gob-bg-card)] hover:border-[var(--gob-border-strong)]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CountryFlagIcon countryCode={tpl.countryCode} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[var(--gob-text-primary)]">
                              {tpl.name}
                            </p>
                            <p className="truncate text-[10px] text-[var(--gob-text-secondary)]">
                              {tpl.description}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-[var(--gob-gold-light)]">
                          {tpl.stageCount} stages
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                    Upload or Paste Template JSON
                  </label>
                  <label className="gob-btn-outline-gold inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-2 text-[10px] font-medium">
                    <Upload className="size-3" />
                    Choose .json
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={(e) => void handleFileUpload(e)}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={6}
                  value={jsonText}
                  onChange={(e) => validateJsonInput(e.target.value)}
                  placeholder='{"name":"UK Standard","countryCode":"UK","stages":[{"name":"Offer Acceptance","stageType":"Approval"}]}'
                  className="gob-input w-full rounded-lg px-2.5 py-2 font-mono text-[11px]"
                />
                {jsonError && (
                  <p className="rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-300">
                    {jsonError}
                  </p>
                )}
                {parsedStages && !jsonError && (
                  <p className="flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-300">
                    <CheckCircle2 className="size-3.5" />
                    Validated {parsedStages.length} stage(s) ready to import as Draft.
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                New Pack Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Pack Code
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Auto"
                  className="gob-input h-8 w-full rounded-lg px-2 font-mono text-xs uppercase"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Country *
                </label>
                <input
                  type="text"
                  required
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                  className="gob-input h-8 w-full rounded-lg px-2 text-xs uppercase"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Country Name
                </label>
                <input
                  type="text"
                  value={countryName}
                  onChange={(e) => setCountryName(e.target.value)}
                  className="gob-input h-8 w-full rounded-lg px-2 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              className="gob-btn-ghost h-8 rounded-lg px-3 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                isSubmitting ||
                !name.trim() ||
                !countryCode.trim() ||
                (mode === 'json' && (!parsedStages || Boolean(jsonError)))
              }
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs"
            >
              <Upload className="size-3.5" />
              {isSubmitting ? 'Importing...' : 'Import as Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

/* ───────────────────────── 3. CLONE PACK SELECTOR DRAWER ───────────────────────── */
export function PackCloneSelectorDrawer({
  packs,
  initialPack,
  open,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  packs: GobConfigurationSummary[];
  initialPack: GobConfigurationSummary | null;
  open: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (sourceId: string, payload: CloneGobConfigurationPayload) => Promise<void> | void;
}) {
  const [sourceId, setSourceId] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [countryName, setCountryName] = useState('');
  const [legalEntityName, setLegalEntityName] = useState('');
  const [employeeTypeScope, setEmployeeTypeScope] = useState('');

  useEffect(() => {
    if (!open) return;
    const chosen = initialPack ?? packs[0] ?? null;
    if (!chosen) return;
    setSourceId(chosen.id);
    setName(`${chosen.name} (Copy)`);
    setCode('');
    setCountryCode(chosen.countryCode);
    setCountryName(chosen.countryName);
    setLegalEntityName(chosen.legalEntityName ?? '');
    setEmployeeTypeScope(chosen.employeeTypeScope ?? '');
  }, [open, initialPack, packs]);

  useEscapeClose(open, onClose);
  if (!open || typeof document === 'undefined') return null;

  const selectedSource = packs.find((p) => p.id === sourceId) ?? initialPack;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!sourceId || !name.trim()) return;
    await onSubmit(sourceId, {
      name: name.trim(),
      code: code.trim() || null,
      countryCode: countryCode.trim().toUpperCase() || null,
      countryName: countryName.trim() || null,
      legalEntityName: legalEntityName.trim() || null,
      employeeTypeScope: employeeTypeScope.trim() || null,
    });
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Clone Onboarding Pack"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[440px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              Clone Onboarding Pack
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
              Copies stages & rules into a new Draft without cloning candidate assignments.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close clone drawer"
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="gob-scrollbar flex-1 space-y-3.5 overflow-y-auto p-4">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Source Pack *
              </label>
              <select
                value={sourceId}
                onChange={(e) => {
                  const next = packs.find((p) => p.id === e.target.value);
                  setSourceId(e.target.value);
                  if (next) {
                    setName(`${next.name} (Copy)`);
                    setCountryCode(next.countryCode);
                    setCountryName(next.countryName);
                    setLegalEntityName(next.legalEntityName ?? '');
                    setEmployeeTypeScope(next.employeeTypeScope ?? '');
                  }
                }}
                className="gob-input h-8 w-full rounded-lg px-2 text-xs"
              >
                {packs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code} · {p.totalStageCount} stages)
                  </option>
                ))}
              </select>
            </div>

            {selectedSource && (
              <div className="rounded-lg border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-3 py-2 text-[11px] text-[var(--gob-gold-light)]">
                Will copy all <strong>{selectedSource.totalStageCount}</strong> configured stages
                into a fresh editable Draft.
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                New Pack Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  New Pack Code
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Auto-generated"
                  className="gob-input h-8 w-full rounded-lg px-2.5 font-mono text-xs uppercase"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Country Code
                </label>
                <input
                  type="text"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Legal Entity
                </label>
                <input
                  type="text"
                  value={legalEntityName}
                  onChange={(e) => setLegalEntityName(e.target.value)}
                  placeholder="Optional"
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Employee Type
                </label>
                <input
                  type="text"
                  value={employeeTypeScope}
                  onChange={(e) => setEmployeeTypeScope(e.target.value)}
                  placeholder="Optional"
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              className="gob-btn-ghost h-8 rounded-lg px-3 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !sourceId || !name.trim()}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs"
            >
              <Copy className="size-3.5" />
              {isSubmitting ? 'Cloning...' : 'Clone as Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

/* ───────────────────────── 4. VERSION HISTORY DRAWER ───────────────────────── */
export function PackVersionHistoryDrawer({
  pack,
  versions,
  isLoading,
  canConfigure,
  isRestoring,
  open,
  onClose,
  onRestoreVersion,
}: {
  pack: GobConfigurationSummary | null;
  versions: GobVersion[];
  isLoading: boolean;
  canConfigure: boolean;
  isRestoring?: boolean;
  open: boolean;
  onClose: () => void;
  onRestoreVersion: (pack: GobConfigurationSummary, version: GobVersion) => Promise<void> | void;
}) {
  useEscapeClose(open, onClose);
  if (!open || !pack || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Version History for ${pack.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[460px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-[var(--gob-text-primary)]">
              Version History
            </h3>
            <p className="mt-0.5 truncate text-[11px] text-[var(--gob-text-secondary)]">
              {pack.name} ({pack.code})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history drawer"
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <div className="gob-scrollbar flex-1 space-y-2.5 overflow-y-auto p-4">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)]"
              />
            ))
          ) : versions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--gob-border)] p-8 text-center">
              <FileText className="mx-auto mb-2 size-6 text-[var(--gob-text-muted)]" />
              <p className="text-xs font-medium text-[var(--gob-text-primary)]">
                No published versions yet
              </p>
              <p className="mt-1 text-[11px] text-[var(--gob-text-secondary)]">
                Publish this pack from Configure Flow to create an immutable version snapshot.
              </p>
            </div>
          ) : (
            versions.map((ver) => (
              <div key={ver.id} className="gob-card space-y-2 rounded-xl p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--gob-gold-light)]">
                      v{ver.versionNumber}.0
                    </span>
                    <PackStatusBadge status={ver.status} />
                  </div>
                  <span className="text-[10px] text-[var(--gob-text-muted)]">
                    {ver.stageCount ? `${ver.stageCount} stages` : 'Snapshot'}
                  </span>
                </div>

                <p className="text-xs text-[var(--gob-text-secondary)]">
                  {ver.changeSummary || 'Published snapshot'}
                </p>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--gob-border)] pt-2 text-[10px] text-[var(--gob-text-muted)]">
                  <span>
                    By <strong className="text-[var(--gob-text-secondary)]">{ver.publishedByName || 'HR Admin'}</strong> ·{' '}
                    {formatDateTime(ver.publishedAtUtc)}
                  </span>

                  {canConfigure && (
                    <button
                      type="button"
                      disabled={isRestoring}
                      onClick={() => void onRestoreVersion(pack, ver)}
                      className="gob-btn-outline-gold inline-flex h-6 items-center gap-1 rounded-md px-2 text-[10px] font-medium disabled:opacity-40"
                    >
                      <RotateCcw className="size-3" />
                      Restore as Draft
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end border-t border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="gob-btn-gold h-8 rounded-lg px-4 text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ───────────────────────── 5. AUDIT HISTORY DRAWER ───────────────────────── */
export function PackAuditHistoryDrawer({
  pack,
  logs,
  isLoading,
  open,
  onClose,
}: {
  pack: GobConfigurationSummary | null;
  logs: GobAuditLog[];
  isLoading: boolean;
  open: boolean;
  onClose: () => void;
}) {
  useEscapeClose(open, onClose);
  if (!open || !pack || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Audit History for ${pack.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[460px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-[var(--gob-text-primary)]">
              Audit History
            </h3>
            <p className="mt-0.5 truncate text-[11px] text-[var(--gob-text-secondary)]">
              {pack.name} ({pack.code})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audit history drawer"
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <div className="gob-scrollbar flex-1 space-y-2 overflow-y-auto p-4">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)]"
              />
            ))
          ) : logs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--gob-border)] p-8 text-center">
              <History className="mx-auto mb-2 size-6 text-[var(--gob-text-muted)]" />
              <p className="text-xs text-[var(--gob-text-secondary)]">
                No audit entries recorded for this pack yet.
              </p>
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="gob-card rounded-lg px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--gob-gold-light)]">
                    {log.action}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-[var(--gob-text-muted)]">
                    <Clock className="size-2.5" />
                    {formatDateTime(log.createdDate)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--gob-text-primary)]">{log.summary}</p>
                <p className="mt-1 text-[10px] text-[var(--gob-text-muted)]">
                  Actor: {log.actorName || 'System'}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end border-t border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="gob-btn-gold h-8 rounded-lg px-4 text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ───────────────────────── 6. ARCHIVE / DELETE CONFIRMATION DIALOGS ───────────────────────── */
export function ArchivePackDialog({
  pack,
  open,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  pack: GobConfigurationSummary | null;
  open: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (pack: GobConfigurationSummary) => Promise<void> | void;
}) {
  useEscapeClose(open, onClose);
  if (!open || !pack || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Archive onboarding pack"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme w-full max-w-md overflow-hidden rounded-2xl border border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
            Archive Onboarding Pack?
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)]"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-3 p-5 text-xs text-[var(--gob-text-secondary)]">
          <p>
            Archiving <strong className="text-[var(--gob-text-primary)]">{pack.name}</strong> (
            <code className="font-mono">{pack.code}</code>) removes it from new candidate
            assignments while preserving all version snapshots and audit history.
          </p>
          <p className="text-[11px] text-[var(--gob-text-muted)]">
            You can restore this pack at any time from the Pack Management screen.
          </p>
          <div className="flex justify-end gap-2 border-t border-[var(--gob-border)] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="gob-btn-ghost h-8 rounded-lg px-3.5 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void onConfirm(pack)}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs"
            >
              <Archive className="size-3.5" />
              {isSubmitting ? 'Archiving...' : 'Archive Pack'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function DeleteDraftPackDialog({
  pack,
  open,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  pack: GobConfigurationSummary | null;
  open: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (pack: GobConfigurationSummary) => Promise<void> | void;
}) {
  useEscapeClose(open, onClose);
  if (!open || !pack || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Delete draft onboarding pack"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme w-full max-w-md overflow-hidden rounded-2xl border border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
            Delete Draft Pack?
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)]"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-3 p-5 text-xs text-[var(--gob-text-secondary)]">
          <p>
            Are you sure you want to delete draft pack{' '}
            <strong className="text-[var(--gob-text-primary)]">{pack.name}</strong> (
            <code className="font-mono">{pack.code}</code>)? Only unpublished drafts can be deleted.
          </p>
          <div className="flex justify-end gap-2 border-t border-[var(--gob-border)] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="gob-btn-ghost h-8 rounded-lg px-3.5 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void onConfirm(pack)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/20 px-4 text-xs font-semibold text-red-300 hover:bg-red-500/30 disabled:opacity-40"
            >
              <Trash2 className="size-3.5" />
              {isSubmitting ? 'Deleting...' : 'Delete Draft'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
