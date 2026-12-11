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

  test('ranking view opens from the portal with all game tabs', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(String(err)));
    await page.goto('/adivina-la-palabra/');
    await page.locator('#boton-juegos').click();
    await page.locator('[data-accion="ranking"]').click();
    await expect(page.locator('#ranking [data-root] [role="tab"]')).toHaveCount(10);
    await expect(page.locator('#ranking')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('header fits at 390px without truncation or horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/adivina-la-palabra/');
    const metrics = await page.evaluate(() => {
      const title = document.querySelector('.titulo__texto');
      return {
        titleTruncated: title ? title.scrollWidth > title.clientWidth + 1 : true,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      };
    });
    expect(metrics.titleTruncated).toBe(false);
    expect(metrics.overflowX).toBe(false);
  });
});
