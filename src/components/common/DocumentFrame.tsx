import type { ReactNode } from 'react';

import footerUrl from '@/assets/images/pdf/footer.png';
import headerUrl from '@/assets/images/pdf/header.png';
import { cn } from '@/utils/cn';

const FOOTER_ALT =
  'Aetram Trades Private Limited, No. 113-134, Unit No.308, 3rd Floor, Beta wing-Raheja Towers, Anna salai, Chennai 600002.';

interface DocumentFrameProps {
  children: ReactNode;
  className?: string;
}

/** On-screen letterhead. The same images print on every generated PDF. */
export function DocumentFrame({ children, className }: DocumentFrameProps) {
  return (
    <article
      className={cn(
        'overflow-hidden rounded-lg border bg-card text-[13px] leading-relaxed shadow-xs',
        className,
      )}
    >
      <img src={headerUrl} alt="Aetram" className="block w-full bg-black object-contain" />
      <div className="space-y-5 p-5 sm:p-8">{children}</div>
      <img src={footerUrl} alt={FOOTER_ALT} className="block w-full bg-black object-contain" />
    </article>
  );
}
