import { Check, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Input } from '@/components/ui/input';

export type PanelMemberOption = {
  id: string;
  name: string;
  email?: string | null;
};

type Props = {
  options: PanelMemberOption[];
  value: string[];
  onChange: (ids: string[]) => void;
  loading?: boolean;
  /** When true, Enter on unmatched search text adds a free-text chip. */
  allowCustom?: boolean;
  placeholder?: string;
  helperText?: string;
  emptyLabel?: string;
};

/** Searchable multi-select with chips. Reused for ATS panelists, audience departments, and employees. */
export function AtsPanelMemberPicker({
  options,
  value,
  onChange,
  loading,
  allowCustom = false,
  placeholder,
  helperText,
  emptyLabel,
}: Props) {
  const [search, setSearch] = useState('');

  const byId = useMemo(() => new Map(options.map((option) => [option.id, option])), [options]);
  const selected = value.map((id) => byId.get(id) ?? (allowCustom ? { id, name: id } : null))
    .filter((option): option is PanelMemberOption => !!option);

  const needle = search.trim().toLowerCase();
  const visible = options.filter((option) => !needle
    || option.name.toLowerCase().includes(needle)
    || (option.email ?? '').toLowerCase().includes(needle)
    || option.id.toLowerCase().includes(needle));

  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  };

  const addCustom = () => {
    if (!allowCustom) return;
    const text = search.trim();
    if (!text) return;
    const existingOption = options.find(
      (option) => option.id.toLowerCase() === text.toLowerCase()
        || option.name.toLowerCase() === text.toLowerCase()
        || (option.email ?? '').toLowerCase() === text.toLowerCase(),
    );
    const nextId = existingOption?.id ?? text;
    if (!value.some((item) => item.toLowerCase() === nextId.toLowerCase())) {
      onChange([...value, nextId]);
    }
    setSearch('');
  };

  return (
    <div className="space-y-2">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((option) => (
            <span key={option.id} className="inline-flex items-center gap-1 rounded-full border bg-primary/10 py-0.5 pl-2.5 pr-1 text-xs font-medium text-primary">
              {option.name}
              <button
                type="button"
                className="rounded-full p-0.5 hover:bg-primary/20"
                aria-label={`Remove ${option.name}`}
                title="Remove"
                onClick={() => toggle(option.id)}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <Input
        className="h-9"
        placeholder={
          placeholder
            ?? (loading
              ? 'Loading…'
              : allowCustom
                ? 'Search or type custom value and press Enter'
                : 'Search…')
        }
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            if (allowCustom) addCustom();
          }
        }}
      />

      <div className="max-h-56 overflow-y-auto rounded-md border">
        {visible.map((option) => {
          const checked = value.includes(option.id);
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => toggle(option.id)}
              className="flex w-full items-center gap-2.5 border-b px-3 py-2 text-left text-sm last:border-b-0 hover:bg-muted/40"
              aria-pressed={checked}
            >
              <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${checked ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>
                {checked && <Check className="h-3 w-3" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{option.name}</span>
                {option.email && <span className="block truncate text-xs text-muted-foreground">{option.email}</span>}
              </span>
            </button>
          );
        })}
        {!loading && visible.length === 0 && (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
            {allowCustom && search.trim()
              ? 'No directory match. Press Enter to add as custom.'
              : (emptyLabel ?? 'No matches for your search.')}
          </div>
        )}
        {loading && (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">Loading…</div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {helperText
          ?? (value.length === 0
            ? 'Select at least one option.'
            : `${value.length} selected.`)}
      </p>
    </div>
  );
}
