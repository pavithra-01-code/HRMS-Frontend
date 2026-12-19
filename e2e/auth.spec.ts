import { expect, test } from '@playwright/test';

import { ACCOUNTS, PASSWORD } from './fixtures/accounts.ts';
import { LoginPage } from './pages/LoginPage.ts';

test.describe('authentication', () => {
  test('signs in and lands on the role home', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.signIn(ACCOUNTS.hr.email, PASSWORD);

    await expect(page).toHaveURL(/\/home$/);
    await expect(page).toHaveTitle(/HR Dashboard/);
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: new RegExp(`^Good (morning|afternoon|evening), ${ACCOUNTS.hr.firstName}$`),
      }),
    ).toBeVisible();
  });

  test('rejects wrong credentials', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.signIn(ACCOUNTS.hr.email, 'wrong-password');

    await expect(page.getByText('The email or password is incorrect.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('returns to the requested page after sign-in', async ({ page }) => {
    await page.goto('/employees');
    await expect(page).toHaveURL(/\/login\?returnTo=%2Femployees$/);

    await new LoginPage(page).signIn(ACCOUNTS.manager.email, PASSWORD);
    await expect(page).toHaveURL(/\/employees$/);
  });

  test('blocks pages the role cannot access', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto('/login?returnTo=%2Femployees');
    await login.signIn(ACCOUNTS.member.email, PASSWORD);

    await expect(page.getByText('Access restricted')).toBeVisible();
    await expect(page.getByRole('link', { name: /Directory|My Team|Workforce/ })).toHaveCount(0);
  });

  test('signs out', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.signIn(ACCOUNTS.admin.email, PASSWORD);

    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
