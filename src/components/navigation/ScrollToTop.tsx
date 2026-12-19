import { ArrowUp } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

import { useT } from '@/i18n/useTranslate';

/** How far down the page before the button shows, in pixels. */
const SHOW_AFTER = 600;

function scrollRoot() {
  return document.getElementById('main-content');
}

/** Floating button that returns a long page to the top. */
export function ScrollToTop() {
  const t = useT();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const root = scrollRoot();
    const update = () => setVisible((root?.scrollTop ?? window.scrollY) > SHOW_AFTER);
    update();
    root?.addEventListener('scroll', update, { passive: true });
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      root?.removeEventListener('scroll', update);
      window.removeEventListener('scroll', update);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          aria-label={t('Back to top')}
          title={t('Back to top')}
          onClick={() => {
            const root = scrollRoot();
            if (root) root.scrollTo({ top: 0, behavior: 'smooth' });
            else window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          initial={{ opacity: 0, y: 16, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.8 }}
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="fixed right-5 bottom-5 z-40 flex size-11 items-center justify-center rounded-full bg-brand-gradient text-primary-foreground shadow-lg shadow-primary/30 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:right-8 md:bottom-8"
        >
          <ArrowUp className="size-5" aria-hidden />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
