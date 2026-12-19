import type { Transition, Variants } from 'motion/react';

export const MOTION_DURATION = {
  fast: 0.15,
  base: 0.25,
  slow: 0.4,
} as const;

export const easeOut: Transition = { duration: MOTION_DURATION.base, ease: [0.16, 1, 0.3, 1] };

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: easeOut },
  exit: { opacity: 0, y: -4, transition: { duration: MOTION_DURATION.fast } },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: easeOut },
};

export const staggerChildren: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};
