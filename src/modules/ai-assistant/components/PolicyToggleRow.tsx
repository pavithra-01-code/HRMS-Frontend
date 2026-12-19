import { useId, type ReactNode } from 'react';
import { useController, useFormContext, type FieldPathByValue } from 'react-hook-form';

import { Switch } from '@/components/ui/switch';

import type { AiPolicyInput } from '../schemas/aiPolicies.schema';

interface PolicyToggleRowProps {
  name: FieldPathByValue<AiPolicyInput, boolean>;
  label: string;
  description?: string;
  badge?: ReactNode;
  disabled?: boolean;
}

/** A labelled switch row bound to the AI policy form. */
export function PolicyToggleRow({
  name,
  label,
  description,
  badge,
  disabled,
}: PolicyToggleRowProps) {
  const { control } = useFormContext<AiPolicyInput>();
  const { field, fieldState } = useController({ control, name });
  const id = useId();
  const errorId = fieldState.error ? `${id}-error` : undefined;

  return (
    <div className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0 space-y-0.5">
        <label htmlFor={id} className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
          {label}
          {badge}
        </label>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
        {fieldState.error?.message && (
          <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
            {fieldState.error.message}
          </p>
        )}
      </div>
      <Switch
        id={id}
        name={name}
        checked={field.value}
        onCheckedChange={field.onChange}
        onBlur={field.onBlur}
        disabled={disabled}
        aria-invalid={Boolean(fieldState.error)}
        aria-describedby={errorId}
      />
    </div>
  );
}
