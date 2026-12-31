import { expect, test } from '@playwright/test';

test('public catalog shows sign-in gate for management actions', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add Plant' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to manage plants' })).toBeVisible();
});

test('admin can sign in and complete a CRUD flow', async ({ page }) => {
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;
  test.skip(!email || !password, 'Set E2E_EMAIL and E2E_PASSWORD to run authenticated CRUD.');

  const plantName = `E2E Plant ${Date.now()}`;
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByLabel('Email').fill(email!);
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Admin' })).toBeVisible();

  await page.getByRole('button', { name: 'Add Plant' }).click();
  await page.getByLabel('Plant Name').fill(plantName);
  await page.getByLabel('Category').selectOption('Other');
  await page.getByLabel('Plant Image').setInputFiles({
    name: 'e2e-plant.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
  });
  await page.getByRole('button', { name: 'Insert' }).click();
  await expect(page.getByText(`Added "${plantName}".`)).toBeVisible({ timeout: 20_000 });

  const card = page.locator('article').filter({ hasText: plantName });
  await card.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).last().click();
  await expect(page.getByText(`Deleted "${plantName}".`)).toBeVisible({ timeout: 20_000 });
});
