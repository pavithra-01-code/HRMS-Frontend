import { describe, expect, it } from 'vitest';

import { NAV_ITEM_KEYS } from '@/config/moduleRegistry';
import { ROLE_SCREEN_KEYS } from '@/roles/roleRegistry';

import { defaultClientConfig } from './default/default.config';
import { ClientConfigError, resolveClientConfig } from './resolveClientConfig';

const known = {
  knownModuleKeys: ['dashboard', 'employee'],
  knownNavItemKeys: [...NAV_ITEM_KEYS, ...ROLE_SCREEN_KEYS],
};

function issuesOf(run: () => unknown): string[] {
  try {
    run();
  } catch (error) {
    if (error instanceof ClientConfigError) return error.issues;
    throw error;
  }
  return expect.unreachable();
}

describe('resolveClientConfig', () => {
  it('returns the product defaults without overrides', () => {
    expect(resolveClientConfig({ override: {}, ...known })).toEqual(defaultClientConfig);
  });

  it('merges build override then runtime config', () => {
    const config = resolveClientConfig({
      override: { clientId: 'acme', branding: { productName: 'Acme People' } },
      runtime: { branding: { productName: 'Acme HR' }, locale: { currency: 'USD' } },
      ...known,
    });
    expect(config.clientId).toBe('acme');
    expect(config.branding.productName).toBe('Acme HR');
    expect(config.branding.companyName).toBe(defaultClientConfig.branding.companyName);
    expect(config.locale.currency).toBe('USD');
  });

  it('rejects CSS values that could escape the theme stylesheet', () => {
    expect(() =>
      resolveClientConfig({
        override: { branding: { colors: { light: { primary: 'red; } body { display:none' } } } },
        ...known,
      }),
    ).toThrow(ClientConfigError);
  });

  it('rejects unknown top-level keys and unknown modules', () => {
    expect(() =>
      resolveClientConfig({ override: {}, runtime: { surprise: true }, ...known }),
    ).toThrow(ClientConfigError);

    expect(
      issuesOf(() =>
        resolveClientConfig({ override: { modules: { payroll: { enabled: true } } }, ...known }),
      ),
    ).toEqual(['modules.payroll: unknown module "payroll"']);
  });

  it('rejects navigation layouts that reference unknown screens', () => {
    const issues = issuesOf(() =>
      resolveClientConfig({
        override: {
          navigation: {
            layouts: {
              HR_ADMIN: {
                home: { item: 'payroll.home', label: 'Pay' },
                sections: [
                  { key: 'people', label: 'People', items: ['employee.directory', 'leave.inbox'] },
                ],
              },
            },
          },
        },
        ...known,
      }),
    );
    expect(issues).toEqual([
      'navigation.layouts.HR_ADMIN.home: unknown nav item "payroll.home"',
      'navigation.layouts.HR_ADMIN.people: unknown nav item "leave.inbox"',
    ]);
  });
});
