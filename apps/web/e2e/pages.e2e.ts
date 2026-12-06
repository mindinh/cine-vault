import { expect, test } from '@playwright/test';

test('page navigation, auth gates, and workspace routes render cleanly', async ({
  page,
}, testInfo) => {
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
  await expect(
    page.getByRole('heading', { name: 'Sign in to view the movie library', exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('library.png'), fullPage: true });

  for (const [link, heading] of [
    ['Dashboard', 'Your collection at a glance'],
    ['Purchases', 'Purchases'],
    ['Import Excel', 'Import movies from Excel'],
    ['Discover', 'Discover'],
    ['Watchlist', 'Watchlist'],
    ['Collections', 'Collections'],
    ['Settings', 'Settings'],
  ] as const) {
    await nav.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }

  for (const [url, heading] of [
    ['/imports/history', 'Import history'],
    ['/login', 'Sign in to CineVault'],
  ] as const) {
    const response = await page.goto(url);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }

  expect(errors.filter((error) => !error.includes('401'))).toEqual([]);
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
