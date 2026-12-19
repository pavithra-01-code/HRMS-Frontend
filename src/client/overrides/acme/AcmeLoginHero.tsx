import { HardHat } from 'lucide-react';

import type { ExtensionPropsMap } from '@/config/module.types';

export default function AcmeLoginHero({
  productName,
  tagline,
}: ExtensionPropsMap['auth.login.hero']) {
  return (
    <div className="flex h-full flex-col justify-between rounded-3xl bg-primary p-10 text-primary-foreground">
      <HardHat className="size-10" aria-hidden />
      <div className="space-y-3">
        <h2 className="text-3xl font-semibold">{productName}</h2>
        {tagline && <p className="text-lg opacity-90">{tagline}</p>}
        <p className="text-sm opacity-75">
          Report every incident. Check your shift roster before you clock in.
        </p>
      </div>
    </div>
  );
}
