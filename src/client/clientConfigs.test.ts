import { describe, expect, it } from 'vitest';

import { MODULE_KEYS, NAV_ITEM_KEYS } from '@/config/moduleRegistry';
import { ROLE_SCREEN_KEYS } from '@/roles/roleRegistry';
import type { ClientOverride } from '@/types/client/client.types';

import { resolveClientConfig } from './resolveClientConfig';

/** Every client override in the repo must resolve to a valid configuration (`npm run validate:clients`). */
const overrides = import.meta.glob<{ default: ClientOverride }>('./overrides/*/index.ts', {
  eager: true,
});

describe('client overrides', () => {
  it('finds at least one override', () => {
    expect(Object.keys(overrides).length).toBeGreaterThan(0);
  });

  it.each(Object.entries(overrides))('%s resolves to a valid config', (path, module) => {
    const clientId = path.split('/')[2];
    const config = resolveClientConfig({
      override: module.default.config,
      knownModuleKeys: MODULE_KEYS,
      knownNavItemKeys: [...NAV_ITEM_KEYS, ...ROLE_SCREEN_KEYS],
    });
    expect(config.clientId).toBe(clientId);
  });

  it.each(Object.entries(overrides))('%s only uses extension modes add/replace', (_, module) => {
    for (const extension of module.default.extensions) {
      expect(['add', 'replace']).toContain(extension.mode);
    }
  });
});
