import { recordTurnStart } from './lib/code-changes.mjs';
import { WARN, isEntryPoint, runHook } from './lib/hook-io.mjs';

/** @returns {import('./lib/hook-io.mjs').HookResult} */
export function run(input, root) {
  recordTurnStart(input.session_id, root);
  return { exitCode: 0 };
}

// Blocking here would throw away the developer's message.
if (isEntryPoint(import.meta.url)) await runHook(run, { onCrash: WARN });
