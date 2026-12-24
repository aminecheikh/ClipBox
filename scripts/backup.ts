import { execFile } from 'node:child_process';
import { chmod, mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs, promisify } from 'node:util';

/** Beside the repo, because a backup holds real emails and the repo is public. */
const FOLDER = resolve(import.meta.dirname, '../../clipbox data/backups');
const ONLY_ME = { folder: 0o700, file: 0o600 };

const { values: options } = parseArgs({ options: { local: { type: 'boolean', default: false } } });

async function main() {
  await mkdir(FOLDER, { recursive: true, mode: ONLY_ME.folder });
  const time = new Date().toISOString().slice(0, 19).replaceAll(':', '-');
  const file = join(FOLDER, `clipbox-${options.local ? 'local-' : ''}${time}.sql`);
  const where = options.local ? '--local' : '--remote';
  await promisify(execFile)('npx', [
    ...['wrangler', 'd1', 'export', 'clipbox', where, '--skip-confirmation'],
    ...['--output', file],
  ]);
  await chmod(file, ONLY_ME.file);
  const hasPeople = /CREATE TABLE\s+["`]?people/i.test(await readFile(file, 'utf8'));
  if (!hasPeople) throw new Error(`The backup looks incomplete: ${file}`);
  console.log(`Backup saved: ${file}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
