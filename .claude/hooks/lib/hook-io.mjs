import { text } from 'node:stream/consumers';

const BLOCK = 2;

/** @typedef {{ exitCode: 0 | 2, stderr?: string, stdout?: string }} HookResult */

function parseInput(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Reads the hook input from stdin, runs the handler and reports its result.
 * Unreadable input blocks, so a guard can never be skipped by accident.
 *
 * @param {(input: object, root: string) => HookResult | Promise<HookResult>} handler
 */
export async function runHook(handler) {
  const input = parseInput(await text(process.stdin));
  if (input === null || typeof input !== 'object') {
    process.stderr.write('Could not read the hook input as JSON.\n');
    process.exitCode = BLOCK;
    return;
  }

  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const { exitCode, stderr = '', stdout = '' } = await handler(input, root);
  process.stderr.write(stderr);
  process.stdout.write(stdout);
  process.exitCode = exitCode;
}
