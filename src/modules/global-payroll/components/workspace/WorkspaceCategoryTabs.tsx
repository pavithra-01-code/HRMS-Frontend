import { cn } from '@/utils/cn';

export type WorkspaceCategoryTab = {
  key: string;
  label: string;
  count?: number;
};

interface WorkspaceCategoryTabsProps {
  tabs: WorkspaceCategoryTab[];
  value: string;
  onChange: (key: string) => void;
  className?: string;
}

/** Horizontal category / status filter tabs used across workspace modules. */
export function WorkspaceCategoryTabs({
  tabs,
  value,
  onChange,
  className,
}: WorkspaceCategoryTabsProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap gap-1 border-b border-border/60',
        className,
      )}
      role="tablist"
    >
      {tabs.map((tab) => {
        const active = tab.key === value;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-sm transition-colors',
              active
                ? 'border-primary font-semibold text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' ? (
              <span
                className={cn(
                  'ml-1.5 text-xs',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                ({tab.count})
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
