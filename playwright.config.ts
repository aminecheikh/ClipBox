import { defineConfig } from '@playwright/test';
import { DATABASE_FOLDER, SMALL_VILLAS } from './tests/e2e/databases.ts';

const PORT = 8788;
const PHONE = { width: 390, height: 760 };

const siteAt = (port: number) => `https://localhost:${port}`;

/** Runs the built app with a database folder of its own. */
const serverAt = (port: number, folder: string, before: string[] = []) => ({
  command: [
    ...before,
    `wrangler d1 migrations apply clipbox --local --persist-to ${folder}`,
    `wrangler dev --local-protocol https --port ${port} --persist-to ${folder}`,
  ].join(' && '),
  env: { CI: '1', WRANGLER_SEND_METRICS: 'false' },
  url: `${siteAt(port)}/api/health`,
  ignoreHTTPSErrors: true,
});

const SMALL = 'small/*.spec.ts';

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/invite.ts',
  fullyParallel: true,
  workers: 4,
  use: {
    baseURL: siteAt(PORT),
    ignoreHTTPSErrors: true,
    viewport: PHONE,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', testIgnore: SMALL, use: { browserName: 'chromium' } },
    { name: 'webkit', testIgnore: SMALL, use: { browserName: 'webkit' } },
    // These tests fill the villa themselves, so each browser has its own and uses it one by one.
    ...SMALL_VILLAS.map(({ browserName, port }) => ({
      name: `small-${browserName}`,
      testMatch: SMALL,
      workers: 1,
      use: { browserName, baseURL: siteAt(port) },
    })),
  ],
  // They start one after another, so only the first one builds.
  webServer: [
    serverAt(PORT, DATABASE_FOLDER, ['vite build']),
    ...SMALL_VILLAS.map(({ port, folder }) => serverAt(port, folder)),
  ],
});
