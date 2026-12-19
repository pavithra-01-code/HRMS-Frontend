import { cn } from '@/utils/cn';

import type { EmployeeProfileNavItem } from '../../constants/employeeProfile.constants';

interface ProfileSectionNavProps {
  items: readonly EmployeeProfileNavItem[];
  activeId: EmployeeProfileNavItem['id'];
  onSelect: (id: EmployeeProfileNavItem['id']) => void;
}

export function ProfileSectionNav({ items, activeId, onSelect }: ProfileSectionNavProps) {
  return (
    <nav aria-label="Profile sections" className="space-y-1">
      {items.map((item) => {
        const active = item.id === activeId;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={cn(
              'flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors',
              active
                ? 'border-primary/20 bg-primary/10 font-medium text-foreground shadow-[inset_3px_0_0_0_hsl(var(--primary))]'
                : 'border-transparent hover:bg-muted/60',
            )}
            aria-current={active ? 'page' : undefined}
          >
            <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
              {item.completion}%
            </span>
          </button>
        );
      })}
    </nav>
  );
}
