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

test('the org chart starts at the top of the hierarchy and lists positions', async ({ page }) => {
  await openFromSidebar(page, 'Org Chart & Positions');
  const main = page.getByRole('main');
  await expect(main.getByText('Chief Executive Officer').first()).toBeVisible();

  await main.getByRole('tab', { name: 'Positions' }).click();
  await main.getByRole('button', { name: 'Table view' }).click();
  await expect(main.getByPlaceholder('Search positions')).toBeVisible();
  await expect(main.getByRole('row').nth(1)).toBeVisible();
});

test('documents switch between the library and e-sign envelopes', async ({ page }) => {
  await openFromSidebar(page, 'Documents & e-Sign');
  const main = page.getByRole('main');
  await expect(main.getByRole('button', { name: 'Upload document' })).toBeVisible();
  await main.getByRole('button', { name: 'Table view' }).click();

  await main.getByRole('tab', { name: /e-Sign/ }).click();
  await expect(main.getByRole('tab', { name: /e-Sign/ })).toHaveAttribute('aria-selected', 'true');
  await expect(main.getByRole('row').nth(1)).toBeVisible();
});

test('a candidate moves to the next pipeline stage from their profile', async ({ page }) => {
  await openFromSidebar(page, 'Recruitment Pipeline');
  await page
    .getByRole('region', { name: /^Screening/ })
    .locator('[draggable=true] button')
    .first()
    .click();

  const sheet = page.getByRole('dialog');
  const name = (await sheet.getByRole('heading').first().textContent()) ?? '';
  await sheet.getByRole('button', { name: 'Move to Interview' }).click();

  await expect(page.getByText(`${name} moved to Interview`)).toBeVisible();
});

test('the pipeline also lists candidates as a table or as cards', async ({ page }) => {
  await openFromSidebar(page, 'Recruitment Pipeline');
  const main = page.getByRole('main');

  await main.getByRole('button', { name: 'Table view' }).click();
  await main.getByRole('button', { name: 'Filter' }).click();
  await main.getByRole('combobox', { name: 'Stages' }).click();
  await page.getByRole('option', { name: 'Screening' }).click();
  const firstRow = main.getByRole('row').nth(1);
  await expect(firstRow).toContainText('Screening');

  await firstRow.getByRole('button', { name: /^Actions for/ }).click();
  await page.getByRole('menuitem', { name: 'Move to Interview' }).click();
  await expect(page.getByText(/moved to Interview/)).toBeVisible();

  await main.getByRole('button', { name: 'Grid view' }).click();
  await expect(main.getByRole('table')).toHaveCount(0);
  await main.getByRole('button', { name: 'Board view' }).click();
  await expect(main.getByRole('region', { name: /^Screening/ })).toBeVisible();
});

test('an offer pending approval is approved and sent', async ({ page }) => {
  await openFromSidebar(page, 'Offer Letters');
  await page.getByRole('button', { name: 'Table view' }).click();
  await page
    .getByRole('main')
    .getByRole('row')
    .filter({ hasText: 'Pending approval' })
    .first()
    .click();

  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('Letter preview')).toBeVisible();
  await sheet.getByRole('button', { name: 'Approve & send' }).click();

  await expect(page.getByText(/^Approve & send · /)).toBeVisible();
});

test('ticking an onboarding task updates the checklist progress', async ({ page }) => {
  await openFromSidebar(page, 'Onboarding & Induction');
  await page.getByRole('main').getByRole('button').filter({ hasText: 'Checklist' }).first().click();

  const sheet = page.getByRole('dialog');
  const task = sheet.getByRole('checkbox', { checked: false }).first();
  const id = (await task.getAttribute('id')) ?? '';
  await task.click();

  await expect(sheet.locator(`[id="${id}"]`)).toBeChecked();
});

test('a cleared exit moves its full and final settlement forward', async ({ page }) => {
  await openFromSidebar(page, 'Offboarding & F&F');
  await page.getByRole('button', { name: 'Table view' }).click();
  await page
    .getByRole('main')
    .getByRole('row')
    .filter({ hasText: 'F&F settlement' })
    .first()
    .click();

  const sheet = page.getByRole('dialog');
  const name = (await sheet.getByRole('heading').first().textContent()) ?? '';
  await sheet.getByRole('button', { name: /^(Approve F&F|Mark as paid)$/ }).click();

  await expect(page.getByText(new RegExp(` · ${name}$`))).toBeVisible();
});
