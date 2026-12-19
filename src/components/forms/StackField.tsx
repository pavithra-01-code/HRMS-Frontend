import type { ReactNode } from 'react';

import { Label } from '@/components/ui/label';
import { cn } from '@/utils/cn';

interface StackFieldProps {
  label: ReactNode;
  children: ReactNode;
  hint?: string;
  className?: string;
}

/** Label + control stack for dialogs and page forms that are not on React Hook Form. */
export function StackField({ label, children, hint, className }: StackFieldProps) {
  return (
    <div className={cn('grid gap-1.5', className)}>
      <Label>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
