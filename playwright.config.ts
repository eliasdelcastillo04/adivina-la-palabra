import { defineConfig, devices } from '@playwright/test';

/**
 * E2E smoke for the deployed static build. The site uses absolute asset
 * paths under /adivina-la-palabra/ (GitHub Pages project base), so the
 * dev server serves the PARENT directory and the repo folder name is the
 * base path — in CI checkout the folder is named after the repo, matching.
 * Local rule: --workers=1 and only the specs for the area you changed;
 * the full suite runs in GitHub Actions (see AGENTS.md).
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:4173/adivina-la-palabra',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: process.env.PLAYWRIGHT_SKIP_WEBSERVER
    ? undefined
    : {
        command: 'python3 -m http.server 4173 --directory ..',
        url: 'http://localhost:4173/adivina-la-palabra/',
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
