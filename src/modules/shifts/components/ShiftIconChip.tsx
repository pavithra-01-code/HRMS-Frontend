import { TONE_STYLES } from '@/components/common/tones';
import { cn } from '@/utils/cn';

import { DEFAULT_SHIFT_ICON, SHIFT_ICONS, WEEKLY_OFF_ICON } from '../constants/shifts.constants';
import type { ShiftDefinition } from '../types/shifts.types';

interface ShiftIconChipProps {
  /** Undefined for the weekly off. */
  shift?: ShiftDefinition;
  size?: 'sm' | 'md';
  className?: string;
}

/** The shift's icon on its tone; the weekly off is muted, as it is in the roster grid. */
export function ShiftIconChip({ shift, size = 'md', className }: ShiftIconChipProps) {
  const Icon = shift ? (SHIFT_ICONS[shift.code] ?? DEFAULT_SHIFT_ICON) : WEEKLY_OFF_ICON;
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg',
        size === 'md' ? 'size-9' : 'size-6 rounded-md',
        shift ? TONE_STYLES[shift.tone].soft : 'bg-muted text-muted-foreground',
        className,
      )}
    >
      <Icon className={size === 'md' ? 'size-[18px]' : 'size-3.5'} aria-hidden />
    </span>
  );
}
