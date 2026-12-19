import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  FileText,
  GraduationCap,
  Handshake,
  Landmark,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Star,
  Trash2,
  UploadCloud,
  User,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';

import type {
  GobDocumentRequirement,
  GobFormField,
  GobFormSectionConfig,
  GobPhotoCapability,
} from '../../types/stageConfiguration.types';
import type {
  GobPhotoRuntimeState,
  GobPortalDocumentSubmission,
} from '../../types/runtime.types';

const EDUCATION_ENTRY_KEY = '_entryKey';

function newEducationEntryKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `edu-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function ensureEducationEntryKeys(
  rows: Array<Record<string, unknown>>,
): { rows: Array<Record<string, unknown>>; changed: boolean } {
  let changed = false;
  const next = rows.map((row) => {
    const existing = String(row[EDUCATION_ENTRY_KEY] ?? '').trim();
    if (existing) return row;
    changed = true;
    return { ...row, [EDUCATION_ENTRY_KEY]: newEducationEntryKey() };
  });
  return { rows: next, changed };
}

function educationEntrySide(entryKey: string): string {
  return `Entry-${entryKey}`;
}

function getFieldRegexError(field: GobFormField, val: unknown): string | null {
  if (!field.regexPattern) return null;
  const s = val === null || val === undefined ? '' : String(val).trim();
  if (!s) return null;
  try {
    const rx = new RegExp(field.regexPattern);
    if (!rx.test(s)) {
      return field.helpText || `Invalid format for ${field.label}.`;
    }
  } catch {
    return null;
  }
  return null;
}

interface DynamicFormRendererProps {
  sections: GobFormSectionConfig[];
  fields: GobFormField[];
  value: Record<string, unknown>;
  disabled?: boolean;
  validationErrors?: string[];
  photoConfig?: GobPhotoCapability | null;
  photoState?: GobPhotoRuntimeState | null;
  photoPreviewUrl?: string | null;
  onUploadPhoto?: (file: File) => Promise<void>;
  /** When set, each Education entry shows an inline certificate upload. */
  educationCertificateReq?: GobDocumentRequirement | null;
  uploadedDocuments?: GobPortalDocumentSubmission[];
  onUploadEducationCertificate?: (params: {
    documentCode: string;
    side: string;
    file: File;
  }) => Promise<void>;
  onDeleteEducationCertificate?: (doc: GobPortalDocumentSubmission) => Promise<void>;
  onChange: (next: Record<string, unknown>) => void;
  onActiveSectionChange?: (section: GobFormSectionConfig | null) => void;
}

function EducationEntryCertificateUpload({
  req,
  entryKey,
  uploaded,
  disabled,
  onUpload,
  onDelete,
}: {
  req: GobDocumentRequirement;
  entryKey: string;
  uploaded: GobPortalDocumentSubmission[];
  disabled?: boolean;
  onUpload: (params: { documentCode: string; side: string; file: File }) => Promise<void>;
  onDelete?: (doc: GobPortalDocumentSubmission) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const side = educationEntrySide(entryKey);
  const docs = uploaded.filter(
    (u) =>
      u.documentCode.toLowerCase() === req.code.toLowerCase() &&
      u.side.toLowerCase() === side.toLowerCase(),
  );
  const current = docs[0] ?? null;
  const accept = (req.allowedFormats ?? ['PDF', 'JPG', 'JPEG', 'PNG', 'DOC', 'DOCX'])
    .map((f) => `.${f.toLowerCase().replace(/^\./, '')}`)
    .join(',');

  async function handleFile(file: File | undefined) {
    if (!file || disabled) return;
    const maxBytes = (req.maxSizeMb || 5) * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error(`'${file.name}' exceeds the maximum limit of ${req.maxSizeMb} MB.`);
      return;
    }
    const allowed = (req.allowedFormats ?? ['PDF', 'JPG', 'JPEG', 'PNG']).map((f) =>
      f.toLowerCase().replace(/^\./, ''),
    );
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (allowed.length > 0 && ext && !allowed.includes(ext)) {
      toast.error(
        `Unsupported format '.${ext}'. Allowed: ${allowed.join(', ').toUpperCase()}.`,
      );
      return;
    }

    setBusy(true);
    try {
      await onUpload({ documentCode: req.code, side, file });
      toast.success(`Certificate uploaded for this education entry.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Certificate upload failed.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="mt-3.5 rounded-lg border border-dashed border-[var(--gob-border-gold)]/50 bg-[var(--gob-bg-secondary)] px-3 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-[var(--gob-text-primary)]">
          Upload Certificate
          {req.mandatory ? <span className="ml-0.5 text-red-400">*</span> : null}
        </p>
        <span className="text-[10px] text-[var(--gob-text-muted)]">
          {(req.allowedFormats ?? ['PDF', 'JPG', 'PNG']).join(', ')} · max {req.maxSizeMb || 5} MB
        </span>
      </div>

      {current ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-2">
          <div className="min-w-0 flex items-center gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-emerald-300" />
            <span className="truncate text-[11px] text-emerald-100">{current.fileName}</span>
          </div>
          <div className="flex items-center gap-2">
            {!disabled && (
              <label className="cursor-pointer text-[10px] font-semibold text-[var(--gob-gold-light)] hover:underline">
                Replace
                <input
                  ref={inputRef}
                  type="file"
                  accept={accept}
                  className="hidden"
                  disabled={busy}
                  onChange={(e) => void handleFile(e.target.files?.[0])}
                />
              </label>
            )}
            {!disabled && onDelete && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  void (async () => {
                    setBusy(true);
                    try {
                      await onDelete(current);
                      toast.success('Certificate removed.');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Unable to remove certificate.');
                    } finally {
                      setBusy(false);
                    }
                  })();
                }}
                className="text-[10px] font-semibold text-red-300 hover:text-red-200"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      ) : (
        <label
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] px-3 py-3 text-[11px] text-[var(--gob-text-secondary)] transition hover:border-[var(--gob-border-gold)] ${
            disabled || busy ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          {busy ? (
            <Loader2 className="size-3.5 animate-spin text-[var(--gob-gold)]" />
          ) : (
            <UploadCloud className="size-3.5 text-[var(--gob-gold)]" />
          )}
          {busy ? 'Uploading…' : 'Drag & drop or browse certificate'}
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            disabled={disabled || busy}
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
        </label>
      )}
    </div>
  );
}

