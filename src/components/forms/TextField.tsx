import type { HTMLInputTypeAttribute } from 'react';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

import { FormField, type BaseFieldProps } from './FormField';

interface TextFieldProps extends BaseFieldProps {
  type?: HTMLInputTypeAttribute;
  placeholder?: string;
  autoComplete?: string;
  multiline?: boolean;
}

export function TextField({
  type = 'text',
  placeholder,
  autoComplete,
  multiline,
  ...props
}: TextFieldProps) {
  return (
    <FormField {...props}>
      {(field, a11y) =>
        multiline ? (
          <Textarea
            {...field}
            {...a11y}
            value={field.value ?? ''}
            onChange={(event) => field.onChange(event.target.value || undefined)}
            placeholder={placeholder}
          />
        ) : (
          <Input
            {...field}
            {...a11y}
            type={type}
            value={field.value ?? ''}
            onChange={(event) => {
              const { value, valueAsNumber } = event.target;
              if (value === '') field.onChange(undefined);
              else field.onChange(type === 'number' ? valueAsNumber : value);
            }}
            placeholder={placeholder}
            autoComplete={autoComplete}
          />
        )
      }
    </FormField>
  );
}
