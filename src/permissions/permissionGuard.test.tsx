import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { ROLES } from '@/constants/role.constants';
import { usePermissionStore } from '@/stores/permission/permission.store';

import { Can, PermissionGuard } from './permissionGuard';
import { PERMISSIONS } from './permissions';

const { EMPLOYEE } = PERMISSIONS;

beforeEach(() => usePermissionStore.getState().reset());

describe('Can', () => {
  it('hides children without the permission', () => {
    usePermissionStore.getState().setPermissions([EMPLOYEE.VIEW_DEPARTMENT], [ROLES.MANAGER]);
    render(
      <>
        <Can permission={EMPLOYEE.VIEW_DEPARTMENT}>view</Can>
        <Can permission={EMPLOYEE.DELETE}>delete</Can>
      </>,
    );
    expect(screen.getByText('view')).toBeInTheDocument();
    expect(screen.queryByText('delete')).not.toBeInTheDocument();
  });

  it('lets bypass roles see everything', () => {
    usePermissionStore.getState().setPermissions([], [ROLES.SUPER_ADMIN]);
    render(<Can permission={EMPLOYEE.VIEW_SALARY}>salary</Can>);
    expect(screen.getByText('salary')).toBeInTheDocument();
  });
});

describe('PermissionGuard', () => {
  it('renders the fallback when access is denied', () => {
    render(
      <PermissionGuard anyOf={[EMPLOYEE.VIEW_ALL]} fallback={<p>denied</p>}>
        directory
      </PermissionGuard>,
    );
    expect(screen.getByText('denied')).toBeInTheDocument();
  });
});
