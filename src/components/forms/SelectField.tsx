import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Option } from '@/types/common/common.types';

import { FormField, type BaseFieldProps } from './FormField';

interface SelectFieldProps extends BaseFieldProps {
  options: readonly Option[];
  placeholder?: string;
  /** Called after the form value changes, e.g. to prefill related fields. */
  onValueChange?: (value: string) => void;
}

export function SelectField({
  options,
  placeholder = 'Select…',
  onValueChange,
  ...props
}: SelectFieldProps) {
  return (
    <FormField {...props}>
      {(field, a11y) => (
        <Select
          name={field.name}
          // Avoid binding a value that is not in options (shows blank and can confuse dependents).
          value={
            options.some((option) => option.value === String(field.value ?? ''))
              ? String(field.value)
              : undefined
          }
          onValueChange={(value) => {
            // Radix reports '' when async form values arrive; no item can hold an empty value.
            if (value === '') return;
            field.onChange(value);
            onValueChange?.(value);
          }}
          disabled={field.disabled}
        >
          <SelectTrigger {...a11y} ref={field.ref} onBlur={field.onBlur} className="w-full">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
