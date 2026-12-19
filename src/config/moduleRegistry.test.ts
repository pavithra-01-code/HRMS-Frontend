import { describe, expect, it } from 'vitest';

import { defaultClientConfig } from '@/client/default/default.config';
import { PERMISSIONS } from '@/permissions/permissions';

import { FEATURE_FLAGS } from './featureFlags';
import { getActiveModules, getAvailableModules, MODULE_REGISTRY } from './moduleRegistry';

const flags = { ...FEATURE_FLAGS };
const keys = (modules: { key: string }[]) => modules.map((module) => module.key);

describe('module registry', () => {
  it('has unique keys and base paths', () => {
    expect(new Set(keys([...MODULE_REGISTRY])).size).toBe(MODULE_REGISTRY.length);
    expect(new Set(MODULE_REGISTRY.map((m) => m.basePath)).size).toBe(MODULE_REGISTRY.length);
  });

  it('only declares access permissions that the module owns', () => {
    for (const module of MODULE_REGISTRY) {
      for (const permission of module.accessPermissions) {
        expect(module.permissions).toContain(permission);
      }
    }
  });

  it('respects client module switches', () => {
    const clientConfig = { ...defaultClientConfig, modules: { employee: { enabled: false } } };
    expect(keys(getAvailableModules({ clientConfig, flags }))).not.toContain('employee');
  });

  it('filters active modules by the user permissions', () => {
    const active = getActiveModules({
      clientConfig: defaultClientConfig,
      flags,
      permissions: { granted: new Set([PERMISSIONS.DASHBOARD.VIEW]) },
    });
    // workplace-settings uses empty accessPermissions so every signed-in user can open personal prefs.
    expect(keys(active)).toEqual(['workplace-settings', 'dashboard']);
  });
});
