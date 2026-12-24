import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

const MINIMUM = 80;

export default defineConfig({
  test: {
    coverage: {
      provider: 'istanbul',
      include: ['src/**/*.ts', 'scripts/invite-sql.ts'],
      // Drawing is checked by eye. The scene's own tests still run.
      exclude: ['**/*.d.ts', '**/*.test.ts', 'src/scenes/**'],
      thresholds: { lines: MINIMUM, functions: MINIMUM, branches: MINIMUM, statements: MINIMUM },
    },
    projects: [
      {
        test: {
          name: 'shared',
          environment: 'node',
          include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
        },
      },
      {
        plugins: [
          cloudflareTest(async () => ({
            wrangler: { configPath: './wrangler.jsonc' },
            miniflare: { bindings: { TEST_MIGRATIONS: await readD1Migrations('migrations') } },
          })),
        ],
        test: {
          name: 'server',
          include: ['tests/server/**/*.test.ts'],
          setupFiles: ['tests/server/setup.ts'],
        },
      },
    ],
  },
});
