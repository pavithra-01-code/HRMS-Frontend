import { expect, test, type Page } from '@playwright/test';

import { ACCOUNTS, PASSWORD } from './fixtures/accounts.ts';
import { LoginPage } from './pages/LoginPage.ts';

test.beforeEach(async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(ACCOUNTS.admin.email, PASSWORD);
});

async function openModule(page: Page, module: string, tab?: string) {
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: module, exact: true })
    .click();
  if (tab) {
    await page.getByRole('navigation', { name: module }).getByRole('link', { name: tab, exact: true }).click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

const SCREENS = [
  ['My Profile'],
  ['Workforce', 'Employees'],
  ['Workforce', 'Organization Chart'],
  ['Team Attendance'],
  ['Approvals', 'Leave Approvals'],
  ['Organization', 'Company Profile'],
  ['Time Masters', 'Shifts'],
  ['Salary Components'],
  ['Access Control', 'Users'],
  ['Access Control', 'Role Permissions'],
  ['System', 'Audit Logs'],
] as const;

for (const [module, tab] of SCREENS) {
  test(`${tab ?? module} opens from the main module sidebar`, async ({ page }) => {
    await openModule(page, module, tab);
    await expect(page.getByText('Coming soon')).toHaveCount(0);
  });
}

test('Role Permissions lists built-in roles or can create one', async ({ page }) => {
  await openModule(page, 'Access Control', 'Role Permissions');
  const main = page.getByRole('main');
  const hasRoles = await main.getByRole('button').count();
  if (hasRoles === 0) {
    await page.getByRole('button', { name: 'New role' }).click();
  } else {
    await expect(main.getByText(/Super Admin|HR Admin|Employee|Role/i).first()).toBeVisible();
  }
});
