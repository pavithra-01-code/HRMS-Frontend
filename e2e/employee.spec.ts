import { expect, test, type Page } from '@playwright/test';

import { ACCOUNTS, PASSWORD } from './fixtures/accounts.ts';
import { LoginPage } from './pages/LoginPage.ts';

test.beforeEach(async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto('/login?returnTo=%2Femployees');
  await login.signIn(ACCOUNTS.hr.email, PASSWORD);
  await expect(page.getByRole('heading', { name: 'Employee Directory' })).toBeVisible();
});

async function chooseOption(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option }).click();
}

async function fillRequiredFields(page: Page, workEmail: string) {
  await page.getByLabel('First name').fill('Zara');
  await page.getByLabel('Last name').fill('Khan');
  await page.getByLabel('Work email').fill(workEmail);
  await chooseOption(page, 'Department', 'Engineering');
  await page.getByLabel('Designation').fill('Platform Engineer');
  await page.getByLabel('Date of joining').click();
  await page.getByRole('gridcell').filter({ hasText: /^15$/ }).first().click();
}

const addEmployeeButton = (page: Page) => page.getByRole('button', { name: 'Add employee' });

test('searches the directory through the URL', async ({ page }) => {
  await page.getByRole('button', { name: 'Table view' }).click();
  await page.getByPlaceholder('Search by name, code or email').fill('EMP-1001');
  await expect(page).toHaveURL(/q=EMP-1001/);
  await expect(page.getByRole('row')).toHaveCount(2);
});

test('filters stay tucked away until opened and the list can show as cards', async ({ page }) => {
  const status = page.getByRole('combobox', { name: 'Statuses' });
  await expect(status).toBeHidden();

  await page.getByRole('button', { name: 'Filter' }).click();
  await chooseOption(page, 'Statuses', 'Probation');
  await expect(page).toHaveURL(/status=PROBATION/);
  await expect(page.getByRole('button', { name: 'Filter 1 applied' })).toBeVisible();

  await page.getByRole('button', { name: 'Grid view' }).click();
  await expect(page.getByRole('table')).toHaveCount(0);
  await expect(page.getByRole('listitem').filter({ hasText: 'Probation' }).first()).toBeVisible();

  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page).not.toHaveURL(/status=/);
  await page.getByRole('button', { name: 'Table view' }).click();
  await expect(page.getByRole('table')).toBeVisible();
});

test('adds an employee and opens their profile', async ({ page }) => {
  await page.getByRole('link', { name: 'Add employee' }).first().click();
  await expect(page.getByRole('heading', { name: 'Add employee' })).toBeVisible();

  await addEmployeeButton(page).click();
  await expect(page.getByText('First name is required')).toBeVisible();

  await fillRequiredFields(page, 'zara.khan@demo.com');
  await addEmployeeButton(page).click();

  await expect(page.getByRole('heading', { name: 'Zara Khan' })).toBeVisible();
  await expect(page.getByText('Zara Khan was added')).toBeVisible();
});

test('shows server validation errors on the field', async ({ page }) => {
  await page.getByRole('button', { name: 'Table view' }).click();
  await page.getByPlaceholder('Search by name, code or email').fill('EMP-1001');
  const existingEmail = await page
    .getByRole('cell')
    .filter({ hasText: /@demo\.com$/ })
    .first()
    .textContent();

  await page.getByRole('link', { name: 'Add employee' }).first().click();
  await fillRequiredFields(page, existingEmail ?? '');
  await addEmployeeButton(page).click();

  await expect(page.getByText('This email is already used by another employee')).toBeVisible();
});
