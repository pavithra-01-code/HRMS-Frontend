import { Plus, X } from 'lucide-react';
import { useId, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/utils/cn';

import { isValidIpOrCidr } from '../utils/systemSettings';

interface IpAllowListFieldProps {
  name: string;
  label: string;
  description?: string;
  max: number;
}

const asEntries = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

/** A list of IPv4 addresses / CIDR ranges edited as removable chips. */
export function IpAllowListField({ name, label, description, max }: IpAllowListFieldProps) {
  const { control } = useFormContext();
  const id = useId();
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState<string>();
  const descriptionId = description ? `${id}-description` : undefined;

  /** The problem with adding the draft to `entries`, if any. */
  const checkDraft = (value: string, entries: string[]) => {
    if (!isValidIpOrCidr(value)) {
      return 'Enter an IPv4 address like 203.0.113.10 or a range like 10.20.0.0/16';
    }
    if (entries.includes(value)) return `${value} is already on the list`;
    if (entries.length >= max) return `At most ${max} entries`;
    return undefined;
  };

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const entries = asEntries(field.value);
        const error = draftError ?? fieldState.error?.message;
        const errorId = error ? `${id}-error` : undefined;

        const add = () => {
          const value = draft.trim();
          if (!value) return;
          const problem = checkDraft(value, entries);
          if (problem) {
            setDraftError(problem);
            return;
          }
          field.onChange([...entries, value]);
          setDraft('');
          setDraftError(undefined);
        };

        return (
          <div className="grid min-w-0 gap-2">
            <Label htmlFor={id} className={cn(error && 'text-destructive')}>
              {label}
            </Label>
            <div className="flex min-w-0 gap-2">
              <Input
                id={id}
                ref={field.ref}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setDraftError(undefined);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ',') {
                    event.preventDefault();
                    add();
                  }
                }}
                onBlur={field.onBlur}
                placeholder="203.0.113.10 or 10.20.0.0/16"
                aria-invalid={Boolean(error)}
                aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined}
                className="min-w-0 font-mono"
              />
              <Button type="button" variant="outline" onClick={add} disabled={!draft.trim()}>
                <Plus aria-hidden />
                Add
              </Button>
            </div>
            {entries.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label={label}>
                {entries.map((entry) => (
                  <li
                    key={entry}
                    className="inline-flex max-w-full items-center gap-1 rounded-md border bg-muted/60 py-0.5 pr-1 pl-2 font-mono text-xs"
                  >
                    <span className="truncate">{entry}</span>
                    <button
                      type="button"
                      onClick={() => field.onChange(entries.filter((item) => item !== entry))}
                      className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:pointer-events-none"
                      aria-label={`Remove ${entry}`}
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {description && (
              <p id={descriptionId} className="text-xs text-muted-foreground">
                {description}
              </p>
            )}
            {error && (
              <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
                {error}
              </p>
            )}
          </div>
        );
      }}
    />
  );
}
