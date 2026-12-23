import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { codeChangedThisTurn } from './lib/code-changes.mjs';
import { WARN, isEntryPoint, runHook } from './lib/hook-io.mjs';

const CHECKS = ['typecheck', 'lint', 'test'];
const OUTPUT_LIMIT = 4000;
const SCRIPT_TIMEOUT_MS = 90_000;

function killGroup(child) {
  try {
    process.kill(-child.pid, 'SIGKILL');
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}

/** Runs one npm script in its own process group, so a timeout stops everything it started. */
function runCheck(name, root, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn('npm', ['run', '--silent', name], {
      cwd: root,
      detached: true,
      env: { ...process.env, CI: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    let timedOut = false;
    const collect = (chunk) => {
      output = (output + chunk).slice(-OUTPUT_LIMIT);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      killGroup(child);
    }, timeoutMs);
    const finish = (passed, note = '') => {
      clearTimeout(timer);
      resolve({ name, passed, output: note + output });
    };

    child.stdout.setEncoding('utf8').on('data', collect);
    child.stderr.setEncoding('utf8').on('data', collect);
    child.on('error', (error) => finish(false, `could not start: ${error.message}\n`));
    child.on('close', (code) => finish(code === 0 && !timedOut, timedOut ? `timed out after ${timeoutMs / 1000}s\n` : ''));
  });
}

function readScripts(root) {
  try {
    return { scripts: JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts ?? {} };
  } catch (error) {
    return { scripts: {}, problem: { name: 'package.json', output: error.message } };
  }
}

async function failedChecks(root, timeoutMs) {
  const { scripts, problem } = readScripts(root);
  const failures = problem ? [problem] : [];
  for (const name of CHECKS.filter((check) => scripts[check])) {
    const result = await runCheck(name, root, timeoutMs);
    if (!result.passed) failures.push(result);
  }
  return failures;
}

/** @returns {Promise<import('./lib/hook-io.mjs').HookResult>} */
export async function run(input, root, { scriptTimeoutMs = SCRIPT_TIMEOUT_MS } = {}) {
  const ready = ['package.json', 'node_modules'].every((name) => existsSync(join(root, name)));
  if (!ready || !codeChangedThisTurn(input.session_id, root)) return { exitCode: 0 };

  const failures = await failedChecks(root, scriptTimeoutMs);
  if (failures.length === 0) return { exitCode: 0 };

  if (input.stop_hook_active) {
    const names = failures.map(({ name }) => name).join(', ');
    return { exitCode: 0, stdout: JSON.stringify({ systemMessage: `ClipBox checks are still failing: ${names}` }) };
  }
  const report = failures.map(({ name, output }) => `${name} failed:\n${output}`).join('\n');
  return { exitCode: 2, stderr: `Fix these before finishing.\n${report}\n` };
}

// Blocking on a crash could keep the turn from ever ending.
if (isEntryPoint(import.meta.url)) await runHook(run, { onCrash: WARN });
