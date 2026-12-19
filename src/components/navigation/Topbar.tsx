import type { ReactNode } from 'react';

import { Separator } from '@/components/ui/separator';
import { useSidebar } from '@/components/ui/sidebar';

import { SidebarToggle } from './SidebarToggle';

interface TopbarProps {
  search?: ReactNode;
  /** Icon buttons on the right. */
  actions?: ReactNode;
  workspace?: ReactNode;
  account?: ReactNode;
}

export function Topbar({ search, actions, workspace, account }: TopbarProps) {
  const { isMobile, state } = useSidebar();

  return (
    <header
      data-slot="topbar"
      className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border/60 bg-sidebar/95 px-4 backdrop-blur sm:gap-3 md:h-14 md:px-5"
    >
      {(isMobile || state === 'collapsed') && <SidebarToggle className="-ml-1" />}
      <div className="min-w-0 flex-1">{search}</div>
      <div className="flex items-center gap-1">{actions}</div>
      {workspace && (
        <>
          <Separator
            orientation="vertical"
            className="mx-1 hidden data-[orientation=vertical]:h-6 md:block"
          />
          {workspace}
        </>
      )}
      {account}
    </header>
  );
}
