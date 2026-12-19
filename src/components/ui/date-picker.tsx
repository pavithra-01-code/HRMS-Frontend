import { CalendarIcon } from 'lucide-react';
import { useMemo, useState, type FocusEventHandler } from 'react';

import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useClientConfig } from '@/stores/client/client.store';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/date/formatDate';
import { parseDate, toISODate } from '@/utils/date/parseDate';

export type DatePickerProps = {
  id?: string;
  name?: string;
  value?: string;
  onChange?: (value: string) => void;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  placeholder?: string;
  min?: string;
  max?: string;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
};

function calendarBound(iso?: string, endOfDay = false): Date | undefined {
  const date = parseDate(iso);
  if (!date) return undefined;
  if (endOfDay) date.setHours(23, 59, 59, 999);
  return date;
}

/** Calendar-date control. Stores yyyy-MM-dd and shows the client locale format. */
export function DatePicker({
  id,
  name,
  value = '',
  onChange,
  onBlur,
  onFocus,
  disabled,
  readOnly,
  required,
  placeholder = 'Select date',
  min,
  max,
  className,
  ...a11y
}: DatePickerProps) {
  const { locale } = useClientConfig();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<Date>(() => parseDate(value) ?? new Date());
  const selected = parseDate(value) ?? undefined;
  const minDate = useMemo(() => calendarBound(min), [min]);
  const maxDate = useMemo(() => calendarBound(max, true), [max]);
  const startMonth = useMemo(() => {
    const year = new Date().getFullYear();
    return minDate ?? new Date(year - 80, 0);
  }, [minDate]);
  const endMonth = useMemo(() => {
    const year = new Date().getFullYear();
    return maxDate ?? new Date(year + 20, 11);
  }, [maxDate]);

  function pick(date?: Date) {
    onChange?.(date ? toISODate(date) : '');
    setOpen(false);
  }

  return (
    <Popover
      modal
      open={open}
      onOpenChange={(next) => {
        if (disabled || readOnly) return;
        if (next) setMonth(selected ?? new Date());
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          onBlur={onBlur}
          onFocus={onFocus}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-required={required}
          data-slot="date-picker"
          className={cn(
            'flex h-9 w-full min-w-[10.5rem] items-center gap-2 rounded-md border border-input bg-background px-3 py-1 text-left text-sm shadow-xs transition-[color,box-shadow] outline-none',
            'hover:bg-accent/40',
            'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
            'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
            'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
            'dark:bg-input/30 dark:hover:bg-input/50',
            !selected && 'text-muted-foreground',
            className,
          )}
          {...a11y}
        >
          <span className="min-w-0 flex-1 truncate">
            {selected ? formatDate(selected, locale.dateFormat) : placeholder}
          </span>
          <CalendarIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="bottom"
        sideOffset={8}
        collisionPadding={{ top: 72, bottom: 24, left: 12, right: 12 }}
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="z-[200] w-auto overflow-visible border bg-popover p-0 shadow-lg"
      >
        <Calendar
          mode="single"
          // Use chevron caption (not native <select> dropdowns) — OS month lists
          // render white-on-white / overflow outside the popover in dark theme.
          captionLayout="label"
          month={month}
          onMonthChange={setMonth}
          selected={selected}
          defaultMonth={selected}
          startMonth={startMonth}
          endMonth={endMonth}
          weekStartsOn={locale.weekStartsOn}
          className="rounded-md bg-popover p-3"
          disabled={(date) => {
            if (minDate && date < minDate) return true;
            if (maxDate && date > maxDate) return true;
            return false;
          }}
          onSelect={(date) => pick(date)}
        />
      </PopoverContent>
      {name ? <input type="hidden" name={name} value={value} /> : null}
    </Popover>
  );
}
