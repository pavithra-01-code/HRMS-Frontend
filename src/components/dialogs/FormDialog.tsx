import type { ReactNode } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { cn } from '@/utils/cn';

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** The form, including its own <FormActions>. */
  children: ReactNode;
  className?: string;
  /** Drawer width; default matches payroll compact create/edit. */
  width?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  summary?: ReactNode;
  footer?: ReactNode;
}

/** Create/edit form shell as the uniform compact right drawer used across HRMS. */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  width = 'md',
  summary,
  footer,
}: FormDialogProps) {
  return (
    <CompactFormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      summary={summary}
      footer={footer}
      width={width}
      className={cn(className)}
    >
      {children}
    </CompactFormSheet>
  );
}