function resolveSectionIcon(title: string) {
  const t = title.toLowerCase();
  if (t.includes('basic') || t.includes('personal') || t.includes('profile')) return User;
  if (t.includes('contact') || t.includes('phone') || t.includes('emerg')) return Phone;
  if (t.includes('address') || t.includes('location')) return MapPin;
  if (t.includes('family') || t.includes('depend')) return Users;
  if (t.includes('ref')) return Handshake;
  if (t.includes('skill') || t.includes('cert')) return Star;
  if (t.includes('bank') || t.includes('tax') || t.includes('payroll') || t.includes('salary'))
    return Landmark;
  if (t.includes('edu') || t.includes('qual')) return GraduationCap;
  if (t.includes('emp') || t.includes('exp') || t.includes('work')) return Briefcase;
  if (t.includes('award') || t.includes('achiev')) return Award;
  return FileText;
}

function isFieldFilled(val: unknown): boolean {
  if (val === null || val === undefined) return false;
  if (typeof val === 'boolean') return true;
  if (Array.isArray(val)) return val.length > 0;
  return String(val).trim().length > 0;
}

function renderFieldInput(
  field: GobFormField,
  val: unknown,
  disabled: boolean,
  onFieldChange: (nextVal: unknown) => void,
) {
  const isReadOnly = disabled || field.readOnly || !field.candidateEditable;
  const strVal = val === null || val === undefined ? '' : String(val);

  switch (field.fieldType) {
    case 'Textarea':
    case 'Address':
      return (
        <textarea
          rows={2}
          disabled={isReadOnly}
          value={strVal}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          onChange={(e) => onFieldChange(e.target.value)}
          className="gob-input w-full rounded-lg px-3 py-2 text-xs disabled:opacity-60"
        />
      );
    case 'Dropdown':
      return (
        <select
          disabled={isReadOnly}
          value={strVal}
          onChange={(e) => onFieldChange(e.target.value)}
          className="gob-input h-9 w-full rounded-lg px-2.5 text-xs disabled:opacity-60"
        >
          <option value="">Select {field.label}...</option>
          {(field.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    case 'MultiSelect': {
      const selected = Array.isArray(val)
        ? (val as string[])
        : strVal
          ? strVal.split(',').map((s) => s.trim())
          : [];
      return (
        <div className="flex flex-wrap gap-2 pt-1">
          {(field.options ?? []).map((opt) => {
            const active = selected.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                disabled={isReadOnly}
                onClick={() => {
                  const next = active ? selected.filter((s) => s !== opt) : [...selected, opt];
                  onFieldChange(next);
                }}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-[var(--gob-gold)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]'
                    : 'border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] text-[var(--gob-text-secondary)] hover:border-[var(--gob-border-gold)]'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      );
    }
    case 'Radio':
      return (
        <div className="flex flex-wrap gap-4 pt-1.5">
          {(field.options ?? []).map((opt) => (
            <label
              key={opt}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--gob-text-primary)]"
            >
              <input
                type="radio"
                disabled={isReadOnly}
                name={field.id}
                checked={strVal === opt}
                onChange={() => onFieldChange(opt)}
                className="accent-[var(--gob-gold)]"
              />
              {opt}
            </label>
          ))}
        </div>
      );
    case 'Checkbox':
    case 'Boolean':
      return (
        <label className="inline-flex cursor-pointer items-center gap-2 pt-1.5 text-xs text-[var(--gob-text-primary)]">
          <input
            type="checkbox"
            disabled={isReadOnly}
            checked={val === true || strVal.toLowerCase() === 'true'}
            onChange={(e) => onFieldChange(e.target.checked)}
            className="accent-[var(--gob-gold)]"
          />
          <span>{field.placeholder || field.label}</span>
        </label>
      );
    case 'Date':
      return (
        <input
          type="date"
          disabled={isReadOnly}
          value={strVal}
          onChange={(e) => onFieldChange(e.target.value)}
          className="gob-input h-9 w-full rounded-lg px-3 text-xs disabled:opacity-60"
        />
      );
    case 'DateTime':
      return (
        <input
          type="datetime-local"
          disabled={isReadOnly}
          value={strVal}
          onChange={(e) => onFieldChange(e.target.value)}
          className="gob-input h-9 w-full rounded-lg px-3 text-xs disabled:opacity-60"
        />
      );
    case 'File Upload':
    case 'FileUpload':
      return (
        <div className="flex items-center gap-2">
          <input
            type="file"
            disabled={isReadOnly}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFieldChange(f.name);
            }}
            className="gob-input h-9 w-full rounded-lg px-2.5 py-1.5 text-xs file:mr-2 file:rounded file:border-0 file:bg-[var(--gob-gold-soft)] file:px-2 file:py-0.5 file:text-[11px] file:text-[var(--gob-gold-light)] disabled:opacity-60"
          />
          {strVal && (
            <span className="max-w-[160px] truncate text-[11px] text-emerald-300" title={strVal}>
              {strVal}
            </span>
          )}
        </div>
      );
    case 'Number':
    case 'Currency':
      return (
        <input
          type="number"
          disabled={isReadOnly}
          min={field.min ?? undefined}
          max={field.max ?? undefined}
          value={strVal}
          placeholder={field.placeholder ?? ''}
          onChange={(e) => onFieldChange(e.target.value)}
          className="gob-input h-9 w-full rounded-lg px-3 text-xs disabled:opacity-60"
        />
      );
    case 'Email':
      return (
        <input
          type="email"
          disabled={isReadOnly}
          value={strVal}
          placeholder={field.placeholder ?? 'name@example.com'}
          onChange={(e) => onFieldChange(e.target.value)}
          className="gob-input h-9 w-full rounded-lg px-3 text-xs disabled:opacity-60"
        />
      );
    case 'Phone':
      return (
        <input
          type="tel"
          disabled={isReadOnly}
          value={strVal}
          placeholder={field.placeholder ?? '+91 / +971 ...'}
          onChange={(e) => onFieldChange(e.target.value)}
          className="gob-input h-9 w-full rounded-lg px-3 text-xs disabled:opacity-60"
        />
      );
    case 'URL':
      return (
        <input
          type="url"
          disabled={isReadOnly}
          value={strVal}
          placeholder={field.placeholder ?? 'https://'}
          onChange={(e) => onFieldChange(e.target.value)}
          className="gob-input h-9 w-full rounded-lg px-3 text-xs disabled:opacity-60"
        />
      );
    default:
      return (
        <input
          type="text"
          disabled={isReadOnly}
          value={strVal}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          onChange={(e) => onFieldChange(e.target.value)}
          className="gob-input h-9 w-full rounded-lg px-3 text-xs disabled:opacity-60"
        />
      );
  }
}

export function DynamicFormRenderer({
  sections,
  fields,
  value,
  disabled = false,
  photoConfig,
  photoState,
  photoPreviewUrl,
  onUploadPhoto,
  educationCertificateReq = null,
  uploadedDocuments = [],
  onUploadEducationCertificate,
  onDeleteEducationCertificate,
  onChange,
  onActiveSectionChange,
}: DynamicFormRendererProps) {
  const populatedSections = useMemo(() => {
    // Experience Status was folded into the Experience tab (fresher toggle is section-level UI).
    const visible = sections.filter((sec) => {
      const key = (sec.key || '').toLowerCase();
      const title = (sec.title || '').toLowerCase();
      if (key === 'experience_status' || title === 'experience status') return false;
      return fields.some((f) => (f.section || 'General').toLowerCase() === sec.title.toLowerCase());
    });

    // Ensure fields whose `section` name does not match any configured section title are NEVER silently dropped.
    const matchedTitles = new Set(visible.map((s) => s.title.toLowerCase()));
    const orphanSectionNames = Array.from(
      new Set(
        fields
          .map((f) => f.section || 'General')
          .filter((secName) => !matchedTitles.has(secName.toLowerCase())),
      ),
    );
    const orphanSections: GobFormSectionConfig[] = orphanSectionNames.map((title, idx) => ({
      id: `auto-sec-${idx}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      key: title.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      title,
      description: 'Additional stage fields.',
      repeatable: false,
      minItems: 0,
      maxItems: 1,
      enabled: true,
      sortOrder: visible.length + idx + 1,
    }));

    const combined = [...visible, ...orphanSections];
    if (combined.length > 0) return combined;
    if (fields.length > 0) {
      return [
        {
          id: 'default-section',
          key: 'general',
          title: fields[0]?.section || 'Details',
          description: 'Enter the requested information below.',
          repeatable: false,
          minItems: 0,
          maxItems: 1,
        } as GobFormSectionConfig,
      ];
    }
    return [];
  }, [sections, fields]);

  const [activeTabId, setActiveTabId] = useState<string>(populatedSections[0]?.id ?? '');
  const [photoBusy, setPhotoBusy] = useState(false);

  const handleScalarFieldChange = (fieldCode: string, nextVal: unknown) => {
    const next: Record<string, unknown> = { ...value, [fieldCode]: nextVal };

    // Copy present address into permanent address when SAME_AS_PRESENT_ADDRESS / SAME_AS_PERMANENT is checked
    const upper = fieldCode.toUpperCase();
    const isSameAddrChecked = Boolean(
      next.SAME_AS_PRESENT_ADDRESS === true || next.SAME_AS_PERMANENT === true,
    );
    if (
      (upper === 'SAME_AS_PRESENT_ADDRESS' || upper === 'SAME_AS_PERMANENT') &&
      nextVal === true
    ) {
      next.PERM_ADDRESS_LINE_1 = next.ADDRESS_LINE_1 ?? '';
      next.PERM_ADDRESS_LINE_2 = next.ADDRESS_LINE_2 ?? '';
      next.PERM_CITY = next.CITY ?? '';
      next.PERM_STATE = next.STATE ?? '';
      next.PERM_POSTAL_CODE = next.POSTAL_CODE ?? '';
      if ('PERM_COUNTRY' in next || fields.some((f) => f.code === 'PERM_COUNTRY')) {
        next.PERM_COUNTRY = next.COUNTRY ?? next.COUNTRY_OF_RESIDENCE ?? '';
      }
    } else if (isSameAddrChecked) {
      if (upper === 'ADDRESS_LINE_1') next.PERM_ADDRESS_LINE_1 = nextVal;
      if (upper === 'ADDRESS_LINE_2') next.PERM_ADDRESS_LINE_2 = nextVal;
      if (upper === 'CITY') next.PERM_CITY = nextVal;
      if (upper === 'STATE') next.PERM_STATE = nextVal;
      if (upper === 'POSTAL_CODE') next.PERM_POSTAL_CODE = nextVal;
      if (upper === 'COUNTRY' || upper === 'COUNTRY_OF_RESIDENCE') next.PERM_COUNTRY = nextVal;
    }

    onChange(next);
  };

  const handleRepeatableRowsChange = (
    sectionKey: string,
    nextRows: Array<Record<string, unknown>>,
  ) => {
    const next: Record<string, unknown> = { ...value, [sectionKey]: nextRows };

    // When a Family row marks USE_AS_EMERGENCY_CONTACT, keep emergency_contacts synced without duplicates
    if (
      sectionKey.toLowerCase() === 'family' &&
      populatedSections.some((s) => s.key.toLowerCase() === 'emergency_contacts')
    ) {
      const existingEmg = Array.isArray(value.emergency_contacts)
        ? [...(value.emergency_contacts as Array<Record<string, unknown>>)]
        : [];
      for (const fam of nextRows) {
        if (fam.USE_AS_EMERGENCY_CONTACT !== true) continue;
        const name = String(fam.DEPENDENT_NAME ?? '').trim();
        const phone = String(fam.CONTACT_PHONE ?? fam.FAMILY_CONTACT ?? '').trim();
        const rel = String(fam.RELATIONSHIP ?? fam.FAMILY_RELATIONSHIP ?? '').trim();
        if (!name) continue;
        const alreadyPresent = existingEmg.some(
          (e) =>
            String(e.CONTACT_NAME ?? e.EMERGENCY_NAME ?? '').trim().toLowerCase() ===
            name.toLowerCase(),
        );
        if (!alreadyPresent) {
          existingEmg.push({
            CONTACT_NAME: name,
            RELATIONSHIP: rel || 'Other',
            PHONE: phone,
            EMAIL: '',
          });
        }
      }
      next.emergency_contacts = existingEmg;
    }

    onChange(next);
  };

  const isFresherChecked = Boolean(
    value.IS_FRESHER === true || value.IS_FRESHER === 'true' || value.IS_FRESHER === 1,
  );
  const isSameAddressChecked = Boolean(
    value.SAME_AS_PRESENT_ADDRESS === true || value.SAME_AS_PERMANENT === true,
  );

  const isWorkExperienceSection = (sec: GobFormSectionConfig) => {
    const key = (sec.key || '').toLowerCase();
    const title = (sec.title || '').toLowerCase();
    return (
      key === 'work_experience' ||
      key === 'employment_records' ||
      title === 'experience' ||
      title === 'work experience'
    );
  };

  const isEducationSection = (sec: GobFormSectionConfig) => {
    const key = (sec.key || '').toLowerCase();
    const title = (sec.title || '').toLowerCase();
    return key.includes('edu') || title.includes('edu') || title.includes('qual');
  };

  // Ensure every education row has a stable _entryKey for per-entry certificate linking.
  useEffect(() => {
    const eduSec = populatedSections.find((s) => s.repeatable && isEducationSection(s));
    if (!eduSec) return;
    const rows = Array.isArray(value[eduSec.key])
      ? (value[eduSec.key] as Array<Record<string, unknown>>)
      : [];
    if (rows.length === 0) return;
    const ensured = ensureEducationEntryKeys(rows);
    if (ensured.changed) {
      onChange({ ...value, [eduSec.key]: ensured.rows });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only hydrate missing keys
  }, [populatedSections, value]);

  useEffect(() => {
    const first = populatedSections[0];
    if (
      first &&
      !populatedSections.some((s) => s.id === activeTabId)
    ) {
      setActiveTabId(first.id);
    }
  }, [populatedSections, activeTabId]);

  const activeSection =
    populatedSections.find((s) => s.id === activeTabId) ?? populatedSections[0];

  useEffect(() => {
    onActiveSectionChange?.(activeSection ?? null);
  }, [activeSection, onActiveSectionChange]);

  if (!activeSection) return null;

  const isMultiSection = populatedSections.length > 1;
  const activeFields = fields.filter((f) => {
    if ((f.code || '').toUpperCase() === 'IS_FRESHER') return false;
    return (f.section || 'General').toLowerCase() === activeSection.title.toLowerCase();
  });
  const showInlinePhoto =
    Boolean(photoConfig?.enabled) &&
    activeSection.id === populatedSections[0]?.id &&
    !activeSection.repeatable;

  async function handlePhotoUpload(file: File | undefined) {
    if (!file || !onUploadPhoto) return;
    setPhotoBusy(true);
    try {
      await onUploadPhoto(file);
      toast.success('Profile photo uploaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setPhotoBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Horizontal Section Tabs (only rendered when stage has multiple configured sections) */}
      {isMultiSection && (
        <div
          role="tablist"
          aria-label="Form sections"
          className="flex gap-1 overflow-x-auto border-b border-[var(--gob-border)] px-1 pb-px"
        >
          {populatedSections.map((sec) => {
            const Icon = resolveSectionIcon(sec.title);
            const isActive = sec.id === activeSection.id;
            const secFields = fields.filter(
              (f) => f.section.toLowerCase() === sec.title.toLowerCase(),
            );
            const reqFields = secFields.filter((f) => f.required);
            const isComplete = sec.repeatable
              ? Array.isArray(value[sec.key]) &&
                (value[sec.key] as unknown[]).length >= Math.max(1, sec.minItems)
              : reqFields.length > 0 && reqFields.every((f) => isFieldFilled(value[f.code]));

            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTabId(sec.id)}
                className={`relative flex shrink-0 flex-col items-center gap-1 rounded-t-xl px-4 py-2.5 text-xs font-medium transition ${
                  isActive
                    ? 'bg-gradient-to-b from-[#d4af37]/15 to-transparent text-[var(--gob-gold-light)]'
                    : 'text-[var(--gob-text-secondary)] hover:bg-white/[0.03] hover:text-[var(--gob-text-primary)]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Icon
                    className={`size-3.5 ${
                      isActive ? 'text-[var(--gob-gold-light)]' : 'text-[var(--gob-text-muted)]'
                    }`}
                  />
                  {isComplete && (
                    <span
                      title="Required fields filled"
                      className="size-1.5 rounded-full bg-emerald-400"
                    />
                  )}
                </div>
                <span className="whitespace-nowrap">{sec.title}</span>
                {isActive && (
                  <span className="absolute right-1 bottom-0 left-1 h-0.5 rounded-full bg-[var(--gob-gold)]" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Active Section Card */}
      <div className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[var(--gob-text-primary)]">
              {activeSection.title}
            </h3>
            {activeSection.description && (
              <p className="mt-0.5 text-xs text-[var(--gob-text-muted)]">
                {activeSection.description}
              </p>
            )}
          </div>
          {activeSection.repeatable && !disabled && !(isWorkExperienceSection(activeSection) && isFresherChecked) && (
            <button
              type="button"
              onClick={() => {
                const rows = Array.isArray(value[activeSection.key])
                  ? (value[activeSection.key] as Array<Record<string, unknown>>)
                  : [];
                if (rows.length < activeSection.maxItems) {
                  const blank: Record<string, unknown> = isEducationSection(activeSection)
                    ? { [EDUCATION_ENTRY_KEY]: newEducationEntryKey() }
                    : {};
                  onChange({ ...value, [activeSection.key]: [...rows, blank] });
                }
              }}
              className="gob-btn-outline-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
            >
              <Plus className="size-3.5" /> Add {activeSection.title} Entry
            </button>
          )}
        </div>

        {/* Repeatable Group Section (Education, Employment, Family, References, etc.) */}
        {activeSection.repeatable ? (
          (() => {
            const isWorkExpSection = isWorkExperienceSection(activeSection);
            const rows = Array.isArray(value[activeSection.key])
              ? (value[activeSection.key] as Array<Record<string, unknown>>)
              : [];
            const setRows = (nextRows: Array<Record<string, unknown>>) => {
              handleRepeatableRowsChange(activeSection.key, nextRows);
            };

            const fresherToggle = isWorkExpSection ? (
              <label className="mb-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-4 py-3">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--gob-gold)]"
                  checked={isFresherChecked}
                  disabled={disabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    onChange({
                      ...value,
                      IS_FRESHER: checked,
                      ...(checked ? { [activeSection.key]: [] } : {}),
                    });
                  }}
                />
                <span className="text-xs text-[var(--gob-text-primary)]">
                  <span className="font-semibold">I am a fresher (no prior work experience)</span>
                  <span className="mt-0.5 block text-[var(--gob-text-muted)]">
                    When checked, experience detail fields are hidden and not required.
                  </span>
                </span>
              </label>
            ) : null;

            if (isWorkExpSection && isFresherChecked) {
              return (
                <div className="space-y-3">
                  {fresherToggle}
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-4 text-xs text-emerald-200">
                    Marked as <strong>Fresher (no prior work experience)</strong>. Experience details are
                    hidden and will not block submission.
                  </div>
                </div>
              );
            }

            const isEduSection = isEducationSection(activeSection);
            const showEduCert =
              isEduSection &&
              Boolean(educationCertificateReq) &&
              Boolean(onUploadEducationCertificate);

            if (rows.length === 0) {
              return (
                <div className="space-y-3">
                  {fresherToggle}
                  <div className="rounded-xl border border-dashed border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] py-8 text-center">
                    <p className="text-xs text-[var(--gob-text-muted)]">
                      No {activeSection.title.toLowerCase()} records added yet.
                    </p>
                    {!disabled && (
                      <button
                        type="button"
                        onClick={() =>
                          setRows([
                            isEduSection ? { [EDUCATION_ENTRY_KEY]: newEducationEntryKey() } : {},
                          ])
                        }
                        className="gob-btn-outline-gold mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
                      >
                        <Plus className="size-3.5" /> Add First Entry
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div className="space-y-3">
                {fresherToggle}
                {rows.map((row, idx) => {
                  const entryKey = String(row[EDUCATION_ENTRY_KEY] ?? '').trim();
                  return (
                  <div
                    key={entryKey || idx}
                    className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--gob-gold-light)]">
                        {activeSection.title} #{idx + 1}
                      </span>
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => {
                            const removedKey = String(row[EDUCATION_ENTRY_KEY] ?? '').trim();
                            setRows(rows.filter((_, i) => i !== idx));
                            if (removedKey && onDeleteEducationCertificate && educationCertificateReq) {
                              const side = educationEntrySide(removedKey);
                              const linked = uploadedDocuments.filter(
                                (d) =>
                                  d.documentCode.toLowerCase() ===
                                    educationCertificateReq.code.toLowerCase() &&
                                  d.side.toLowerCase() === side.toLowerCase(),
                              );
                              for (const doc of linked) {
                                void onDeleteEducationCertificate(doc).catch(() => undefined);
                              }
                            }
                          }}
                          className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="size-3.5" /> Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      {activeFields.map((field) => {
                        // Hide UG/PG-only fields (e.g. Degree / Specialisation) when SSLC or HSC is selected
                        if (
                          field.conditionSummary &&
                          /UG.*PG/i.test(field.conditionSummary)
                        ) {
                          const qual = String(row.QUALIFICATION ?? row.EDUCATION_TYPE ?? '').toUpperCase();
                          if (qual === 'SSLC' || qual === 'HSC') return null;
                        }
                        const isEndDisabledByCurrent =
                          field.code.toUpperCase() === 'END_DATE' && row.IS_CURRENT === true;
                        const fieldErr = getFieldRegexError(field, row[field.code]);
                        return (
                          <div
                            key={field.id}
                            className={
                              field.fieldType === 'Textarea' || field.fieldType === 'Address'
                                ? 'sm:col-span-2'
                                : ''
                            }
                          >
                            {field.fieldType !== 'Checkbox' && field.fieldType !== 'Boolean' && (
                              <label className="mb-1.5 block text-xs font-medium text-[var(--gob-text-secondary)]">
                                {field.label}
                                {field.required && <span className="ml-0.5 text-red-400">*</span>}
                              </label>
                            )}
                            {renderFieldInput(
                              field,
                              row[field.code],
                              disabled || isEndDisabledByCurrent,
                              (v) => {
                                const next = [...rows];
                                const updatedRow: Record<string, unknown> = { ...row, [field.code]: v };
                                if (field.code.toUpperCase() === 'IS_CURRENT' && v === true) {
                                  updatedRow.END_DATE = '';
                                }
                                next[idx] = updatedRow;
                                setRows(next);
                              },
                            )}
                            {fieldErr && (
                              <p className="mt-1 text-[10px] font-medium text-red-400">
                                {fieldErr}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {showEduCert && educationCertificateReq && onUploadEducationCertificate && entryKey ? (
                      <EducationEntryCertificateUpload
                        req={educationCertificateReq}
                        entryKey={entryKey}
                        uploaded={uploadedDocuments}
                        disabled={disabled}
                        onUpload={onUploadEducationCertificate}
                        onDelete={onDeleteEducationCertificate}
                      />
                    ) : null}
                  </div>
                  );
                })}
              </div>
            );
          })()
        ) : (
          /* Standard Field Grid + Optional Inline Profile Photo Card */
          <div
            className={
              showInlinePhoto
                ? 'grid grid-cols-1 gap-5 xl:grid-cols-[1fr_210px]'
                : 'grid grid-cols-1'
            }
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {activeFields.map((field) => {
                const isPermLocked =
                  isSameAddressChecked && field.code.toUpperCase().startsWith('PERM_');
                const fieldErr = getFieldRegexError(field, value[field.code]);
                return (
                  <div
                    key={field.id}
                    className={
                      field.fieldType === 'Textarea' || field.fieldType === 'Address'
                        ? 'sm:col-span-2'
                        : ''
                    }
                  >
                    {field.fieldType !== 'Checkbox' && field.fieldType !== 'Boolean' && (
                      <label className="mb-1.5 block text-xs font-medium text-[var(--gob-text-secondary)]">
                        {field.label}
                        {field.required && <span className="ml-0.5 text-red-400">*</span>}
                        {field.sensitive && (
                          <span className="ml-1.5 rounded bg-[var(--gob-bg-panel)] px-1.5 py-0.5 text-[9px] text-[var(--gob-gold)]">
                            Protected
                          </span>
                        )}
                      </label>
                    )}
                    {renderFieldInput(field, value[field.code], disabled || isPermLocked, (v) =>
                      handleScalarFieldChange(field.code, v),
                    )}
                    {fieldErr ? (
                      <p className="mt-1 text-[10px] font-medium text-red-400">{fieldErr}</p>
                    ) : field.helpText ? (
                      <p className="mt-1 text-[10px] text-[var(--gob-text-muted)]">
                        {field.helpText}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {showInlinePhoto && photoConfig && (
              <div className="flex flex-col items-center justify-start rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-4 text-center">
                <div className="relative">
                  {photoPreviewUrl && photoState?.uploaded ? (
                    <img
                      src={photoPreviewUrl}
                      alt="Uploaded profile"
                      className="size-32 rounded-xl border border-[var(--gob-border-gold)] object-cover shadow-md"
                    />
                  ) : (
                    <div className="flex size-32 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--gob-border-gold)] bg-[var(--gob-bg-card)] text-[var(--gob-text-muted)]">
                      <User className="size-10 opacity-40" />
                      <span className="mt-1 text-[10px]">No photo yet</span>
                    </div>
                  )}

                  {!disabled && onUploadPhoto && (
                    <label
                      title="Upload or replace photo"
                      className="absolute -right-2 -bottom-2 flex size-8 cursor-pointer items-center justify-center rounded-full border border-[var(--gob-bg-primary)] bg-[var(--gob-gold)] text-[#0b0b0c] shadow-lg transition hover:brightness-110"
                    >
                      <Camera className="size-4" />
                      <input
                        type="file"
                        accept="image/*"
                        disabled={photoBusy}
                        className="hidden"
                        onChange={(e) => {
                          void handlePhotoUpload(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>

                <p className="mt-3 text-xs font-semibold text-[var(--gob-text-primary)]">
                  Profile Photo{' '}
                  {photoConfig.required && <span className="text-red-400">*</span>}
                </p>
                <p className="mt-0.5 text-[10px] text-[var(--gob-text-muted)]">
                  {(photoConfig.allowedFormats ?? ['JPG', 'PNG']).join(', ')} (Max{' '}
                  {photoConfig.maxSizeMb} MB)
                </p>
                {photoState?.uploaded ? (
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                    <CheckCircle2 className="size-3.5" /> Uploaded
                  </span>
                ) : (
                  <span className="mt-2 text-[11px] text-[var(--gob-gold-light)]">
                    {photoBusy ? 'Uploading...' : 'Click camera icon to upload'}
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
