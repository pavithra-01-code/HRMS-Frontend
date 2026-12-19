import { describe, expect, it } from 'vitest';

import { allSubtabIds, countSubtabs, SCREEN_SUBTABS, subtabOn } from './companyModuleSubtabs';
import { ROLE_SCREENS } from './roleRegistry';
import { COMPANY_MODULES, moduleAccess, moduleScreenGroups, moduleScreens } from './companyModules';

const PATHS = new Map(ROLE_SCREENS.map((screen) => [screen.key, screen.path]));
const pathOf = (key: string) => PATHS.get(key);

describe('company modules', () => {
  it('lists the sidebar screens of every module', () => {
    for (const module of COMPANY_MODULES) {
      expect(moduleScreens()[module.key]?.length, module.key).toBeGreaterThan(0);
    }
  });

  it('collects screens from every role (HR and manager Team menus)', () => {
    const labels = (moduleScreens()['team-approvals'] ?? []).map((screen) => screen.label);
    expect(labels).toEqual(expect.arrayContaining(['Leave Approvals', 'Attendance Approvals']));
    // HR and manager each add their own Leave Approvals screen.
    expect(labels.filter((label) => label === 'Leave Approvals').length).toBeGreaterThan(1);
  });

  it('hides nothing when every module is on', () => {
    const access = moduleAccess([], pathOf);
    expect(access.hiddenNavKeys.size).toBe(0);
    expect(access.moduleForPath('/ops/payroll/run-desk')).toBeUndefined();
  });

  it('hides Payroll from the menu and blocks its URLs when it is off', () => {
    const access = moduleAccess(['payroll'], pathOf);
    expect(access.hiddenNavKeys.has('nav.payroll')).toBe(true);
    expect(access.hiddenNavKeys.has('hr.company-loan-workspace')).toBe(true);
    expect(access.moduleForPath('/ops/payroll/run-desk')?.key).toBe('payroll');
    expect(access.moduleForPath('/ops/payroll/runs/42')?.key).toBe('payroll');
    expect(access.moduleForPath('/global-payroll/payroll-setup')).toBeUndefined();
    expect(access.moduleForPath('/me/payslips')).toBeUndefined();
    expect(access.moduleForPath('/ops/payrollish')).toBeUndefined();
  });

  it('hides a single-screen My Space group such as My Payslips', () => {
    const access = moduleAccess(['pay'], pathOf);
    expect(access.moduleForPath('/me/payslips')?.key).toBe('pay');
    expect(access.moduleForPath('/me/attendance')).toBeUndefined();
  });

  it('keeps a screen shared with a module that is still on', () => {
    // Departments sits under both Organization and Time Masters → Setup.
    const access = moduleAccess(['organization'], pathOf);
    const departments = ROLE_SCREENS.find((screen) => screen.key === 'hr.departments');
    expect(departments).toBeDefined();
    expect(access.hiddenNavKeys.has('hr.departments')).toBe(false);
    expect(access.moduleForPath(departments?.path ?? '')).toBeUndefined();
  });

  it("never blocks another module's screens through a shared URL prefix", () => {
    for (const module of COMPANY_MODULES.filter((item) => !item.locked)) {
      const access = moduleAccess([module.key], pathOf);
      for (const other of COMPANY_MODULES.filter((item) => item.key !== module.key)) {
        for (const screen of moduleScreens()[other.key] ?? []) {
          const path = pathOf(screen.key);
          if (!path) continue;
          expect(
            access.moduleForPath(path),
            `${module.key} off blocks ${other.key}: ${path}`,
          ).toBeUndefined();
        }
      }
    }
  });

  it('gives every screen switch a unique id the API accepts', () => {
    const ids = COMPANY_MODULES.flatMap((module) =>
      (moduleScreenGroups()[module.key] ?? []).map((g) => g.id),
    );
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id.length, id).toBeLessThanOrEqual(64);
      expect(id, id).toMatch(/^[a-z0-9-]+\.[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it('turns off one screen inside a module that stays on', () => {
    const leave = moduleScreenGroups().time?.find((group) => group.label === 'My Leave');
    expect(leave).toBeDefined();
    const access = moduleAccess([leave?.id ?? ''], pathOf);
    expect(access.disabledScreens.has(leave?.id ?? '')).toBe(true);
    expect(access.hiddenNavKeys.has('nav.time')).toBe(false);
    for (const key of leave?.keys ?? []) expect(access.hiddenNavKeys.has(key)).toBe(true);
    const leavePath = pathOf(leave?.keys[0] ?? '');
    expect(leavePath).toBeDefined();
    expect(access.moduleForPath(leavePath ?? '')).toMatchObject({
      kind: 'screen',
      label: 'My Leave',
    });
    const attendance = moduleScreenGroups().time?.find((group) => group.label === 'My Attendance');
    expect(access.moduleForPath(pathOf(attendance?.keys[0] ?? '') ?? '')).toBeUndefined();
  });

  it('blocks a switched-off screen inside a module path prefix', () => {
    const run = moduleScreenGroups().payroll?.find((group) => group.label === 'Run Payroll');
    expect(run).toBeDefined();
    const access = moduleAccess([run?.id ?? ''], pathOf);
    const path = pathOf(run?.keys[0] ?? '');
    expect(access.moduleForPath(path ?? '')?.kind).toBe('screen');
  });

  it('never blocks another screen when one screen is off', () => {
    for (const module of COMPANY_MODULES) {
      for (const group of moduleScreenGroups()[module.key] ?? []) {
        const access = moduleAccess([group.id], pathOf);
        for (const other of COMPANY_MODULES.flatMap((m) => moduleScreenGroups()[m.key] ?? [])) {
          if (other.id === group.id) continue;
          for (const key of other.keys) {
            if (group.keys.includes(key)) continue;
            const path = pathOf(key);
            if (!path || group.keys.some((own) => pathOf(own) === path)) continue;
            expect(
              access.moduleForPath(path),
              `${group.id} off blocks ${other.id}: ${path}`,
            ).toBeUndefined();
          }
        }
      }
    }
  });

  it('ignores screen switches for Access Control', () => {
    const ids = (moduleScreenGroups().access ?? []).map((group) => group.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(moduleAccess(ids, pathOf).disabledScreens.size).toBe(0);
  });

  it('attaches every sub-tab list to a real tab', () => {
    const ids = new Set(
      COMPANY_MODULES.flatMap((module) =>
        (moduleScreenGroups()[module.key] ?? []).map((g) => g.id),
      ),
    );
    for (const id of Object.keys(SCREEN_SUBTABS)) expect(ids.has(id), id).toBe(true);
    expect(countSubtabs(SCREEN_SUBTABS['global-payroll.payroll-setup'])).toBeGreaterThan(10);
  });

  it('gives every sub-tab switch a unique id the API accepts, inside a module that allows it', () => {
    const screenIds = new Set(
      COMPANY_MODULES.flatMap((module) =>
        (moduleScreenGroups()[module.key] ?? []).map((g) => g.id),
      ),
    );
    const ids = allSubtabIds();
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id.length, id).toBeLessThanOrEqual(64);
      expect(id, id).toMatch(/^[a-z0-9-]+\.[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(screenIds.has(id), `${id} clashes with a screen switch`).toBe(false);
      expect(id.startsWith('access.'), id).toBe(false);
    }
  });

  it('hides a sub-tab when it or a sub-tab above it is off', () => {
    const screen = 'global-payroll.payroll-setup';
    const offOnly =
      (...off: string[]) =>
      (id: string) =>
        !off.includes(id);
    expect(subtabOn(screen, 'simulator', offOnly())).toBe(true);
    expect(subtabOn(screen, 'simulator', offOnly('global-payroll.loan-simulator'))).toBe(false);
    expect(subtabOn(screen, 'simulator', offOnly('global-payroll.setup-payroll-setup'))).toBe(
      false,
    );
    expect(subtabOn(screen, 'policies', offOnly('global-payroll.loan-simulator'))).toBe(true);
    // The Payroll module's own Loan tabs are switched separately.
    expect(
      subtabOn(
        'payroll.loan-and-advance-policies',
        'simulator',
        offOnly('global-payroll.loan-simulator'),
      ),
    ).toBe(true);
    // Unknown tabs stay visible.
    expect(subtabOn(screen, 'not-a-tab', offOnly('global-payroll.setup-payroll-setup'))).toBe(true);
  });

  it('keeps the menu heading of grouped tabs (Time Masters → Configuration / Setup)', () => {
    const sections = new Set((moduleScreenGroups()['time-masters'] ?? []).map((g) => g.section));
    expect(sections).toEqual(new Set(['Configuration', 'Setup']));
  });

  it('never switches off a locked module', () => {
    const access = moduleAccess(['global-payroll', 'workforce', 'access'], pathOf);
    expect(access.disabled.size).toBe(0);
    expect(access.hiddenNavKeys.size).toBe(0);
  });
});
