import { expect, test } from '@playwright/test';

/**
 * Smoke E2E for the deployed build: the app shell loads, mounts into #app
 * and boots without page errors. Gameplay flows are covered by the source
 * project's own tests; keep this suite to load-level assertions.
 */
test.describe('smoke', () => {
  test('loads the game shell', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(String(err)));
    await page.goto('/adivina-la-palabra/');
    await expect(page).toHaveTitle(/Adivina la Palabra/);
    await expect(page.locator('#app')).not.toBeEmpty();
    const text = (await page.locator('body').innerText()).trim();
    expect(text.length).toBeGreaterThan(20);
    expect(pageErrors).toEqual([]);
  });

  test('service worker and manifest are reachable', async ({ request }) => {
    const manifest = await request.get('/adivina-la-palabra/manifest.webmanifest');
    expect(manifest.ok()).toBe(true);
    const sw = await request.get('/adivina-la-palabra/sw.js');
    expect(sw.ok()).toBe(true);
    const dict = await request.get('/adivina-la-palabra/dict/valid-5.json');
    expect(dict.ok()).toBe(true);
  });
});
