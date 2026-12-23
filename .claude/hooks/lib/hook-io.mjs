import { realpathSync } from 'node:fs';
import { text } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';
import { projectRoot } from './project-root.mjs';

export const WARN = 1;
export const BLOCK = 2;

/** @typedef {{ exitCode: 0 | 2, stderr?: string, stdout?: string }} HookResult */

/** Works on Node versions without import.meta.main, where a hook would silently do nothing. */
export function isEntryPoint(moduleUrl) {
  const script = process.argv[1];
  return Boolean(script) && realpathSync(script) === realpathSync(fileURLToPath(moduleUrl));
}

/**
 * Reads the hook input from stdin, runs the handler and reports its result.
 * Unreadable input or a crash blocks by default, so a guard is not skipped by accident.
 *
 * @param {(input: object, root: string) => HookResult | Promise<HookResult>} handler
 * @param {{ onCrash?: number }} options exit code for a crash: BLOCK or WARN
 */
export async function runHook(handler, { onCrash = BLOCK } = {}) {
  try {
    const input = JSON.parse(await text(process.stdin));
    const cwd = input.cwd || process.cwd();
    const root = projectRoot(cwd, process.env.CLAUDE_PROJECT_DIR || cwd);
    const { exitCode, stderr = '', stdout = '' } = await handler(input, root);
    process.stderr.write(stderr);
    process.stdout.write(stdout);
    process.exitCode = exitCode;
  } catch (error) {
    process.stderr.write(`The hook could not run, or its hook input was unreadable: ${error.message}\n`);
    process.exitCode = onCrash;
  }
}
