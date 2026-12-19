import { SidebarTrigger } from '@/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { modKey } from './shortcuts';

/** The sidebar collapse button, with its keyboard shortcut shown on hover. */
export function SidebarToggle({ className }: { className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <SidebarTrigger className={className} />
      </TooltipTrigger>
      <TooltipContent side="right" className="flex items-center gap-2.5">
        Collapse or expand the sidebar
        <kbd className="rounded border border-background/25 bg-background/15 px-1.5 py-0.5 font-sans text-[11px] font-medium">
          {modKey('B')}
        </kbd>
      </TooltipContent>
    </Tooltip>
  );
}
