import { useId } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/utils/cn';

interface SettingSwitchProps {
  name: string;
  label: string;
  description?: string;
  /** Only blocks interaction; the value is still submitted with the form. */
  disabled?: boolean;
  className?: string;
}

/** A labelled on/off setting laid out as a row, for settings forms with many toggles. */
export function SettingSwitch({
  name,
  label,
  description,
  disabled,
  className,
}: SettingSwitchProps) {
  const { control } = useFormContext();
  const id = useId();
  const descriptionId = description ? `${id}-description` : undefined;

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <div
          className={cn(
            'flex items-start justify-between gap-4 rounded-lg border px-4 py-3',
            fieldState.error && 'border-destructive/50',
            className,
          )}
        >
          <div className="min-w-0 space-y-0.5">
            <Label htmlFor={id} className="text-[13px]">
              {label}
            </Label>
            {description && (
              <p id={descriptionId} className="text-xs text-muted-foreground">
                {description}
              </p>
            )}
            {fieldState.error?.message && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldState.error.message}
              </p>
            )}
          </div>
          <Switch
            id={id}
            ref={field.ref}
            name={field.name}
            checked={Boolean(field.value)}
            onCheckedChange={field.onChange}
            onBlur={field.onBlur}
            disabled={disabled}
            aria-describedby={descriptionId}
            className="mt-0.5"
          />
        </div>
      )}
    />
  );
}
