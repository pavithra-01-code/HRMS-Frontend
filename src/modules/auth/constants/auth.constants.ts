import { ROLES } from '@/constants/role.constants';

/**
 * Accounts served by the development mock API (src/mocks). Only rendered when
 * VITE_API_MOCKING is "true", so production builds drop them.
 */
export const DEMO_PASSWORD = 'Password@123';

export const DEMO_ACCOUNTS = [
  {
    email: 'admin@demo.com',
    fullName: 'Aarav Mehta',
    role: ROLES.SUPER_ADMIN,
    label: 'Super Admin',
  },
  { email: 'hr@demo.com', fullName: 'Priya Sharma', role: ROLES.HR_ADMIN, label: 'HR Admin' },
  { email: 'manager@demo.com', fullName: 'Rohan Iyer', role: ROLES.MANAGER, label: 'Manager' },
  { email: 'lead@demo.com', fullName: 'Kabir Malhotra', role: ROLES.TEAM_LEAD, label: 'Team Lead' },
  { email: 'member@demo.com', fullName: 'Neha Kapoor', role: ROLES.MEMBER, label: 'Member' },
] as const;
