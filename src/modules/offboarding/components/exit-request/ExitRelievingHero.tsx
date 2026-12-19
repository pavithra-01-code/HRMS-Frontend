import { FilePenLine } from 'lucide-react';

import heroArt from '@/assets/images/offboarding/relieving-letter-hero.jpg';
import { cn } from '@/utils/cn';

import { exitGlass } from './exitGlass';

/** Top banner — dark glass + blended document/pen art (mockup). */
export function ExitRelievingHero() {
  return (
    <header
      className={cn(
        exitGlass,
        'relative isolate min-h-[7.5rem] overflow-hidden px-5 py-6 sm:min-h-[8.5rem] sm:px-7 sm:py-7',
      )}
    >
      {/* Soft gold wash behind the glass */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_280px_at_12%_0%,color-mix(in_oklch,var(--primary)_22%,transparent),transparent_60%)]"
      />

      {/* Circled mockup art — fades into glass on the left */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-[55%] max-w-xl sm:w-[48%]"
      >
        <img
          src={heroArt}
          alt=""
          className="h-full w-full object-cover object-[70%_45%] opacity-90"
          style={{
            maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.35) 28%, black 58%)',
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.35) 28%, black 58%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-card/80" />
        <div className="absolute inset-0 bg-gradient-to-t from-card/50 via-transparent to-card/20" />
      </div>

      <div className="relative z-[1] flex max-w-[min(100%,36rem)] items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_10px_28px_-8px] shadow-primary sm:size-14">
          <FilePenLine className="size-6 sm:size-7" aria-hidden />
        </span>
        <div className="min-w-0 pt-0.5">
          <h1 className="text-xl font-bold tracking-tight text-foreground drop-shadow-sm sm:text-2xl">
            Request Exit (Offboarding)
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-[15px]">
            Submit your employee exit request to initiate the offboarding process.
          </p>
        </div>
      </div>
    </header>
  );
}
