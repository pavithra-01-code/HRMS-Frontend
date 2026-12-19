import { DatePicker } from '@/components/ui/date-picker';

import { FormField, type BaseFieldProps } from './FormField';

/** Stores the value as an ISO calendar date (yyyy-MM-dd); displays it in the client's format. */
export function DateField(props: BaseFieldProps) {
  return (
    <FormField {...props}>
      {(field, a11y) => (
        <DatePicker
          {...a11y}
          name={field.name}
          value={typeof field.value === 'string' ? field.value : ''}
          disabled={field.disabled}
          required={props.required}
          onBlur={() => field.onBlur()}
          onChange={(next) => field.onChange(next || undefined)}
        />
      )}
    </FormField>
  );
}
