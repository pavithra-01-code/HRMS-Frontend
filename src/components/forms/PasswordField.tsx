import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { FormField, type BaseFieldProps } from './FormField';

interface PasswordFieldProps extends BaseFieldProps {
  autoComplete?: 'current-password' | 'new-password';
  placeholder?: string;
}

/** Password input with a show/hide toggle. */
export function PasswordField({ autoComplete, placeholder, ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <FormField {...props}>
      {(field, a11y) => (
        <div className="relative">
          <Input
            {...field}
            {...a11y}
            type={visible ? 'text' : 'password'}
            value={field.value ?? ''}
            onChange={(event) => field.onChange(event.target.value)}
            autoComplete={autoComplete}
            placeholder={placeholder}
            className="pr-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
            aria-label={visible ? 'Hide characters' : 'Show characters'}
            aria-pressed={visible}
            onClick={() => setVisible((value) => !value)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        </div>
      )}
    </FormField>
  );
}
