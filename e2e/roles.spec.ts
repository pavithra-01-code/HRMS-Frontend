import { expect, test } from '@playwright/test';

import { ACCOUNTS, PASSWORD } from './fixtures/accounts.ts';
import { LoginPage } from './pages/LoginPage.ts';

/** Sidebar zones and leaves from HRMS_OLD `menu.ts` / `access.ts`. */
const ROLE_SIDEBARS = [
  {
    account: ACCOUNTS.admin,
    zones: ['My Space', 'Team', 'People', 'Settings'] as const,
    mustSee: ['My Profile', 'Team Attendance', 'Workforce', 'Access Control', 'System'],
    mustHide: ['Ask AI', 'Recruitment', 'Helpdesk'],
  },
  {
    account: ACCOUNTS.hr,
    zones: ['My Space', 'Team', 'People', 'Settings'] as const,
    mustSee: ['Time & Leave', 'Approvals', 'Workforce', 'Access Control'],
    mustHide: ['Ask AI', 'Billing'],
  },
  {
    account: ACCOUNTS.manager,
    zones: ['My Space', 'Team'] as const,
    mustSee: ['My Profile', 'Team Attendance', 'Approvals'],
    mustHide: ['Employees', 'Users', 'Audit Logs', 'Ask AI'],
  },
  {
    account: ACCOUNTS.lead,
    zones: ['My Space', 'Team'] as const,
    mustSee: ['Time & Leave', 'Approvals'],
    mustHide: ['Employees', 'Salary Components', 'Ask AI'],
  },
  {
    account: ACCOUNTS.member,
    zones: ['My Space'] as const,
    mustSee: ['My Profile', 'Time & Leave', 'My Payslips', 'Growth'],
    mustHide: ['Team Attendance', 'Employees', 'Users', 'Ask AI'],
  },
] as const;

for (const { account, zones, mustSee, mustHide } of ROLE_SIDEBARS) {
  const zoneNames = zones as readonly string[];
  test(`${account.email} keeps the HRMS_OLD sidebar for their role`, async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.signIn(account.email, PASSWORD);

    const sidebar = page.getByRole('navigation', { name: 'Main' });
    await expect(sidebar.getByRole('link', { name: 'Dashboard' })).toBeVisible();

    for (const zone of zones) {
      await expect(sidebar.getByText(zone, { exact: true })).toBeVisible();
    }
    if (!zoneNames.includes('People')) {
      await expect(sidebar.getByText('People', { exact: true })).toHaveCount(0);
    }
    if (!zoneNames.includes('Settings')) {
      await expect(sidebar.getByText('Settings', { exact: true })).toHaveCount(0);
    }
    if (!zoneNames.includes('Team')) {
      await expect(sidebar.getByText('Team', { exact: true })).toHaveCount(0);
    }

    for (const label of mustSee) {
      await expect(sidebar.getByText(label, { exact: true })).toBeVisible();
    }
    for (const label of mustHide) {
      await expect(sidebar.getByText(label, { exact: true })).toHaveCount(0);
    }
  });
}

test('HR Admin Employees still opens the workforce directory', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(ACCOUNTS.hr.email, PASSWORD);

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Workforce' }).click();
  await expect(page.getByRole('heading', { name: /Employees|Employee Directory|Workforce/ })).toBeVisible();
});

test('a member cannot open a screen designed for other roles', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto('/login?returnTo=%2Finbox');
  await login.signIn(ACCOUNTS.member.email, PASSWORD);

  await expect(page.getByText('Access restricted')).toBeVisible();
});
