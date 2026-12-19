import type { ReactNode } from 'react';

import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

interface PayrollOpsShellProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

/** Shared frame for payroll admin / ops screens. */
export function PayrollOpsShell({ title, description, actions, children }: PayrollOpsShellProps) {
  usePageTitle(title);
  return (
    <PageTransition className="space-y-4">
      <PageHeader title={title} description={description} actions={actions} />
      {children}
    </PageTransition>
  );
}
