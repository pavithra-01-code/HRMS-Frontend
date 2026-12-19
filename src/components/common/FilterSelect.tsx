import { useRegisterFilter } from '@/components/tables/filterRegistry';
import { TOOLBAR_SELECT_CLASS, toolbarSelectMinWidth } from '@/components/tables/toolbarSelect';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

const ALL = 'all';

interface FilterSelectProps {
  /** Plural noun, e.g. "Statuses"; the empty choice reads "All statuses". */
  label: string;
  value?: string;
  options: readonly Option[];
  onChange: (value: string | undefined) => void;
  className?: string;
}

/** A toolbar filter whose first choice clears it. */
export function FilterSelect({ label, value, options, onChange, className }: FilterSelectProps) {
  const allLabel = `All ${label.toLowerCase()}`;
  useRegisterFilter(value !== undefined, () => onChange(undefined));
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) => onChange(next === ALL ? undefined : next)}
    >
      <SelectTrigger
        className={cn(TOOLBAR_SELECT_CLASS, className)}
        style={{ minWidth: toolbarSelectMinWidth([allLabel, ...options.map((o) => o.label)]) }}
        aria-label={label}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
