import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';

import { DEPARTMENT_ICON_KEYS, DEPARTMENT_ICONS } from '@/components/common/departmentIcons';
import { FormField, type BaseFieldProps } from '@/components/forms/FormField';
import { cn } from '@/utils/cn';

/** Picks the icon shown on the department's tag across the app. */
export function DepartmentIconField(props: BaseFieldProps) {
  return (
    <FormField {...props}>
      {(field, a11y) => (
        <RadioGroupPrimitive.Root
          {...a11y}
          ref={field.ref}
          value={field.value ?? ''}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
          disabled={field.disabled}
          className="grid grid-cols-8 gap-1.5"
        >
          {DEPARTMENT_ICON_KEYS.map((key) => {
            const { label, icon: Icon } = DEPARTMENT_ICONS[key];
            return (
              <RadioGroupPrimitive.Item
                key={key}
                value={key}
                aria-label={label}
                title={label}
                className={cn(
                  'flex aspect-square items-center justify-center rounded-md border text-muted-foreground transition-colors outline-none',
                  'hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  'data-[state=checked]:border-primary data-[state=checked]:bg-primary/10 data-[state=checked]:text-primary',
                )}
              >
                <Icon className="size-4" aria-hidden />
              </RadioGroupPrimitive.Item>
            );
          })}
        </RadioGroupPrimitive.Root>
      )}
    </FormField>
  );
}
