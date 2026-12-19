import type { ReactNode } from 'react';

import type { StatusTone } from '@/components/common/StatusBadge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/utils/cn';

export type WorkspaceContextOption = {
  value: string;
  label: string;
};

export type WorkspaceContextField = {
  key: string;
  label: string;
  value: string;
  placeholder: string;
  options: WorkspaceContextOption[];
  onChange: (value: string) => void;
};

interface WorkspaceContextBarProps {
  fields: WorkspaceContextField[];
  statusLabel?: string;
  statusTone?: StatusTone;
  readinessPercent?: number;
  readinessHint?: ReactNode;
  className?: string;
}

function ContextSelect({
  label,
  value,
  placeholder,
  options,
  onChange,
}: Omit<WorkspaceContextField, 'key'>) {
  // Remount when the bound value is cleared so Radix does not keep a stale label
  // after dependent context fields (org/pack) wipe template/profile selections.
  const selectKey = `${label}:${value || 'empty'}:${options.map((o) => o.value).join(',')}`;
  return (
    <div className="flex min-w-[150px] flex-1 flex-col gap-1">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <Select key={selectKey} value={value || undefined} onValueChange={onChange}>
        <SelectTrigger className="h-9 border-border/80 bg-white shadow-none dark:bg-background">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Context selectors used on workspace screens. */
export function WorkspaceContextBar({
  fields,
  className,
}: WorkspaceContextBarProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-end gap-3 rounded-xl border border-border/70 bg-muted/40 px-3 py-3 dark:bg-muted/20',
        className,
      )}
    >
      {fields.map((field) => (
        <ContextSelect
          key={field.key}
          label={field.label}
          value={field.value}
          placeholder={field.placeholder}
          options={field.options}
          onChange={field.onChange}
        />
      ))}
    </div>
  );
}
