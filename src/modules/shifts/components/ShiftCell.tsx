import { useState, type ComponentProps } from 'react';

import { TONE_STYLES } from '@/components/common/tones';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/utils/cn';

import { WEEKLY_OFF_CODE } from '../constants/shifts.constants';
import type { ShiftDefinition } from '../types/shifts.types';

interface ShiftCellProps {
  value: string;
  shifts: readonly ShiftDefinition[];
  label: string;
  disabled: boolean;
  onChange: (code: string) => void;
}

/**
 * A roster has hundreds of cells, so each renders a plain button and only mounts its menu
 * once opened.
 */
export function ShiftCell({ value, shifts, label, disabled, onChange }: ShiftCellProps) {
  const [open, setOpen] = useState(false);
  const shift = shifts.find((item) => item.code === value);

  const chip = (props: ComponentProps<'button'>) => (
    <button
      type="button"
      aria-label={`${label}: ${shift?.name ?? 'Weekly off'}`}
      aria-haspopup="menu"
      disabled={disabled}
      className={cn(
        'flex h-9 w-full min-w-24 flex-col items-center justify-center rounded-md border border-transparent px-2 text-xs leading-tight font-medium transition-shadow outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        shift ? TONE_STYLES[shift.tone].soft : 'border-dashed border-border text-muted-foreground',
        !disabled && 'cursor-pointer hover:ring-2 hover:ring-ring/30',
        disabled && 'cursor-not-allowed opacity-60',
      )}
      {...props}
    >
      {shift ? (
        <>
          <span>{shift.name}</span>
          <span className="text-[10px] font-normal tabular-nums opacity-80">
            {shift.start}–{shift.end}
          </span>
        </>
      ) : (
        'Off'
      )}
    </button>
  );

  if (!open) return chip({ onClick: () => setOpen(true) });

  return (
    <DropdownMenu open onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>{chip({})}</DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-56">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(code) => {
            if (code !== value) onChange(code);
            setOpen(false);
          }}
        >
          {shifts.map((item) => (
            <DropdownMenuRadioItem key={item.code} value={item.code}>
              <span
                className={cn('size-2 shrink-0 rounded-full', TONE_STYLES[item.tone].solid)}
                aria-hidden
              />
              <span className="flex-1">{item.name}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {item.start}–{item.end}
              </span>
            </DropdownMenuRadioItem>
          ))}
          <DropdownMenuRadioItem value={WEEKLY_OFF_CODE}>
            <span className="size-2 shrink-0 rounded-full bg-muted-foreground/40" aria-hidden />
            Weekly off
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
