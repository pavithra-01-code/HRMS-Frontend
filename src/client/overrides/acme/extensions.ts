import type { ClientExtension } from '@/config/module.types';

export const acmeExtensions: ClientExtension[] = [
  {
    point: 'auth.login.hero',
    key: 'acme.login-hero',
    mode: 'replace',
    load: () => import('./AcmeLoginHero'),
  },
];
