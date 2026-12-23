import { spawnSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { isEntryPoint, runHook } from './lib/hook-io.mjs';

const TIME_LIMIT_MS = 20_000;

/** @returns {import('./lib/hook-io.mjs').HookResult} */
export function run(input, root) {
  const requested = input.tool_input?.file_path;
  const prettier = join(root, 'node_modules/.bin/prettier');
  if (!requested || !existsSync(prettier)) return { exitCode: 0 };

  const absolute = resolve(root, requested);
  if (!existsSync(absolute)) return { exitCode: 0 };

  const file = realpathSync(absolute);
  if (!file.startsWith(realpathSync(root) + sep)) return { exitCode: 0 };

  const result = spawnSync(prettier, ['--write', '--ignore-unknown', '--', file], {
    cwd: root,
    encoding: 'utf8',
    timeout: TIME_LIMIT_MS,
  });
  if (result.status === 0) return { exitCode: 0 };

  const details = result.error?.message || result.stderr || result.stdout;
  return { exitCode: 2, stderr: `Prettier could not format ${requested}:\n${details}\n` };
}

if (isEntryPoint(import.meta.url)) await runHook(run);
