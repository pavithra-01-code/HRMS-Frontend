import { useId, type ReactNode } from 'react';
import {
  useController,
  useFormContext,
  type ControllerFieldState,
  type ControllerRenderProps,
  type FieldValues,
} from 'react-hook-form';

import { Label } from '@/components/ui/label';
import { cn } from '@/utils/cn';

export interface FieldA11yProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
}

export interface BaseFieldProps {
  name: string;
  label: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

interface FormFieldProps extends BaseFieldProps {
  children: (
    field: ControllerRenderProps<FieldValues, string>,
    a11y: FieldA11yProps,
    state: ControllerFieldState,
  ) => ReactNode;
}

/**
 * Binds a control to the surrounding React Hook Form (via FormProvider) and renders label,
 * description and validation message consistently. All typed fields build on this.
 */
export function FormField({
  name,
  label,
  description,
  required,
  disabled,
  className,
  children,
}: FormFieldProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control, disabled });
  const id = useId();
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = fieldState.error ? `${id}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('grid gap-1.5', className)}>
      <Label htmlFor={id} className={cn(fieldState.error && 'text-destructive')}>
        {label}
        {required && (
          <span className="text-destructive" aria-hidden>
            *
          </span>
        )}
      </Label>
      {children(
        field,
        { id, 'aria-invalid': Boolean(fieldState.error), 'aria-describedby': describedBy },
        fieldState,
      )}
      {description && (
        <p id={descriptionId} className="text-xs text-muted-foreground">
          {description}
        </p>
      )}
      {fieldState.error?.message && (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {fieldState.error.message}
        </p>
      )}
    </div>
  );
}
