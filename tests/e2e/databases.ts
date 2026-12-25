import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

/** Kept apart from the database that `npm run dev` uses. */
export const DATABASE_FOLDER = '.wrangler/e2e';

/** A villa with few people in it, one for each browser. */
export const SMALL_VILLAS = [
  { browserName: 'chromium', port: 8798, folder: '.wrangler/e2e-small-chromium' },
  { browserName: 'webkit', port: 8799, folder: '.wrangler/e2e-small-webkit' },
] as const;

/** Leftovers of earlier runs would fill the villa. */
export const START_EMPTY = ['DELETE FROM characters', 'DELETE FROM people'];

/** The local database refuses writes side by side, so send everything at once. */
export const runSql = (folder: string, statements: string[]) =>
  promisify(execFile)('npx', [
    ...['wrangler', 'd1', 'execute', 'clipbox', '--local', '--persist-to', folder],
    ...['--command', statements.join(';\n')],
  ]);
