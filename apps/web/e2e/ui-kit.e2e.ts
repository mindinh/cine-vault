import { expect, test } from '@playwright/test';

test('themes, keyboard overlays and responsive layout', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/ui-kit');
  await expect(
    page.getByRole('heading', { name: 'Small pieces. One warm personality.' }),
  ).toBeVisible();
  // A visible server-rendered heading alone does not prove hydration has completed.
  // Interact before Playwright's screenshot temporarily changes input caret styles.
  await page.getByRole('combobox', { name: 'Accent color' }).click();
  await page.getByRole('option', { name: 'Baby blue', exact: true }).click();
  await page.screenshot({ path: testInfo.outputPath('warm-ui-kit.png'), fullPage: true });

  const accent = page.getByRole('combobox', { name: 'Accent color' });
  await accent.click();
  await page.getByRole('option', { name: 'Plum', exact: true }).click();
  await expect(page.locator('.cv-theme')).toHaveAttribute('data-accent', 'plum');
  await page.getByRole('combobox', { name: 'Density', exact: true }).click();
  await page.getByRole('option', { name: 'Compact', exact: true }).click();
  await expect(page.locator('.cv-theme')).toHaveAttribute('data-density', 'compact');

  const trigger = page.getByRole('button', { name: 'Open dialog', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Add a movie copy' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription(
    'A preview of the dialog component. No data will be saved.',
  );
  const action = dialog.getByRole('button', { name: 'Confirm preview' });
  await expect(action).toHaveCSS('background-color', 'rgb(114, 81, 142)');
  await page.screenshot({ path: testInfo.outputPath('themed-dialog.png') });
  await dialog.getByRole('combobox', { name: 'Copy quality' }).click();
  await page.getByRole('option', { name: '1080p', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();

  await page.getByRole('button', { name: 'Open drawer' }).click();
  await expect(page.getByRole('dialog', { name: 'Copy details' })).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Edit details' }).click();
  await expect(page.getByRole('status')).toHaveText('Edit action selected.');
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflows, 'The viewport should not scroll horizontally').toBe(false);
  expect(errors).toEqual([]);
});
