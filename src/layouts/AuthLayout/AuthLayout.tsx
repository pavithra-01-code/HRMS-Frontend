import { Palette, ShieldCheck } from 'lucide-react';
import { Outlet } from 'react-router';

import { BrandLogo } from '@/components/common/BrandLogo';
import { ExtensionSlot } from '@/components/common/ExtensionSlot';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { useClientConfig } from '@/stores/client/client.store';
import { useUiStore } from '@/stores/ui/ui.store';

import { DefaultLoginHero } from './DefaultLoginHero';

/** Public pages (sign in, password reset). The client chooses the variant and hero. */
export function AuthLayout() {
  const { branding, loginScreen } = useClientConfig();
  const setPersonaliseOpen = useUiStore((state) => state.setPersonaliseOpen);
  const heroProps = {
    productName: branding.productName,
    tagline: loginScreen.tagline,
    slides: loginScreen.slides,
  };

  const form = (
    <div className="w-full max-w-[420px] tracking-normal">
      <PageTransition>
        <Outlet />
      </PageTransition>
    </div>
  );

  if (loginScreen.variant === 'centered') {
    return (
      <main className="flex min-h-svh items-center justify-center p-6 tracking-normal">
        <div className="flex w-full max-w-[400px] flex-col items-center gap-8 text-center">
          <BrandLogo />
          {form}
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-svh bg-background tracking-normal lg:h-svh lg:grid-cols-2 lg:overflow-hidden">
      <aside className="relative hidden min-h-0 lg:block lg:h-full">
        <ExtensionSlot
          point="auth.login.hero"
          props={heroProps}
          empty={<DefaultLoginHero {...heroProps} />}
        />
      </aside>
      <div className="flex min-h-0 flex-col overflow-y-auto bg-card px-6 py-7 md:px-12">
        <div className="flex items-center justify-between gap-3">
          <span className="size-9" aria-hidden />
          <BrandLogo className="h-9" />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 text-muted-foreground"
            aria-label="Personalise"
            onClick={() => setPersonaliseOpen(true)}
          >
            <Palette className="size-4" aria-hidden />
          </Button>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">{form}</div>
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-xs leading-5 text-muted-foreground">
          <span>
            © {new Date().getFullYear()} {branding.companyName}. All rights reserved.
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" aria-hidden /> Secure, role-based access
          </span>
        </footer>
      </div>
    </main>
  );
}
