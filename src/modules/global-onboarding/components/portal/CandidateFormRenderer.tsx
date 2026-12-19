import { Plus, Trash2 } from 'lucide-react';

import type { GobFormField, GobFormSectionConfig } from '../../types/stageConfiguration.types';

interface CandidateFormRendererProps {
  sections: GobFormSectionConfig[];
  fields: GobFormField[];
  value: Record<string, unknown>;
  disabled?: boolean;
  onChange: (next: Record<string, unknown>) => void;
}

function renderInput(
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
          placeholder={field.placeholder ?? ''}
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
    case 'Radio':
      return (
        <div className="flex flex-wrap gap-3 pt-1">
          {(field.options ?? []).map((opt) => (
            <label
              key={opt}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--gob-text-primary)]"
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
        <label className="inline-flex items-center gap-2 pt-1 text-xs text-[var(--gob-text-primary)]">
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
          placeholder={field.placeholder ?? ''}
          onChange={(e) => onFieldChange(e.target.value)}
          className="gob-input h-9 w-full rounded-lg px-3 text-xs disabled:opacity-60"
        />
      );
  }
}

export function CandidateFormRenderer({
  sections,
  fields,
  value,
  disabled = false,
  onChange,
}: CandidateFormRendererProps) {
  if (fields.length === 0) return null;

  return (
    <div className="space-y-4">
      {sections.map((sec) => {
        const secFields = fields.filter(
          (f) => f.section.toLowerCase() === sec.title.toLowerCase(),
        );
        if (secFields.length === 0) return null;

        if (sec.repeatable) {
          const rows = Array.isArray(value[sec.key])
            ? (value[sec.key] as Array<Record<string, unknown>>)
            : [];

          const setRows = (nextRows: Array<Record<string, unknown>>) => {
            onChange({ ...value, [sec.key]: nextRows });
          };

          return (
            <div
              key={sec.id}
              className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">
                    {sec.title}
                  </h3>
                  {sec.description && (
                    <p className="text-[11px] text-[var(--gob-text-muted)]">{sec.description}</p>
                  )}
                </div>
                {!disabled && rows.length < sec.maxItems && (
                  <button
                    type="button"
                    onClick={() => setRows([...rows, {}])}
                    className="gob-btn-outline-gold inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium"
                  >
                    <Plus className="size-3" /> Add Entry
                  </button>
                )}
              </div>

              {rows.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--gob-border)] py-4 text-center text-xs text-[var(--gob-text-muted)]">
                  No entries added yet. Click &ldquo;Add Entry&rdquo; to add one.
                </p>
              ) : (
                <div className="space-y-3">
                  {rows.map((row, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] p-3"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[var(--gob-gold-light)]">
                          Entry #{idx + 1}
                        </span>
                        {!disabled && (
                          <button
                            type="button"
                            onClick={() => setRows(rows.filter((_, i) => i !== idx))}
                            className="inline-flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300"
                          >
                            <Trash2 className="size-3" /> Remove
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {secFields.map((field) => (
                          <div key={field.id}>
                            <label className="mb-1 block text-[11px] font-medium text-[var(--gob-text-secondary)]">
                              {field.label}
                              {field.required && <span className="ml-0.5 text-red-400">*</span>}
                            </label>
                            {renderInput(field, row[field.code], disabled, (v) => {
                              const next = [...rows];
                              next[idx] = { ...row, [field.code]: v };
                              setRows(next);
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        }

        return (
          <div
            key={sec.id}
            className="rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] p-4"
          >
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-[var(--gob-text-primary)]">{sec.title}</h3>
              {sec.description && (
                <p className="text-[11px] text-[var(--gob-text-muted)]">{sec.description}</p>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {secFields.map((field) => (
                <div
                  key={field.id}
                  className={
                    field.fieldType === 'Textarea' || field.fieldType === 'Address'
                      ? 'sm:col-span-2'
                      : ''
                  }
                >
                  {field.fieldType !== 'Checkbox' && field.fieldType !== 'Boolean' && (
                    <label className="mb-1 block text-[11px] font-medium text-[var(--gob-text-secondary)]">
                      {field.label}
                      {field.required && <span className="ml-0.5 text-red-400">*</span>}
                      {field.sensitive && (
                        <span className="ml-1.5 rounded bg-[var(--gob-bg-panel)] px-1.5 py-0.5 text-[9px] text-[var(--gob-gold)]">
                          Protected
                        </span>
                      )}
                    </label>
                  )}
                  {renderInput(field, value[field.code], disabled, (v) =>
                    onChange({ ...value, [field.code]: v }),
                  )}
                  {field.helpText && (
                    <p className="mt-1 text-[10px] text-[var(--gob-text-muted)]">{field.helpText}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
