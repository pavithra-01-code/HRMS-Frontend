import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ROLES, type BuiltInRoleId } from '@/constants/role.constants';
import { ROLE_REGISTRY } from '@/roles/roleRegistry';
import { renderWithProviders } from '@tests/utils/renderWithProviders';

import { useNavigation } from './useNavigation';

function NavigationProbe() {
  const { home, groups } = useNavigation();
  return (
    <ul>
      {home && <li>home: {home.label}</li>}
      {groups.flatMap((group) =>
        group.items.map((item) => (
          <li key={item.key}>
            {group.label}: {item.label}
          </li>
        )),
      )}
    </ul>
  );
}

const renderAs = (role: BuiltInRoleId, options: Parameters<typeof renderWithProviders>[1] = {}) =>
  renderWithProviders(<NavigationProbe />, {
    roles: [role],
    permissions: ROLE_REGISTRY[role].permissions,
    ...options,
  });

const entries = () => screen.getAllByRole('listitem').map((item) => item.textContent);

describe('useNavigation', () => {
  it.each([
    [ROLES.SUPER_ADMIN, 'home: Dashboard', ['My Space: Time & Leave', 'People: Workforce', 'People: Payroll']],
    [ROLES.HR_ADMIN, 'home: Dashboard', ['My Space: Time & Leave', 'Team: Approvals', 'People: Payroll']],
    [ROLES.MANAGER, 'home: Dashboard', ['My Space: Time & Leave', 'Team: Team Attendance']],
    [ROLES.TEAM_LEAD, 'home: Dashboard', ['My Space: Time & Leave', 'Team: Approvals']],
    [ROLES.MEMBER, 'home: Dashboard', ['My Space: Time & Leave', 'My Space: My Payslips']],
  ])('builds the %s sidebar from its layout', (role, home, includes) => {
    renderAs(role);
    expect(entries()[0]).toBe(home);
    expect(entries()).toEqual(expect.arrayContaining(includes));
  });

  it('only offers designed screens to the roles that list them', () => {
    renderAs(ROLES.MEMBER, {
      client: {
        navigation: {
          layouts: {
            MEMBER: {
              home: { item: 'dashboard.home', label: 'My Home' },
              sections: [
                {
                  key: 'mixed',
                  label: 'Mixed',
                  items: ['member.my-profile', 'manager.leave-calendar'],
                },
              ],
            },
          },
        },
      },
    });
    expect(entries()).toEqual(['home: My Home', 'Mixed: My Profile']);
  });

  it('uses the widest role when a user has several', () => {
    renderWithProviders(<NavigationProbe />, {
      roles: [ROLES.MEMBER, ROLES.MANAGER],
      permissions: ROLE_REGISTRY[ROLES.MANAGER].permissions,
    });
    expect(entries()[0]).toBe('home: Dashboard');
  });

  it('drops items the user is not permitted to open', () => {
    renderAs(ROLES.HR_ADMIN, { permissions: ROLE_REGISTRY[ROLES.MEMBER].permissions });
    expect(entries()[0]).toBe('home: Dashboard');
    expect(entries()).not.toContain('People: Workforce');
  });

  it('applies client label overrides', () => {
    renderAs(ROLES.HR_ADMIN, {
      client: {
        navigation: {
          layouts: {
            HR_ADMIN: {
              home: { item: 'dashboard.home', label: 'People Hub' },
              sections: [
                {
                  key: 'people',
                  label: 'Our people',
                  items: [{ key: 'employee.directory', label: 'Crew' }],
                },
              ],
            },
          },
        },
      },
    });
    expect(entries()).toEqual(['home: People Hub', 'Our people: Crew']);
  });
});
