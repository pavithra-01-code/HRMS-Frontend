import { expect, test } from '@playwright/test';

import { ACCOUNTS, PASSWORD } from './fixtures/accounts.ts';
import { LoginPage } from './pages/LoginPage.ts';

const IMPORT_CSV = [
  'First name,Last name,Work email,Department,Designation,Employment type,Date of joining',
  'Meera,Iyer,meera.iyer@demo.com,Engineering,Software Engineer,Full-time,2026-11-02',
  'Riya,Das,not-an-email,Legal,Analyst,Freelance,soon',
].join('\n');

test.beforeEach(async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(ACCOUNTS.hr.email, PASSWORD);
});

test('confirms an employee on probation', async ({ page }) => {
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Probation & Confirmation' })
    .click();
  await page.getByRole('button', { name: 'Table view' }).click();
  const firstRow = page.getByRole('row').nth(1);
  const name = (await firstRow.locator('p').first().textContent()) ?? '';

  await firstRow.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Confirm employment' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm' }).click();

  await expect(page.getByText(`${name} is confirmed`)).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(0);
});

test('imports the valid rows of a CSV and skips the rest', async ({ page }) => {
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Workforce' })
    .click();
  await expect(page.getByRole('navigation', { name: 'Main' }).getByText('Bulk Import')).toHaveCount(
    0,
  );
  await page.getByRole('link', { name: 'Bulk import' }).click();
  await expect(page).toHaveURL(/\/employees\/import$/);
  await page.locator('input[type=file]').setInputFiles({
    name: 'joiners.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(IMPORT_CSV),
  });

  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Unknown department “Legal”')).toBeVisible();
  await page.getByRole('button', { name: 'Import 1 employee' }).click();

  await expect(page.getByRole('main').getByText('1 employee imported')).toBeVisible();
  await expect(page.getByText('1 row was skipped')).toBeVisible();
});
