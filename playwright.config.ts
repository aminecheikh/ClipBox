import { defineConfig } from '@playwright/test';
import { DATABASE_FOLDER } from './tests/e2e/invite.ts';

const PORT = 8788;
const SITE = `https://localhost:${PORT}`;
const PHONE = { width: 390, height: 760 };

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/invite.ts',
  fullyParallel: true,
  workers: 4,
  use: { baseURL: SITE, ignoreHTTPSErrors: true, viewport: PHONE, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: [
      'vite build',
      `wrangler d1 migrations apply clipbox --local --persist-to ${DATABASE_FOLDER}`,
      `wrangler dev --local-protocol https --port ${PORT} --persist-to ${DATABASE_FOLDER}`,
    ].join(' && '),
    env: { CI: '1', WRANGLER_SEND_METRICS: 'false' },
    url: `${SITE}/api/health`,
    ignoreHTTPSErrors: true,
  },
});
