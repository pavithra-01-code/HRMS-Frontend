import type { ReactNode } from 'react';

import '../theme/global-onboarding.css';

interface GlobalOnboardingLayoutProps {
  children: ReactNode;
}

export function GlobalOnboardingLayout({ children }: GlobalOnboardingLayoutProps) {
  return (
    <div className="gob-theme rounded-2xl border border-[var(--gob-border)] p-5 shadow-sm sm:p-6">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-5">{children}</div>
    </div>
  );
}
