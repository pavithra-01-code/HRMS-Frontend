import { ROLES, type RoleId } from '@/constants/role.constants';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/modules/auth/constants/auth.constants';
import { ROLE_REGISTRY } from '@/roles/roleRegistry';
import type { AuthUser } from '@/types/auth/auth.types';

import { createMockEmployees } from './employees';

/** Where the user sits in the org; decides department / team-scoped reads. */
interface MockOrgPlacement {
  departmentId: string;
  teamMemberIds: string[];
}

export interface MockUser extends AuthUser, Partial<MockOrgPlacement> {
  password: string;
  permissions: string[];
}

const DEMO_DEPARTMENT_ID = 'dep-eng';
const AVATAR_BASE = `${import.meta.env.BASE_URL}mock/avatars`;
const DEMO_AVATARS: Record<string, string> = {
  'admin@demo.com': 'm10',
  'hr@demo.com': 'f10',
  'manager@demo.com': 'm09',
  'lead@demo.com': 'm08',
  'member@demo.com': 'f09',
};
const DEMO_TEAM_SIZE = 6;

const demoTeam = createMockEmployees()
  .filter((employee) => employee.departmentId === DEMO_DEPARTMENT_ID)
  .slice(0, DEMO_TEAM_SIZE)
  .map((employee) => employee.id);

const PLACEMENTS: Partial<Record<RoleId, MockOrgPlacement>> = {
  [ROLES.MANAGER]: { departmentId: DEMO_DEPARTMENT_ID, teamMemberIds: [] },
  [ROLES.TEAM_LEAD]: { departmentId: DEMO_DEPARTMENT_ID, teamMemberIds: demoTeam },
};

export const MOCK_USERS: MockUser[] = DEMO_ACCOUNTS.map((account, index) => {
  const [firstName, ...rest] = account.fullName.split(' ');
  return {
    id: `user-${index + 1}`,
    email: account.email,
    firstName: firstName ?? account.fullName,
    lastName: rest.join(' ') || firstName || account.fullName,
    fullName: account.fullName,
    companyId: 'company-demo',
    companyName: 'Aetram',
    isSystemAdmin: account.role === ROLES.SUPER_ADMIN,
    avatarUrl: `${AVATAR_BASE}/${DEMO_AVATARS[account.email] ?? 'm01'}.webp`,
    roles: [account.role],
    password: DEMO_PASSWORD,
    permissions: [...ROLE_REGISTRY[account.role].permissions],
    ...PLACEMENTS[account.role],
  };
});
