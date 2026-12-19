import * as React from 'react';

import { DatePicker } from '@/components/ui/date-picker';
import { cn } from '@/utils/cn';

function toIsoValue(value: React.ComponentProps<'input'>['value']): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function emitDateChange(
  onChange: React.ChangeEventHandler<HTMLInputElement> | undefined,
  name: string | undefined,
  next: string,
) {
  onChange?.({
    target: { value: next, name: name ?? '' },
    currentTarget: { value: next, name: name ?? '' },
  } as React.ChangeEvent<HTMLInputElement>);
}

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  if (type === 'date') {
    const {
      value,
      defaultValue,
      onChange,
      onBlur,
      onFocus,
      min,
      max,
      placeholder,
      disabled,
      readOnly,
      required,
      id,
      name,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
    } = props;

    return (
      <DatePicker
        id={id}
        name={name}
        value={toIsoValue(value ?? defaultValue)}
        min={typeof min === 'string' ? min : undefined}
        max={typeof max === 'string' ? max : undefined}
        placeholder={placeholder || 'Select date'}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        className={className}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={
          ariaInvalid === true ||
          ariaInvalid === false ||
          ariaInvalid === 'true' ||
          ariaInvalid === 'false'
            ? ariaInvalid
            : undefined
        }
        onBlur={onBlur as React.FocusEventHandler<HTMLButtonElement> | undefined}
        onFocus={onFocus as React.FocusEventHandler<HTMLButtonElement> | undefined}
        onChange={(next) => emitDateChange(onChange, name, next)}
      />
    );
  }

  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30',
        'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
