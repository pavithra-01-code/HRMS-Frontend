/** Accounts served by the development mock API (see src/modules/auth/constants). */
export const PASSWORD = 'Password@123';

export const ACCOUNTS = {
  admin: { email: 'admin@demo.com', firstName: 'Aarav' },
  hr: { email: 'hr@demo.com', firstName: 'Priya' },
  manager: { email: 'manager@demo.com', firstName: 'Rohan' },
  lead: { email: 'lead@demo.com', firstName: 'Kabir' },
  member: { email: 'member@demo.com', firstName: 'Neha' },
} as const;
