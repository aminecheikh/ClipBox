import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { buildCharacters } from './characters-sql.ts';

const ONLY_ME = 0o600;

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { remote: { type: 'boolean', default: false } },
});

/** The usual error would quote the file, and the real file is private. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Nothing was loaded. The file is not valid JSON.');
  }
}

/** Runs from a file, so no name shows up in the list of running programs. */
async function run(statements: string[]) {
  const folder = await mkdtemp(join(tmpdir(), 'clipbox-characters-'));
  try {
    const file = join(folder, 'characters.sql');
    await writeFile(file, `${statements.join(';\n')};\n`, { mode: ONLY_ME });
    const where = options.remote ? '--remote' : '--local';
    await promisify(execFile)('npx', [
      ...['wrangler', 'd1', 'execute', 'clipbox', where, '--yes', '--file', file],
    ]);
  } finally {
    await rm(folder, { recursive: true });
  }
}

async function main() {
  const [path] = positionals;
  if (!path) throw new Error('Say which file: npm run characters -- <file>');
  const statements = buildCharacters(parseJson(await readFile(path, 'utf8')), Date.now());
  await run(statements);
  const where = options.remote ? 'online' : 'on this computer';
  console.log(`Loaded ${statements.length - 1} characters and the sign ${where}.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
