import { expect, test } from '@playwright/test';

test('loads the mock dashboard', async ({ page }) => {
  await page.goto('/?config=test');
  await expect(page.locator('.item').first()).toBeVisible();
  await expect(page.getByText('Spotlights', { exact: true }).first()).toBeVisible();
});

test('toggles a switch tile on click', async ({ page }) => {
  await page.goto('/?config=test');
  await page.locator('.item').first().waitFor({ timeout: 15_000 });
  const tile = page.locator('.item', { hasText: 'Spotlights' }).first();
  await expect(tile).toContainText('Off');
  await tile.click();
  await expect(tile).toContainText('On');
});

test('opens graph popup and closes with Escape', async ({ page }) => {
  await page.goto('/?config=test');
  await page.evaluate(() => window.openPage(3));
  await page.getByText('Graph', { exact: true }).first().click();
  await expect(page.locator('.history-popup')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.history-popup')).toHaveCount(0);
});

test('shows screensaver controls', async ({ page }) => {
  await page.goto('/?config=test');
  await page.evaluate(() => window.showScreensaver());
  await expect(page.locator('.screensaver')).toBeVisible();
  await expect(page.locator('.screensaver-button')).toHaveCount(3);
  await page.mouse.click(10, 10);
  await expect(page.locator('.screensaver')).toBeHidden();
});

test('still loads offline after reload', async ({ page, context }) => {
  await page.goto('/?config=test');
  await expect(page.locator('.item').first()).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  // Reload once online so the active SW intercepts and caches assets + config.
  await page.reload();
  await expect(page.locator('.item').first()).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.item').first()).toBeVisible();
  await expect(page.getByText('Spotlights', { exact: true }).first()).toBeVisible();
});
