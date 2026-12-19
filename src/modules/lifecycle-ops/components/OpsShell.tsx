import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

import { PageShell } from '@/components/common/PageShell';
import { cn } from '@/utils/cn';

interface OpsShellProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  tabs: readonly { to: string; label: string }[];
  children: ReactNode;
}

export function OpsShell({ title, description, actions, tabs, children }: OpsShellProps) {
  return (
    <PageShell
      title={title}
      description={description}
      actions={actions}
      lead={
        <nav
          className="inline-flex flex-wrap gap-1 rounded-xl border border-border/70 bg-card/70 p-1"
          aria-label="Section navigation"
        >
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground',
                  isActive && 'bg-primary/12 font-semibold text-primary shadow-sm',
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      }
    >
      {children}
    </PageShell>
  );
}

export function statusTone(status?: string | null): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  const value = (status ?? '').toLowerCase();
  if (value.includes('approv') || value.includes('complet') || value.includes('releas') || value.includes('convert')) {
    return 'success';
  }
  if (value.includes('reject') || value.includes('cancel') || value.includes('fail')) return 'danger';
  if (value.includes('pend') || value.includes('draft') || value.includes('progress') || value.includes('invit')) {
    return 'warning';
  }
  if (value.includes('submit') || value.includes('verif')) return 'info';
  return 'neutral';
}
