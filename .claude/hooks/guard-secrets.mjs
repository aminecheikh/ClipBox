import { existsSync, readlinkSync, realpathSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { isEntryPoint, runHook } from './lib/hook-io.mjs';

const MAX_LINKS = 40;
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

function linkTarget(path) {
  try {
    return resolve(dirname(path), readlinkSync(path));
  } catch {
    return null;
  }
}

/** The path plus everything its symlinks lead to, including targets that do not exist yet. */
function withLinkTargets(path, linksLeft = MAX_LINKS) {
  const target = linksLeft > 0 ? linkTarget(path) : null;
  return target ? [path, ...withLinkTargets(target, linksLeft - 1)] : [path];
}

/** @returns {import('./lib/hook-io.mjs').HookResult} */
export function run(input, root) {
  const requested = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  if (!requested) return { exitCode: 0 };

  const absolute = resolve(root, requested);
  const real = existsSync(absolute) ? realpathSync(absolute) : absolute;
  if (![real, ...withLinkTargets(absolute)].some(isSecretPath)) return { exitCode: 0 };

  return {
    exitCode: 2,
    stderr: `Blocked: ${requested} looks like a secret file. Ask the developer to edit it, or put a placeholder in .env.example.\n`,
  };
}

if (isEntryPoint(import.meta.url)) await runHook(run);
