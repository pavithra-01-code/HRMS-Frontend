import { describe, expect, it } from 'vitest';

import { checkPermission, hasPermission, PERMISSIONS } from './permissions';

const { DASHBOARD, EMPLOYEE } = PERMISSIONS;

const context = (granted: string[], extra: { bypass?: boolean; wildcards?: boolean } = {}) => ({
  granted: new Set(granted),
  ...extra,
});

describe('hasPermission', () => {
  it('grants exact permissions only', () => {
    const ctx = context([EMPLOYEE.VIEW_TEAM]);
    expect(hasPermission(ctx, EMPLOYEE.VIEW_TEAM)).toBe(true);
    expect(hasPermission(ctx, EMPLOYEE.VIEW_ALL)).toBe(false);
  });

  it('supports global and resource wildcards', () => {
    expect(hasPermission(context(['*']), EMPLOYEE.DELETE)).toBe(true);
    expect(hasPermission(context(['employee.*']), EMPLOYEE.DELETE)).toBe(true);
    expect(hasPermission(context(['employee.*']), DASHBOARD.VIEW)).toBe(false);
  });

  it('ignores wildcards when disabled', () => {
    expect(hasPermission(context(['*'], { wildcards: false }), DASHBOARD.VIEW)).toBe(false);
  });

  it('lets bypass roles through', () => {
    expect(hasPermission(context([], { bypass: true }), EMPLOYEE.VIEW_SALARY)).toBe(true);
  });
});

describe('checkPermission', () => {
  const ctx = context([EMPLOYEE.VIEW_DEPARTMENT, DASHBOARD.VIEW]);

  it('passes an empty check', () => {
    expect(checkPermission(ctx, {})).toBe(true);
    expect(checkPermission(ctx, { anyOf: [] })).toBe(true);
  });

  it('evaluates anyOf and allOf', () => {
    expect(checkPermission(ctx, { anyOf: [EMPLOYEE.VIEW_ALL, EMPLOYEE.VIEW_DEPARTMENT] })).toBe(
      true,
    );
    expect(checkPermission(ctx, { allOf: [DASHBOARD.VIEW, EMPLOYEE.VIEW_ALL] })).toBe(false);
  });
});
