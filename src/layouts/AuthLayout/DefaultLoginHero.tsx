import type { ExtensionPropsMap } from '@/config/module.types';

import { LoginSlider } from './LoginSlider';

/** Fallback hero for the split login screen when no client replaces `auth.login.hero`. */
export function DefaultLoginHero({
  productName,
  tagline,
  slides,
}: ExtensionPropsMap['auth.login.hero']) {
  if (slides?.length) {
    return (
      <div className="absolute inset-0">
        <LoginSlider slides={slides} productName={productName} tagline={tagline} />
      </div>
    );
  }

  return (
    <div className="relative flex size-full min-h-svh flex-col justify-end gap-4 overflow-hidden bg-brand-gradient p-10 text-primary-foreground lg:min-h-0">
      <div
        aria-hidden
        className="absolute -top-32 -right-32 size-[28rem] rounded-full bg-white opacity-15 blur-3xl"
      />
      <p className="relative text-5xl font-bold tracking-tight">{productName}</p>
      {tagline && <p className="relative max-w-md text-lg opacity-80">{tagline}</p>}
    </div>
  );
}
