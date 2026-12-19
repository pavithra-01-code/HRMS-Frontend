import { motion, useReducedMotion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';

import { fadeIn, fadeInUp, staggerChildren } from './variants';

interface FadeInProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Animates direct <FadeInItem> children one after another. */
  stagger?: boolean;
}

export function FadeIn({ children, className, style, stagger = false }: FadeInProps) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      className={className}
      style={style}
      variants={stagger ? staggerChildren : fadeIn}
      initial="hidden"
      animate="visible"
    >
      {children}
    </motion.div>
  );
}

export function FadeInItem({ children, className, style }: Omit<FadeInProps, 'stagger'>) {
  return (
    <motion.div className={className} style={style} variants={fadeInUp}>
      {children}
    </motion.div>
  );
}
