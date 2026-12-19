import { expect, test } from '@playwright/test';

import { ACCOUNTS, PASSWORD } from './fixtures/accounts.ts';
import { LoginPage } from './pages/LoginPage.ts';

test.beforeEach(async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(ACCOUNTS.hr.email, PASSWORD);
});

test('the HR home shows the organisation overview and the HR’s own day', async ({ page }) => {
  for (const card of [
    'Total Employees',
    'Present Today',
    'On Leave & Absent',
    'Open Positions',
    'Employee Number Growth',
    'Workforce Distribution',
    'Recruitment Pipeline',
    'Member Work Hours',
    'Attendance Overview',
    'Leave Requests',
  ]) {
    // "Present Today" appears on both its KPI card and the attendance overview tile.
    await expect(page.getByRole('main').getByText(card, { exact: true }).first()).toBeVisible();
  }
});

test('approving a leave request removes it from the pending list', async ({ page }) => {
  await expect(page.getByText('3 pending')).toBeVisible();
  await page
    .getByRole('button', { name: /^Approve leave for / })
    .first()
    .click();
  await page.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();

  await expect(page.getByText('Leave approved')).toBeVisible();
  await expect(page.getByText('2 pending')).toBeVisible();
});

test('cards can be hidden with Manage Cards', async ({ page }) => {
  await expect(page.getByText('Member Work Hours', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Manage Cards' }).click();
  await page.getByRole('checkbox', { name: 'Member work hours' }).click();

  await expect(page.getByText('Member Work Hours', { exact: true })).toHaveCount(0);
});

test('Ctrl+S toggles full screen', async ({ page }) => {
  const fullscreen = () => page.evaluate(() => document.fullscreenElement !== null);
  await expect(page.locator('#main-content h1')).toBeVisible();

  await page.keyboard.press('ControlOrMeta+s');
  await expect.poll(fullscreen).toBe(true);

  await page.keyboard.press('ControlOrMeta+s');
  await expect.poll(fullscreen).toBe(false);
});
