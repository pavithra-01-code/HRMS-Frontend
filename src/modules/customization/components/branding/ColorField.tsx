import { Check } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { FormField } from '@/components/forms/FormField';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';

import { ACCENT_PRESETS, MIN_TEXT_CONTRAST } from '../../constants/branding.constants';
import { contrastRatio, normalizeHex, readableTextColor } from '../../utils/branding';

interface ColorFieldProps {
  name: string;
  label: string;
  disabled?: boolean;
}

/** Native colour picker, hex text and preset swatches bound to one hex value. */
export function ColorField({ name, label, disabled }: ColorFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <FormField name={name} label={label} disabled={disabled}>
      {(field, a11y) => {
        const value = typeof field.value === 'string' ? field.value : '';
        const hex = normalizeHex(value) ?? '#000000';
        const contrast = contrastRatio(hex, readableTextColor(hex));
        const passes = contrast >= MIN_TEXT_CONTRAST;
        return (
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label
                className={cn(
                  'relative flex size-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border shadow-xs ring-offset-2 focus-within:ring-2 focus-within:ring-ring',
                  field.disabled && 'cursor-not-allowed opacity-50',
                )}
                style={{ backgroundColor: hex }}
              >
                <span className="sr-only">Pick a colour</span>
                <input
                  type="color"
                  value={hex.toLowerCase()}
                  disabled={field.disabled}
                  onChange={(event) => field.onChange(event.target.value.toUpperCase())}
                  onBlur={field.onBlur}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
              </label>
              <Input
                {...a11y}
                ref={field.ref}
                value={draft ?? value}
                disabled={field.disabled}
                maxLength={7}
                spellCheck={false}
                className="w-28 font-mono uppercase"
                onChange={(event) => {
                  const next = event.target.value;
                  setDraft(next);
                  const normalized = normalizeHex(next);
                  if (normalized && next.replace('#', '').length === 6) field.onChange(normalized);
                }}
                onBlur={() => {
                  setDraft(null);
                  field.onBlur();
                }}
              />
              <StatusBadge
                tone={passes ? 'success' : 'warning'}
                label={`Text contrast ${contrast}:1 · ${passes ? 'Passes AA' : 'Below AA'}`}
              />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested colours">
              {ACCENT_PRESETS.map((preset) => {
                const selected = normalizeHex(value) === preset.hex;
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    title={preset.name}
                    aria-label={preset.name}
                    aria-pressed={selected}
                    disabled={field.disabled}
                    onClick={() => field.onChange(preset.hex)}
                    className="flex size-7 items-center justify-center rounded-full ring-offset-2 ring-offset-background transition-transform outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none aria-pressed:ring-2 aria-pressed:ring-foreground/40"
                    style={{ backgroundColor: preset.hex, color: readableTextColor(preset.hex) }}
                  >
                    {selected && <Check className="size-3.5" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }}
    </FormField>
  );
}
