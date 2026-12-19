import type { ReactNode } from 'react';

import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePageTitle } from '@/hooks/ui/usePageTitle';

interface LifecycleOpsShellProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

export function LifecycleOpsShell({ title, description, actions, children }: LifecycleOpsShellProps) {
  usePageTitle(title);
  return (
    <PageTransition className="space-y-4">
      <PageHeader title={title} description={description} actions={actions} />
      {children}
    </PageTransition>
  );
}
