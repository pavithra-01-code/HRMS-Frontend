import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export function CanvasToolbar({
  items,
}: {
  items: readonly { label: string; icon: LucideIcon }[];
}) {
  return (
    <div className="flex flex-wrap gap-2 border-b bg-card px-4 py-3">
      {items.map(({ label, icon: Icon }) => (
        <button
          key={label}
          type="button"
          className="inline-flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-muted/40"
        >
          <Icon className="size-3.5 text-primary" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}

export function FlowConnector({ className }: { className?: string }) {
  return (
    <div className={cn('flex justify-center py-0.5', className)} aria-hidden>
      <div className="h-5 w-px bg-border" />
    </div>
  );
}

interface FlowNodeProps {
  title: string;
  detail: string;
  badge?: string;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

export function FlowNode({ title, detail, badge, selected, onClick, className }: FlowNodeProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'mx-auto flex w-full max-w-[17.5rem] items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-left shadow-sm transition-colors',
        selected
          ? 'border-primary ring-2 ring-primary/25'
          : 'hover:border-primary/35',
        className,
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-snug">{title}</span>
        <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{detail}</span>
      </span>
      {badge && (
        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
          {badge}
        </span>
      )}
    </Tag>
  );
}

export function FlowBranchLabel({ children }: { children: string }) {
  return (
    <p className="text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
      {children}
    </p>
  );
}
