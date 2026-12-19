import { expect, test, type Page } from '@playwright/test';

import { ACCOUNTS, PASSWORD } from './fixtures/accounts.ts';
import { LoginPage } from './pages/LoginPage.ts';

test.beforeEach(async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(ACCOUNTS.hr.email, PASSWORD);
});

async function openFromSidebar(page: Page, label: string) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: label }).click();
  await expect(page.getByRole('heading', { name: label, level: 1 })).toBeVisible();
}

/** HR-13 → HR-23: the Time, Pay & Growth and Service sections of the HR sidebar. */
const SCREENS = [
  'Attendance Console',
  'Shift Roster Planner',
  'Leave Balances & Accruals',
  'Holiday Calendars',
  'Payroll Run',
  'Performance Cycles',
  'Learning Admin',
  'Surveys & eNPS',
  'Helpdesk Console',
  'Announcements & Policies',
  'Reports & Compliance',
];

for (const label of SCREENS) {
  test(`${label} opens as a built screen`, async ({ page }) => {
    await openFromSidebar(page, label);
    await expect(page.getByText('Coming soon')).toHaveCount(0);
  });
}

test('a helpdesk reply is added to the open conversation', async ({ page }) => {
  await openFromSidebar(page, 'Helpdesk Console');
  const message = `Looking into this now (${Date.now()})`;
  await page.getByPlaceholder(/Write a reply/).fill(message);
  await page.getByRole('button', { name: 'Send reply' }).click();

  await expect(page.getByText(/^Reply sent on HR-/)).toBeVisible();
  await expect(page.getByRole('main').getByText(message)).toBeVisible();
});

test('a new announcement appears in the feed', async ({ page }) => {
  await openFromSidebar(page, 'Announcements & Policies');
  await page.getByRole('button', { name: 'New announcement' }).click();

  const dialog = page.getByRole('dialog');
  const headline = `Parking update ${Date.now()}`;
  await dialog.getByLabel('Headline').fill(headline);
  await dialog.getByLabel('Message').fill('Basement level 2 is closed for painting this weekend.');
  await dialog.getByRole('button', { name: 'Publish announcement' }).click();

  await expect(page.getByRole('main').getByRole('heading', { name: headline })).toBeVisible();
});

test('a statutory filing is marked as filed', async ({ page }) => {
  await openFromSidebar(page, 'Reports & Compliance');
  await page.getByRole('button', { name: 'Mark filed' }).first().click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Acknowledgement number').fill('ACK123456');
  await dialog.getByRole('button', { name: 'Mark filed' }).click();

  await expect(page.getByText(/ marked as filed$/)).toBeVisible();
});

test('the compliance calendar exports to Excel from its menu', async ({ page }) => {
  await openFromSidebar(page, 'Reports & Compliance');
  await page
    .getByRole('button', { name: 'More options for Statutory compliance calendar' })
    .click();
  await expect(page.getByRole('menuitem', { name: 'Export as PDF' })).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Export as Excel' }).click();
  expect((await download).suggestedFilename()).toMatch(/^compliance-calendar-all-.+\.xlsx$/);
});
