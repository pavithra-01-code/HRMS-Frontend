import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  FolderPlus,
  Lock,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  X,
} from 'lucide-react';

import {
  FORM_FIELD_TYPES,
  type GobFormField,
  type GobFormSectionConfig,
} from '../../types/stageConfiguration.types';

interface DynamicFormBuilderProps {
  fields: GobFormField[];
  sections: string[];
  sectionConfigs?: GobFormSectionConfig[];
  onChangeFields: (next: GobFormField[]) => void;
  onChangeSections: (next: string[]) => void;
  onChangeSectionConfigs?: (next: GobFormSectionConfig[]) => void;
}

function toFieldCode(label: string): string {
  return label
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

function toSectionKey(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'section';
}

export function DynamicFormBuilder({
  fields,
  sections,
  sectionConfigs,
  onChangeFields,
  onChangeSections,
  onChangeSectionConfigs,
}: DynamicFormBuilderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingField, setEditingField] = useState<GobFormField | null>(null);
  const [defaultAddSection, setDefaultAddSection] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [newSection, setNewSection] = useState('');
  const [newSectionRepeatable, setNewSectionRepeatable] = useState(false);
  const [renamingSection, setRenamingSection] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const availableSections = sections.length > 0 ? sections : ['General'];

  // Always keep a normalized GobFormSectionConfig[] aligned with availableSections
  const effectiveSectionConfigs = useMemo<GobFormSectionConfig[]>(() => {
    const byTitle = new Map(
      (sectionConfigs ?? []).map((sc) => [sc.title.toLowerCase(), sc]),
    );
    return availableSections.map((title, idx) => {
      const existing = byTitle.get(title.toLowerCase());
      if (existing) return { ...existing, title, sortOrder: idx + 1 };
      return {
        id: `sec-${toSectionKey(title)}-${idx + 1}`,
        key: toSectionKey(title),
        title,
        description: null,
        repeatable: false,
        minItems: 0,
        maxItems: 1,
        enabled: true,
        conditionSummary: null,
        sortOrder: idx + 1,
      };
    });
  }, [availableSections, sectionConfigs]);

  function commitSectionConfigs(nextConfigs: GobFormSectionConfig[]) {
    const normalized = nextConfigs.map((sc, idx) => ({ ...sc, sortOrder: idx + 1 }));
    onChangeSections(normalized.map((sc) => sc.title));
    onChangeSectionConfigs?.(normalized);
  }

  function handleSaveField(field: GobFormField) {
    const exists = fields.some((f) => f.id === field.id);
    if (exists) {
      onChangeFields(fields.map((f) => (f.id === field.id ? field : f)));
    } else {
      onChangeFields([...fields, { ...field, sortOrder: fields.length + 1 }]);
    }
    if (!availableSections.some((s) => s.toLowerCase() === field.section.toLowerCase())) {
      commitSectionConfigs([
        ...effectiveSectionConfigs,
        {
          id: `sec-${Date.now()}`,
          key: toSectionKey(field.section),
          title: field.section,
          description: null,
          repeatable: false,
          minItems: 0,
          maxItems: 1,
          enabled: true,
          conditionSummary: null,
          sortOrder: effectiveSectionConfigs.length + 1,
        },
      ]);
    }
    setDrawerOpen(false);
    setEditingField(null);
  }

  function handleDuplicate(field: GobFormField) {
    onChangeFields([
      ...fields,
      {
        ...field,
        id: `fld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: `${field.label} (Copy)`,
        code: `${field.code}_COPY`,
        sortOrder: fields.length + 1,
      },
    ]);
  }

  function handleAddSection() {
    const clean = newSection.trim();
    if (!clean || availableSections.some((s) => s.toLowerCase() === clean.toLowerCase())) return;
    commitSectionConfigs([
      ...effectiveSectionConfigs,
      {
        id: `sec-${toSectionKey(clean)}-${Date.now().toString(36).slice(-4)}`,
        key: toSectionKey(clean),
        title: clean,
        description: newSectionRepeatable
          ? `Repeatable ${clean} entries`
          : null,
        repeatable: newSectionRepeatable,
        minItems: 0,
        maxItems: newSectionRepeatable ? 10 : 1,
        enabled: true,
        conditionSummary: null,
        sortOrder: effectiveSectionConfigs.length + 1,
      },
    ]);
    setNewSection('');
    setNewSectionRepeatable(false);
  }

  function handleToggleRepeatable(secTitle: string) {
    commitSectionConfigs(
      effectiveSectionConfigs.map((sc) =>
        sc.title === secTitle
          ? {
              ...sc,
              repeatable: !sc.repeatable,
              maxItems: !sc.repeatable ? Math.max(5, sc.maxItems || 10) : 1,
            }
          : sc,
      ),
    );
  }

  function handleMoveSection(idx: number, delta: number) {
    const target = idx + delta;
    if (target < 0 || target >= effectiveSectionConfigs.length) return;
    const next = [...effectiveSectionConfigs];
    const [moved] = next.splice(idx, 1);
    if (!moved) return;
    next.splice(target, 0, moved);
    commitSectionConfigs(next);
  }

  function handleCommitRename(oldTitle: string) {
    const clean = renameDraft.trim();
    setRenamingSection(null);
    if (!clean || clean === oldTitle) return;
    if (availableSections.some((s) => s.toLowerCase() === clean.toLowerCase() && s !== oldTitle)) {
      return;
    }
    commitSectionConfigs(
      effectiveSectionConfigs.map((sc) =>
        sc.title === oldTitle ? { ...sc, title: clean, key: toSectionKey(clean) } : sc,
      ),
    );
    // Cascade section rename to all fields belonging to that section
    onChangeFields(
      fields.map((f) =>
        f.section.toLowerCase() === oldTitle.toLowerCase() ? { ...f, section: clean } : f,
      ),
    );
  }

  function handleDeleteSection(secTitle: string) {
    if (effectiveSectionConfigs.length <= 1) return;
    const remaining = effectiveSectionConfigs.filter((sc) => sc.title !== secTitle);
    const fallbackTitle = remaining[0]?.title ?? 'General';
    commitSectionConfigs(remaining);
    if (fields.some((f) => f.section.toLowerCase() === secTitle.toLowerCase())) {
      onChangeFields(
        fields.map((f) =>
          f.section.toLowerCase() === secTitle.toLowerCase()
            ? { ...f, section: fallbackTitle }
            : f,
        ),
      );
    }
  }

  function handleToggleSectionEnabled(secTitle: string) {
    commitSectionConfigs(
      effectiveSectionConfigs.map((sc) =>
        sc.title === secTitle ? { ...sc, enabled: !sc.enabled } : sc,
      ),
    );
  }

  function handleMoveFieldInSection(secTitle: string, fieldId: string, delta: number) {
    const secFields = fields.filter((f) => f.section.toLowerCase() === secTitle.toLowerCase());
    const idx = secFields.findIndex((f) => f.id === fieldId);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= secFields.length) return;
    const neighbor = secFields[targetIdx];
    if (!neighbor) return;
    const globalA = fields.findIndex((f) => f.id === fieldId);
    const globalB = fields.findIndex((f) => f.id === neighbor.id);
    if (globalA < 0 || globalB < 0) return;
    const next = [...fields];
    const tmp = next[globalA]!;
    next[globalA] = next[globalB]!;
    next[globalB] = tmp;
    onChangeFields(next.map((f, i) => ({ ...f, sortOrder: i + 1 })));
  }

  const allCollapsed =
    effectiveSectionConfigs.length > 1 &&
    effectiveSectionConfigs.every((sc) => collapsedSections[sc.title]);

  function handleToggleAllSections() {
    if (allCollapsed) {
      setCollapsedSections({});
    } else {
      const next: Record<string, boolean> = {};
      effectiveSectionConfigs.forEach((sc) => {
        next[sc.title] = true;
      });
      setCollapsedSections(next);
    }
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="space-y-2.5 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-[var(--gob-text-primary)]">
              Sections ({effectiveSectionConfigs.length}) · Fields ({fields.length})
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {!previewMode && effectiveSectionConfigs.length > 1 && (
              <button
                type="button"
                onClick={handleToggleAllSections}
                className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium"
              >
                {allCollapsed ? 'Expand All' : 'Collapse All'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className="gob-btn-ghost inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium"
            >
              <Eye className="size-3.5 text-[var(--gob-gold)]" />
              {previewMode ? 'Edit Sections' : 'Preview Form'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingField(null);
                setDefaultAddSection(effectiveSectionConfigs[0]?.title ?? 'General');
                setDrawerOpen(true);
              }}
              className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium"
            >
              <Plus className="size-3.5" />
              Add Field
            </button>
          </div>
        </div>

        {/* Add Section / Add Repeatable Group Row */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--gob-border)] pt-2">
          <input
            type="text"
            value={newSection}
            onChange={(e) => setNewSection(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddSection();
              }
            }}
            placeholder="New section name (e.g., Nominees, Certifications)..."
            className="gob-input h-7 min-w-[180px] flex-1 rounded-md px-2 text-[11px]"
          />
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--gob-text-secondary)]">
            <input
              type="checkbox"
              checked={newSectionRepeatable}
              onChange={(e) => setNewSectionRepeatable(e.target.checked)}
              className="accent-[#D4AF37]"
            />
            Repeatable
          </label>
          <button
            type="button"
            onClick={handleAddSection}
            disabled={!newSection.trim()}
            className="gob-btn-ghost inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-medium disabled:opacity-40"
          >
            <FolderPlus className="size-3 text-[var(--gob-gold)]" />
            Add Section
          </button>
        </div>
      </div>

      {previewMode ? (
        /* Live Candidate Form Preview */
        <div className="space-y-4 rounded-xl border border-[var(--gob-gold-soft-border)] bg-[var(--gob-bg-secondary)] p-4">
          <div className="flex items-center justify-between border-b border-[var(--gob-border)] pb-2">
            <p className="text-xs font-semibold text-[var(--gob-gold-light)]">
              Live Candidate Form Preview ({fields.filter((f) => f.enabled).length} active fields across {effectiveSectionConfigs.length} sections)
            </p>
            <span className="text-[10px] text-[var(--gob-text-muted)]">
              Simulated candidate portal rendering
            </span>
          </div>
          {fields.filter((f) => f.enabled).length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--gob-text-muted)]">
              Add enabled fields to preview the candidate form.
            </p>
          ) : (
            effectiveSectionConfigs.map((secCfg) => {
              const sec = secCfg.title;
              const secFields = fields.filter(
                (f) => f.enabled && f.section.toLowerCase() === sec.toLowerCase(),
              );
              if (secFields.length === 0) return null;
              return (
                <div key={secCfg.id} className="space-y-2.5 rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-card)]/50 p-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-[11px] font-semibold tracking-wider text-[var(--gob-gold-secondary)] uppercase">
                      {sec}
                    </h5>
                    {secCfg.repeatable && (
                      <span className="inline-flex items-center gap-1 rounded bg-[var(--gob-gold-soft)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--gob-gold-light)]">
                        <Repeat className="size-2.5" /> Repeatable · + Add {sec}
                      </span>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {secFields.map((fld) => (
                      <div
                        key={fld.id}
                        className={fld.fieldType === 'Textarea' || fld.fieldType === 'Address' ? 'sm:col-span-2' : ''}
                      >
                        <label className="mb-1 block text-[11px] font-medium text-[var(--gob-text-primary)]">
                          {fld.label}
                          {fld.required && <span className="ml-0.5 text-red-400">*</span>}
                        </label>
                        {fld.fieldType === 'Textarea' || fld.fieldType === 'Address' ? (
                          <textarea
                            rows={2}
                            readOnly={fld.readOnly}
                            defaultValue={fld.defaultValue ?? ''}
                            placeholder={fld.placeholder ?? `Enter ${fld.label.toLowerCase()}...`}
                            className="gob-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                          />
                        ) : fld.fieldType === 'Dropdown' || fld.fieldType === 'Country' ? (
                          <select
                            disabled={fld.readOnly}
                            defaultValue={fld.defaultValue ?? ''}
                            className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                          >
                            <option value="">Select {fld.label}...</option>
                            {(fld.options ?? ['Option 1', 'Option 2']).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : fld.fieldType === 'Checkbox' || fld.fieldType === 'Boolean' ? (
                          <label className="inline-flex items-center gap-2 text-xs text-[var(--gob-text-secondary)]">
                            <input type="checkbox" disabled={fld.readOnly} className="accent-[#D4AF37]" />
                            {fld.placeholder || fld.label}
                          </label>
                        ) : (
                          <input
                            type={
                              fld.fieldType === 'Number' || fld.fieldType === 'Currency'
                                ? 'number'
                                : fld.fieldType === 'Date'
                                  ? 'date'
                                  : fld.fieldType === 'Email'
                                    ? 'email'
                                    : fld.fieldType === 'File Upload'
                                      ? 'file'
                                      : 'text'
                            }
                            readOnly={fld.readOnly}
                            defaultValue={fld.fieldType === 'File Upload' ? undefined : (fld.defaultValue ?? '')}
                            placeholder={fld.placeholder ?? `Enter ${fld.label.toLowerCase()}...`}
                            className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                          />
                        )}
                        {fld.helpText && (
                          <p className="mt-0.5 text-[10px] text-[var(--gob-text-muted)]">{fld.helpText}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Expandable Section-Grouped Field Cards */
        <div className="space-y-2.5">
          {effectiveSectionConfigs.map((sec, secIdx) => {
            const secFields = fields.filter(
              (f) => f.section.toLowerCase() === sec.title.toLowerCase(),
            );
            const isCollapsed = Boolean(collapsedSections[sec.title]);
            const isRenaming = renamingSection === sec.title;
            const enabledCount = secFields.filter((f) => f.enabled).length;
            const reqCount = secFields.filter((f) => f.enabled && f.required).length;

            return (
              <div
                key={sec.id}
                className={`overflow-hidden rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] transition-opacity ${
                  sec.enabled ? '' : 'opacity-55'
                }`}
              >
                {/* Section Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--gob-bg-primary)] px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedSections((prev) => ({
                          ...prev,
                          [sec.title]: !prev[sec.title],
                        }))
                      }
                      className="flex size-5 shrink-0 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] hover:text-[var(--gob-text-primary)]"
                      title={isCollapsed ? 'Expand section' : 'Collapse section'}
                    >
                      {isCollapsed ? (
                        <ChevronRight className="size-3.5" />
                      ) : (
                        <ChevronDown className="size-3.5" />
                      )}
                    </button>

                    <input
                      type="checkbox"
                      checked={sec.enabled}
                      onChange={() => handleToggleSectionEnabled(sec.title)}
                      title={sec.enabled ? 'Disable section' : 'Enable section'}
                      className="size-3.5 cursor-pointer accent-[#D4AF37]"
                    />

                    {isRenaming ? (
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="text"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleCommitRename(sec.title);
                            } else if (e.key === 'Escape') {
                              setRenamingSection(null);
                            }
                          }}
                          autoFocus
                          className="gob-input h-6 w-36 rounded px-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleCommitRename(sec.title)}
                          className="text-emerald-400 hover:text-emerald-300"
                          title="Save section name"
                        >
                          <Check className="size-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedSections((prev) => ({
                            ...prev,
                            [sec.title]: !prev[sec.title],
                          }))
                        }
                        className="truncate text-left text-xs font-semibold text-[var(--gob-text-primary)] hover:text-[var(--gob-gold-light)]"
                      >
                        {sec.title}
                      </button>
                    )}

                    <span className="rounded bg-[var(--gob-bg-card)] px-1.5 py-0.5 text-[10px] text-[var(--gob-text-muted)]">
                      {enabledCount}/{secFields.length}
                      {reqCount > 0 ? ` · ${reqCount} req` : ''}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleToggleRepeatable(sec.title)}
                      title={
                        sec.repeatable
                          ? 'Repeatable Group (click to switch to single section)'
                          : 'Single Section (click to make repeatable group)'
                      }
                      className={
                        sec.repeatable
                          ? 'inline-flex items-center gap-0.5 rounded bg-[var(--gob-gold-soft)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--gob-gold-light)]'
                          : 'rounded px-1 py-0.5 text-[9px] text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] hover:text-[var(--gob-gold)]'
                      }
                    >
                      <Repeat className="size-2.5" />
                      {sec.repeatable && <span>Repeatable</span>}
                    </button>
                  </div>

                  {/* Section Controls */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingField(null);
                        setDefaultAddSection(sec.title);
                        setDrawerOpen(true);
                      }}
                      className="gob-btn-ghost inline-flex h-6 items-center gap-1 rounded px-2 text-[10px] font-medium text-[var(--gob-gold-light)]"
                      title={`Add field to ${sec.title}`}
                    >
                      <Plus className="size-2.5" />
                      Field
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingSection(sec.title);
                        setRenameDraft(sec.title);
                      }}
                      title={`Rename ${sec.title}`}
                      className="flex size-5 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] hover:text-[var(--gob-gold)]"
                    >
                      <Pencil className="size-2.5" />
                    </button>
                    <button
                      type="button"
                      disabled={secIdx === 0}
                      onClick={() => handleMoveSection(secIdx, -1)}
                      title="Move section up"
                      className="flex size-5 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] disabled:opacity-25"
                    >
                      <ArrowUp className="size-2.5" />
                    </button>
                    <button
                      type="button"
                      disabled={secIdx === effectiveSectionConfigs.length - 1}
                      onClick={() => handleMoveSection(secIdx, 1)}
                      title="Move section down"
                      className="flex size-5 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] disabled:opacity-25"
                    >
                      <ArrowDown className="size-2.5" />
                    </button>
                    {effectiveSectionConfigs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSection(sec.title)}
                        className="flex size-5 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                        title={`Remove section ${sec.title}`}
                      >
                        <X className="size-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Section Fields Table */}
                {!isCollapsed && (
                  <div className="gob-scrollbar overflow-x-auto border-t border-[var(--gob-border)]">
                    {secFields.length === 0 ? (
                      <div className="px-4 py-4 text-center text-[11px] text-[var(--gob-text-muted)]">
                        No fields in <strong className="text-[var(--gob-text-secondary)]">{sec.title}</strong> yet.
                        Click <strong className="text-[var(--gob-gold-light)]">+ Field</strong> to add one.
                      </div>
                    ) : (
                      <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] text-[10px] text-[var(--gob-text-muted)]">
                            <th className="w-8 px-2 py-1.5 text-center">On</th>
                            <th className="px-2 py-1.5 font-medium">Field</th>
                            <th className="w-24 px-2 py-1.5 font-medium">Type</th>
                            <th className="w-16 px-2 py-1.5 text-center font-medium">Req</th>
                            <th className="w-28 px-2 py-1.5 text-right font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--gob-border)]">
                          {secFields.map((fld, sIdx) => (
                            <tr
                              key={fld.id}
                              className={`hover:bg-[var(--gob-bg-card-hover)] ${
                                fld.enabled ? 'bg-[var(--gob-bg-panel)]' : 'bg-[var(--gob-bg-primary)] opacity-55'
                              }`}
                            >
                              <td className="px-2 py-1.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={fld.enabled}
                                  onChange={(e) =>
                                    onChangeFields(
                                      fields.map((f) =>
                                        f.id === fld.id ? { ...f, enabled: e.target.checked } : f,
                                      ),
                                    )
                                  }
                                  className="size-3.5 cursor-pointer accent-[#D4AF37]"
                                />
                              </td>
                              <td className="px-2 py-1.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-medium text-[var(--gob-text-primary)]">
                                    {fld.label}
                                  </span>
                                  {fld.sensitive && (
                                    <span
                                      title="Sensitive / protected field"
                                      className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1 py-0.5 text-[9px] text-amber-300"
                                    >
                                      <Lock className="size-2.5" />
                                    </span>
                                  )}
                                  {fld.readOnly && (
                                    <span className="rounded bg-[var(--gob-bg-card)] px-1 py-0.5 text-[9px] text-[var(--gob-text-muted)]">
                                      Read-only
                                    </span>
                                  )}
                                </div>
                                <p className="font-mono text-[10px] text-[var(--gob-text-muted)]">
                                  {fld.code}
                                  {fld.conditionSummary ? ` · ${fld.conditionSummary}` : ''}
                                </p>
                              </td>
                              <td className="px-2 py-1.5 text-[11px] text-[var(--gob-gold-light)]">
                                {fld.fieldType}
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={fld.required}
                                  data-checked={fld.required ? 'true' : 'false'}
                                  onClick={() =>
                                    onChangeFields(
                                      fields.map((f) =>
                                        f.id === fld.id ? { ...f, required: !f.required } : f,
                                      ),
                                    )
                                  }
                                  className="gob-switch"
                                >
                                  <span className="gob-switch-thumb" />
                                </button>
                              </td>
                              <td className="px-2 py-1.5">
                                <div className="flex items-center justify-end gap-0.5">
                                  <button
                                    type="button"
                                    disabled={sIdx === 0}
                                    onClick={() => handleMoveFieldInSection(sec.title, fld.id, -1)}
                                    title="Move Up"
                                    className="flex size-5 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] disabled:opacity-25"
                                  >
                                    <ArrowUp className="size-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={sIdx === secFields.length - 1}
                                    onClick={() => handleMoveFieldInSection(sec.title, fld.id, 1)}
                                    title="Move Down"
                                    className="flex size-5 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-[var(--gob-bg-card)] disabled:opacity-25"
                                  >
                                    <ArrowDown className="size-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicate(fld)}
                                    title="Duplicate"
                                    className="flex size-5 items-center justify-center rounded text-[var(--gob-text-muted)] hover:text-[var(--gob-gold-light)]"
                                  >
                                    <Copy className="size-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingField(fld);
                                      setDefaultAddSection(fld.section);
                                      setDrawerOpen(true);
                                    }}
                                    title="Edit Field"
                                    className="flex size-5 items-center justify-center rounded text-[var(--gob-gold-secondary)] hover:bg-[var(--gob-gold-soft)]"
                                  >
                                    <Pencil className="size-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onChangeFields(fields.filter((f) => f.id !== fld.id))}
                                    title="Remove Field"
                                    className="flex size-5 items-center justify-center rounded text-[var(--gob-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                                  >
                                    <Trash2 className="size-3" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <FormFieldDrawer
        open={drawerOpen}
        initialField={editingField}
        defaultSection={defaultAddSection}
        sections={availableSections}
        existingSectionCodes={fields
          .filter((f) => f.id !== editingField?.id)
          .map((f) => `${f.section.toLowerCase()}::${f.code.toUpperCase()}`)}
        onClose={() => {
          setDrawerOpen(false);
          setEditingField(null);
          setDefaultAddSection(null);
        }}
        onSave={handleSaveField}
      />
    </div>
  );
}

function FormFieldDrawer({
  open,
  initialField,
  defaultSection,
  sections,
  existingSectionCodes,
  onClose,
  onSave,
}: {
  open: boolean;
  initialField: GobFormField | null;
  defaultSection?: string | null;
  sections: string[];
  existingSectionCodes: string[];
  onClose: () => void;
  onSave: (field: GobFormField) => void;
}) {
  const [label, setLabel] = useState('');
  const [code, setCode] = useState('');
  const [fieldType, setFieldType] = useState('Text');
  const [section, setSection] = useState(defaultSection || sections[0] || 'General');
  const [required, setRequired] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [candidateEditable, setCandidateEditable] = useState(true);
  const [hrEditable, setHrEditable] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  const [placeholder, setPlaceholder] = useState('');
  const [helpText, setHelpText] = useState('');
  const [defaultValue, setDefaultValue] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [regexPattern, setRegexPattern] = useState('');
  const [conditionSummary, setConditionSummary] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialField) {
      setLabel(initialField.label);
      setCode(initialField.code);
      setFieldType(initialField.fieldType);
      setSection(initialField.section || sections[0] || 'General');
      setRequired(initialField.required);
      setEnabled(initialField.enabled);
      setCandidateEditable(initialField.candidateEditable);
      setHrEditable(initialField.hrEditable);
      setReadOnly(initialField.readOnly);
      setPlaceholder(initialField.placeholder ?? '');
      setHelpText(initialField.helpText ?? '');
      setDefaultValue(initialField.defaultValue ?? '');
      setOptionsText((initialField.options ?? []).join(', '));
      setRegexPattern(initialField.regexPattern ?? '');
      setConditionSummary(initialField.conditionSummary ?? '');
    } else {
      setLabel('');
      setCode('');
      setFieldType('Text');
      setSection(defaultSection || sections[0] || 'General');
      setRequired(false);
      setEnabled(true);
      setCandidateEditable(true);
      setHrEditable(true);
      setReadOnly(false);
      setPlaceholder('');
      setHelpText('');
      setDefaultValue('');
      setOptionsText('');
      setRegexPattern('');
      setConditionSummary('');
    }
  }, [open, initialField, defaultSection, sections]);

  if (!open || typeof document === 'undefined') return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanLabel = label.trim();
    const cleanCode = (code.trim() ? toFieldCode(code) : toFieldCode(cleanLabel)) || 'FIELD';
    if (!cleanLabel) {
      setError('Field label is required.');
      return;
    }
    const scopedKey = `${(section || 'General').toLowerCase()}::${cleanCode}`;
    if (existingSectionCodes.includes(scopedKey)) {
      setError(`Field code "${cleanCode}" already exists in section "${section}".`);
      return;
    }
    if (regexPattern.trim()) {
      try {
        new RegExp(regexPattern.trim());
      } catch {
        setError('Invalid regex pattern syntax.');
        return;
      }
    }

    const opts = optionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      id: initialField?.id ?? `fld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: cleanCode,
      label: cleanLabel,
      fieldType,
      section: section || 'General',
      required,
      enabled,
      candidateEditable,
      hrEditable,
      readOnly,
      placeholder: placeholder.trim() || null,
      helpText: helpText.trim() || null,
      defaultValue: defaultValue.trim() || null,
      options: opts.length > 0 ? opts : null,
      regexPattern: regexPattern.trim() || null,
      conditionSummary: conditionSummary.trim() || null,
      sortOrder: initialField?.sortOrder ?? 1,
    });
  }

  const needsOptions =
    fieldType === 'Dropdown' || fieldType === 'Multi-select' || fieldType === 'Radio';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gob-theme flex h-full w-full max-w-[440px] flex-col border-l border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        <div className="flex items-start justify-between gap-2 border-b border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
              {initialField ? `Edit Field: ${initialField.label}` : 'Add Form Field'}
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--gob-text-secondary)]">
              Define input type, validation, visibility, and default values.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-lg border border-[var(--gob-border)] text-[var(--gob-text-secondary)]"
          >
            <X className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="gob-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
            {error && (
              <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Field Label *
                </label>
                <input
                  type="text"
                  required
                  value={label}
                  onChange={(e) => {
                    setLabel(e.target.value);
                    if (!initialField) setCode(toFieldCode(e.target.value));
                  }}
                  placeholder="e.g. Passport Number"
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Field Code
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="gob-input h-8 w-full rounded-lg px-2.5 font-mono text-xs uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Field Type
                </label>
                <select
                  value={fieldType}
                  onChange={(e) => setFieldType(e.target.value)}
                  className="gob-input h-8 w-full rounded-lg px-2 text-xs"
                >
                  {FORM_FIELD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Section
                </label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="gob-input h-8 w-full rounded-lg px-2 text-xs"
                >
                  {sections.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {needsOptions && (
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Options (comma-separated)
                </label>
                <input
                  type="text"
                  value={optionsText}
                  onChange={(e) => setOptionsText(e.target.value)}
                  placeholder="Option A, Option B, Option C"
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Placeholder
                </label>
                <input
                  type="text"
                  value={placeholder}
                  onChange={(e) => setPlaceholder(e.target.value)}
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Default Value
                </label>
                <input
                  type="text"
                  value={defaultValue}
                  onChange={(e) => setDefaultValue(e.target.value)}
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                Help Text
              </label>
              <input
                type="text"
                value={helpText}
                onChange={(e) => setHelpText(e.target.value)}
                className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Regex Pattern (Optional)
                </label>
                <input
                  type="text"
                  value={regexPattern}
                  onChange={(e) => setRegexPattern(e.target.value)}
                  placeholder="^[A-Z0-9]{8,}$"
                  className="gob-input h-8 w-full rounded-lg px-2.5 font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--gob-text-secondary)]">
                  Visibility Condition
                </label>
                <input
                  type="text"
                  value={conditionSummary}
                  onChange={(e) => setConditionSummary(e.target.value)}
                  placeholder="e.g. Country = UAE"
                  className="gob-input h-8 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: 'Enabled', val: enabled, set: setEnabled },
                { label: 'Required', val: required, set: setRequired },
                { label: 'Candidate Editable', val: candidateEditable, set: setCandidateEditable },
                { label: 'HR Editable', val: hrEditable, set: setHrEditable },
                { label: 'Read-only', val: readOnly, set: setReadOnly },
              ].map((t) => (
                <div
                  key={t.label}
                  className="gob-card flex h-9 items-center justify-between gap-2 rounded-lg px-2.5"
                >
                  <span className="truncate text-[11px] text-[var(--gob-text-primary)]">{t.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={t.val}
                    data-checked={t.val ? 'true' : 'false'}
                    onClick={() => t.set((v) => !v)}
                    className="gob-switch"
                  >
                    <span className="gob-switch-thumb" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              className="gob-btn-ghost h-8 rounded-lg px-3 text-xs font-medium"
            >
              Cancel
            </button>
            <button type="submit" className="gob-btn-gold h-8 rounded-lg px-4 text-xs">
              {initialField ? 'Update Field' : 'Add Field'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
