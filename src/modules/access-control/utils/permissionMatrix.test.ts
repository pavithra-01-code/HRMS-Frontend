import { describe, expect, it } from 'vitest';

import { PERMISSIONS } from '@/permissions/permissions';

import {
  actionLabel,
  diffSize,
  groupSelection,
  PERMISSION_CATALOGUE,
  PERMISSION_GROUPS,
  permissionDiff,
  permissionLabel,
  selectionChecked,
  setPermission,
  sortPermissions,
  toggleGroup,
  type PermissionGroup,
} from './permissionMatrix';

const { PAYROLL, EMPLOYEE, REPORT } = PERMISSIONS;

const payroll = PERMISSION_GROUPS.find((group) => group.resource === 'PAYROLL') as PermissionGroup;

describe('permission catalogue', () => {
  it('has one group per resource and every permission once', () => {
    expect(PERMISSION_GROUPS).toHaveLength(Object.keys(PERMISSIONS).length);
    expect(new Set(PERMISSION_CATALOGUE).size).toBe(PERMISSION_CATALOGUE.length);
    expect(payroll.actions.map((action) => action.permission)).toEqual([
      PAYROLL.VIEW,
      PAYROLL.PROCESS,
      PAYROLL.CONFIGURE,
    ]);
  });

  it('labels actions and permissions for people', () => {
    expect(actionLabel('VIEW_ALL')).toBe('View all');
    expect(permissionLabel(PAYROLL.PROCESS)).toBe('Payroll · Process');
  });

  it('sorts in catalogue order and removes duplicates', () => {
    expect(sortPermissions([REPORT.VIEW, EMPLOYEE.VIEW_ALL, REPORT.VIEW])).toEqual([
      EMPLOYEE.VIEW_ALL,
      REPORT.VIEW,
    ]);
  });
});

describe('permissionDiff', () => {
  it('lists added and removed permissions between versions', () => {
    const diff = permissionDiff(
      [EMPLOYEE.VIEW_ALL, PAYROLL.VIEW],
      [EMPLOYEE.VIEW_ALL, REPORT.VIEW, PAYROLL.PROCESS],
    );
    expect(diff).toEqual({ added: [PAYROLL.PROCESS, REPORT.VIEW], removed: [PAYROLL.VIEW] });
    expect(diffSize(diff)).toBe(3);
  });

  it('is empty when nothing changed, whatever the order', () => {
    const diff = permissionDiff([REPORT.VIEW, PAYROLL.VIEW], [PAYROLL.VIEW, REPORT.VIEW]);
    expect(diffSize(diff)).toBe(0);
  });
});

describe('tri-state group selection', () => {
  it('reports all, some or none of a group', () => {
    expect(groupSelection(new Set([EMPLOYEE.VIEW_ALL]), payroll)).toBe('NONE');
    expect(groupSelection(new Set([PAYROLL.VIEW]), payroll)).toBe('SOME');
    expect(
      groupSelection(new Set([PAYROLL.VIEW, PAYROLL.PROCESS, PAYROLL.CONFIGURE]), payroll),
    ).toBe('ALL');
  });

  it('maps to checkbox states', () => {
    expect(selectionChecked('ALL')).toBe(true);
    expect(selectionChecked('SOME')).toBe('indeterminate');
    expect(selectionChecked('NONE')).toBe(false);
  });

  it('selects the whole group unless it is already complete', () => {
    expect(toggleGroup([REPORT.VIEW, PAYROLL.VIEW], payroll)).toEqual([
      PAYROLL.VIEW,
      PAYROLL.PROCESS,
      PAYROLL.CONFIGURE,
      REPORT.VIEW,
    ]);
    expect(
      toggleGroup([PAYROLL.VIEW, PAYROLL.PROCESS, PAYROLL.CONFIGURE, REPORT.VIEW], payroll),
    ).toEqual([REPORT.VIEW]);
  });

  it('switches single permissions on and off', () => {
    expect(setPermission([REPORT.VIEW], PAYROLL.VIEW, true)).toEqual([PAYROLL.VIEW, REPORT.VIEW]);
    expect(setPermission([REPORT.VIEW, PAYROLL.VIEW], PAYROLL.VIEW, false)).toEqual([REPORT.VIEW]);
  });
});
