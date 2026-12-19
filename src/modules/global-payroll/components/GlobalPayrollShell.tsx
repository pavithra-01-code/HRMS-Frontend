import type { ReactNode } from 'react';

import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

interface GlobalPayrollShellProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

/** Shared frame for Global Payroll screens (independent of PayrollOpsShell). */
export function GlobalPayrollShell({
  title,
  description,
  actions,
  children,
}: GlobalPayrollShellProps) {
  usePageTitle(title);
  return (
    <PageTransition className="space-y-3">
      <PageHeader title={title} description={description} actions={actions} />
      {children}
    </PageTransition>
  );
}
