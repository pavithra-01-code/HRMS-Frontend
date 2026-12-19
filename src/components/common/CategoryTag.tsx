import type { LucideIcon } from 'lucide-react';

import { cn } from '@/utils/cn';

import { TONE_STYLES, type AccentTone } from './tones';

interface CategoryTagProps {
  label: string;
  icon: LucideIcon;
  tone: AccentTone;
  className?: string;
}

/** Tinted tag with a leading icon, for what a row belongs to (category, department) rather than its status. */
export function CategoryTag({ label, icon: Icon, tone, className }: CategoryTagProps) {
  return (
    <span
      title={label}
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium',
        TONE_STYLES[tone].soft,
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{label}</span>
    </span>
  );
}
