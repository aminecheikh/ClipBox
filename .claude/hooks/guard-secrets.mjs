import { existsSync, realpathSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { runHook } from './lib/hook-io.mjs';

const ALLOWED_NAMES = ['.env.example'];
const SECRET_NAMES = [
  /^\.env(\..+)?$/,
  /\.(pem|key)$/,
  /^id_(rsa|ed25519)/,
  /^(credentials|secrets)\../,
];

/** @param {string} filePath */
export function isSecretPath(filePath) {
  const name = basename(filePath).toLowerCase();
  return !ALLOWED_NAMES.includes(name) && SECRET_NAMES.some((pattern) => pattern.test(name));
}

/** @returns {import('./lib/hook-io.mjs').HookResult} */
export function run(input, root) {
  const requested = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  if (!requested) return { exitCode: 0 };

  const absolute = resolve(root, requested);
  const target = existsSync(absolute) ? realpathSync(absolute) : absolute;
  if (!isSecretPath(absolute) && !isSecretPath(target)) return { exitCode: 0 };

  return {
    exitCode: 2,
    stderr: `Blocked: ${requested} looks like a secret file. Ask the developer to edit it, or put a placeholder in .env.example.\n`,
  };
}

if (import.meta.main) await runHook(run);
