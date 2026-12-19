import { cn } from '@/utils/cn';

/** Dark glass surface shared by Relieving Letter cards (matches glass + gold look). */
export const exitGlass = cn(
  'rounded-2xl border border-white/10 bg-card/55 shadow-[0_8px_28px_-18px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]',
  'backdrop-blur-xl backdrop-saturate-150',
);

export const exitGlassInput =
  'border-white/10 bg-black/25 shadow-none focus-visible:border-primary/50 focus-visible:ring-primary/25';
