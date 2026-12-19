import { Switch } from '@/components/ui/switch';

import { FormField, type BaseFieldProps } from './FormField';

export function SwitchField(props: BaseFieldProps) {
  return (
    <FormField {...props}>
      {(field, a11y) => (
        <Switch
          {...a11y}
          ref={field.ref}
          name={field.name}
          checked={Boolean(field.value)}
          onCheckedChange={field.onChange}
          onBlur={field.onBlur}
          disabled={field.disabled}
        />
      )}
    </FormField>
  );
}
