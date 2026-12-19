import { Pause, Play } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import { BrandLogo } from '@/components/common/BrandLogo';
import type { LoginSlide } from '@/types/client/client.types';
import { cn } from '@/utils/cn';

const SLIDE_INTERVAL_MS = 6000;
const IMAGE_FADE_S = 1.2;
const IMAGE_ZOOM = 1.06;

interface LoginSliderProps {
  slides: LoginSlide[];
  productName: string;
  tagline?: string;
}

/** Full-bleed, auto-rotating product highlights for the split login screen. */
export function LoginSlider({ slides, productName }: LoginSliderProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const canRotate = slides.length > 1;
  const playing = canRotate && !paused && !reduceMotion;
  const active = slides[index % slides.length];

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(
      () => setIndex((current) => (current + 1) % slides.length),
      SLIDE_INTERVAL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [playing, index, slides.length]);

  if (!active) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={`${productName} highlights`}
      className="relative size-full min-h-svh overflow-hidden bg-primary text-white lg:min-h-0"
    >
      {slides.map((slide, slideIndex) => (
        <motion.img
          key={slide.image}
          src={slide.image}
          alt=""
          aria-hidden
          className="absolute inset-0 size-full object-cover object-center"
          initial={false}
          animate={{
            opacity: slideIndex === index ? 1 : 0,
            scale: slideIndex === index && playing ? IMAGE_ZOOM : 1,
          }}
          transition={{
            opacity: { duration: reduceMotion ? 0 : IMAGE_FADE_S, ease: 'easeInOut' },
            scale: { duration: playing ? SLIDE_INTERVAL_MS / 1000 + IMAGE_FADE_S : 0.6 },
          }}
        />
      ))}
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-br from-black/65 via-black/40 to-black/20"
      />

      <div className="relative flex h-full flex-col justify-between p-8 xl:p-10">
        <BrandLogo className="h-12 w-auto max-w-[200px] drop-shadow-lg" />

        <div className="space-y-6">
          <div aria-live={playing ? 'off' : 'polite'} className="min-h-40">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={index}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${slides.length}`}
                className="max-w-lg space-y-3"
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
              >
                {active.eyebrow && (
                  <p className="text-[11px] font-bold tracking-[0.14em] text-amber-200 uppercase">
                    {active.eyebrow}
                  </p>
                )}
                <h2 className="text-3xl leading-snug font-semibold tracking-normal text-balance xl:text-[40px]">
                  {active.title}
                </h2>
                <p className="text-[15px] leading-7 tracking-normal text-white/80">{active.description}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {canRotate && (
            <div className="flex items-center gap-4">
              <div className="flex flex-1 gap-2">
                {slides.map((slide, slideIndex) => (
                  <button
                    key={slide.image}
                    type="button"
                    className="group relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/25 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                    aria-label={`Show slide ${slideIndex + 1}: ${slide.title}`}
                    aria-current={slideIndex === index}
                    onClick={() => setIndex(slideIndex)}
                  >
                    {slideIndex === index && (
                      <motion.span
                        key={`${index}-${String(playing)}`}
                        className="absolute inset-y-0 left-0 rounded-full bg-white"
                        initial={{ width: playing ? '0%' : '100%' }}
                        animate={{ width: '100%' }}
                        transition={{
                          duration: playing ? SLIDE_INTERVAL_MS / 1000 : 0,
                          ease: 'linear',
                        }}
                      />
                    )}
                    <span
                      aria-hidden
                      className={cn(
                        'absolute inset-0 rounded-full bg-white/0 transition-colors',
                        slideIndex !== index && 'group-hover:bg-white/30',
                      )}
                    />
                  </button>
                ))}
              </div>
              {!reduceMotion && (
                <button
                  type="button"
                  className="flex size-9 items-center justify-center rounded-full border border-white/25 bg-white/15 backdrop-blur-md transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                  aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
                  onClick={() => setPaused((value) => !value)}
                >
                  {paused ? (
                    <Play className="size-4" aria-hidden />
                  ) : (
                    <Pause className="size-4" aria-hidden />
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
