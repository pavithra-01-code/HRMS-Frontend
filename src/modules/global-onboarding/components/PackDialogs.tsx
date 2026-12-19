import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Copy, Plus, RotateCcw, X } from 'lucide-react';

import type {
  CloneGobConfigurationPayload,
  CreateGobConfigurationPayload,
  GobConfigurationDetail,
} from '../types/globalOnboarding.types';

export function CreatePackDialog({
  open,
  defaultCountryCode = 'IN',
  isSubmitting,
  onClose,
  onSubmit,
}: {
  open: boolean;
  defaultCountryCode?: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateGobConfigurationPayload) => Promise<void> | void;
}) {
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState(defaultCountryCode);
  const [countryName, setCountryName] = useState('');
  const [description, setDescription] = useState('');
  const [legalEntityName, setLegalEntityName] = useState('');
  const [departmentScope, setDepartmentScope] = useState('');
  const [employeeTypeScope, setEmployeeTypeScope] = useState('');
  const [seedStarterStages, setSeedStarterStages] = useState(true);

  useEffect(() => {
    if (!open) return;
    setName('');
    setCountryCode(defaultCountryCode);
    setCountryName(
      defaultCountryCode === 'IN' ? 'India' : defaultCountryCode === 'AE' ? 'UAE' : '',
    );
    setDescription('');
    setLegalEntityName('');
    setDepartmentScope('');
    setEmployeeTypeScope('');
    setSeedStarterStages(true);
  }, [open, defaultCountryCode]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !countryCode.trim()) return;
    await onSubmit({
      name: name.trim(),
      countryCode: countryCode.trim().toUpperCase(),
      countryName: countryName.trim() || countryCode.trim().toUpperCase(),
      description: description.trim() || null,
      legalEntityName: legalEntityName.trim() || null,
      departmentScope: departmentScope.trim() || null,
      employeeTypeScope: employeeTypeScope.trim() || null,
      seedStarterStages,
    });
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Create New Onboarding Pack"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[440px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        {/* Compact Drawer Header */}
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              Create New Onboarding Pack
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
              Configure a dedicated flow by country, entity, department, or employee type.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create pack drawer"
            className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-gold-soft-border)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        {/* Scrollable Drawer Body */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="gob-scrollbar flex-1 space-y-3.5 overflow-y-auto p-4">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Pack Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. UAE Executive Onboarding Pack"
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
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
                    else if (val === 'GB' || val === 'UK') setCountryName('United Kingdom');
                    else if (val === 'US') setCountryName('United States');
                    else if (val === 'SG') setCountryName('Singapore');
                  }}
                  placeholder="IN, AE, SG, UK..."
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs uppercase"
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
                  placeholder="India, UAE, Singapore..."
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

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Department
                </label>
                <input
                  type="text"
                  value={departmentScope}
                  onChange={(e) => setDepartmentScope(e.target.value)}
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
                  placeholder="Full-Time, Contract..."
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Policy scope and intended hiring scenario..."
                className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="gob-card flex items-center justify-between gap-2 rounded-lg px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--gob-text-primary)]">
                  Seed Country Starter Stages
                </p>
                <p className="text-[10px] text-[var(--gob-text-muted)]">
                  Pre-populate starter stages when available (India / UAE)
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={seedStarterStages}
                data-checked={seedStarterStages ? 'true' : 'false'}
                onClick={() => setSeedStarterStages((v) => !v)}
                className="gob-switch"
              >
                <span className="gob-switch-thumb" />
              </button>
            </div>
          </div>

          {/* Pinned Drawer Footer */}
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
              disabled={isSubmitting || !name.trim() || !countryCode.trim()}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs"
            >
              <Plus className="size-3.5" />
              {isSubmitting ? 'Creating...' : 'Create Pack'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

export function ClonePackDialog({
  open,
  source,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  open: boolean;
  source: GobConfigurationDetail | undefined;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (payload: CloneGobConfigurationPayload) => Promise<void> | void;
}) {
  const [name, setName] = useState('');
  const [departmentScope, setDepartmentScope] = useState('');
  const [employeeTypeScope, setEmployeeTypeScope] = useState('');

  useEffect(() => {
    if (!open || !source) return;
    setName(`${source.name} (Copy)`);
    setDepartmentScope(source.departmentScope ?? '');
    setEmployeeTypeScope(source.employeeTypeScope ?? '');
  }, [open, source]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !source || typeof document === 'undefined') return null;
  const currentSource = source;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await onSubmit({
      name: name.trim(),
      countryCode: currentSource.countryCode,
      countryName: currentSource.countryName,
      departmentScope: departmentScope.trim() || null,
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
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">Clone Pack</h3>
            <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
              Duplicate all {source.stages.length} configured stages into a new pack.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close clone pack drawer"
            className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-gold-soft-border)] hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="gob-scrollbar flex-1 space-y-3.5 overflow-y-auto p-4">
            <div className="rounded-lg border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] px-3 py-2 text-[11px] text-[var(--gob-gold-light)]">
              Source: <strong>{source.name}</strong> ({source.countryName})
            </div>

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
                  Department Scope
                </label>
                <input
                  type="text"
                  value={departmentScope}
                  onChange={(e) => setDepartmentScope(e.target.value)}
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
              disabled={isSubmitting || !name.trim()}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs"
            >
              <Copy className="size-3.5" />
              {isSubmitting ? 'Cloning...' : 'Clone Pack'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

export function ResetFlowDialog({
  open,
  configuration,
  isResetting,
  onClose,
  onConfirm,
}: {
  open: boolean;
  configuration: GobConfigurationDetail | undefined;
  isResetting?: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}) {
  if (!open || !configuration || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Reset onboarding flow to default"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme w-full max-w-md overflow-hidden rounded-2xl border border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
            Reset {configuration.countryName} Flow to Default?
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
            This will restore the draft stages of{' '}
            <strong className="text-[var(--gob-text-primary)]">{configuration.name}</strong> back to
            the starter {configuration.countryName} configuration.
          </p>
          <ul className="list-disc space-y-1 pl-4 text-[11px] text-[var(--gob-text-muted)]">
            <li>Other country flows will not be affected.</li>
            <li>Previously published historical versions remain intact.</li>
            <li>Existing HRMS Onboarding module data is completely untouched.</li>
          </ul>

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
              disabled={isResetting}
              onClick={() => void onConfirm()}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs"
            >
              <RotateCcw className="size-3.5" />
              {isResetting ? 'Resetting...' : 'Confirm Reset'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
