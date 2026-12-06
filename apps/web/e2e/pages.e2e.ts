import { expect, test } from '@playwright/test';

test('page scaffold navigation, date calendar and unknown IDs', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/');
  await expect(page).toHaveURL(/\/library$/);
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link', { name: 'Library', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.getByRole('textbox', { name: 'Search collection' }).fill('mat biec');
  await expect(page.getByRole('link', { name: 'Mắt biếc', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Interstellar', exact: true })).not.toBeVisible();
  await page.getByRole('textbox', { name: 'Search collection' }).fill('');
  await page.screenshot({ path: testInfo.outputPath('library.png'), fullPage: true });
  await page.getByRole('link', { name: 'Mắt biếc', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mắt biếc', exact: true })).toBeVisible();
  await nav.getByRole('link', { name: 'Purchases', exact: true }).click();
  await page.getByRole('link', { name: 'Cinema Collection', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Cinema Collection', exact: true })).toBeVisible();

  for (const [link, heading] of [
    ['Dashboard', 'Your collection at a glance'],
    ['Discover', 'Discover'],
    ['Settings', 'Settings'],
  ] as const) {
    await nav.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
  await nav.getByRole('link', { name: 'Import', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Continue to mapping' })).toBeDisabled();
  const dateTrigger = page.getByRole('button', { name: /Purchase date/ });
  await dateTrigger.click();
  await expect(page.getByRole('dialog', { name: 'Purchase date calendar' })).toBeVisible();
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(dateTrigger).toContainText(/\d{4}-\d{2}-\d{2}/);
  await dateTrigger.click();
  await page.screenshot({ path: testInfo.outputPath('custom-calendar.png') });
  await page.keyboard.press('Escape');
  await expect(dateTrigger).toBeFocused();

  for (const [url, heading] of [
    ['/imports/history', 'Import history'],
    ['/watchlist', 'Watchlist'],
    ['/collections', 'Collections'],
    ['/login', 'Sign in to CineVault'],
  ] as const) {
    const response = await page.goto(url);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
  for (const url of ['/library/not-a-movie', '/purchases/not-a-batch']) {
    const response = await page.goto(url);
    expect(response?.status()).toBe(404);
  }
  expect(errors.filter((error) => !error.includes('404 (Not Found)'))).toEqual([]);
});

test('switches language between EN and VI and persists via cookie', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();

  await page.getByRole('button', { name: /^vi$/i }).first().click();

  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { name: 'Cài đặt', exact: true })).toBeVisible();

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { name: 'Cài đặt', exact: true })).toBeVisible();

  await page.getByRole('button', { name: /^en$/i }).first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
});
