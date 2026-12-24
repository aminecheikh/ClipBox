import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { changedCodeFiles } from '../lib/code-changes.mjs';
import { run } from '../verify.mjs';

// Turn records go to the temp folder, so give this file its own.
process.env.TMPDIR = mkdtempSync(join(tmpdir(), 'clipbox-turns-'));
after(() => rmSync(process.env.TMPDIR, { recursive: true, force: true }));

const CHECKS = {
  'pass.cjs': `require('node:fs').appendFileSync('ran.log', 'x'); process.exit(process.env.CI === '1' ? 0 : 1);`,
  'fail.cjs': `console.error('expected 2, got 3'); process.exit(1);`,
  'noisy.cjs': `console.log('FIRST LINE' + '.'.repeat(20000)); console.log('LAST LINE'); process.exitCode = 1;`,
  'hang.cjs': `require('node:fs').writeFileSync('hang.pid', String(process.pid)); setInterval(() => {}, 1000);`,
};

function git(root, ...args) {
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd: root });
}

function tempRepo(t, { scripts, installed = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'clipbox-verify-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, body] of Object.entries(CHECKS)) writeFileSync(join(root, name), body);
  writeFileSync(join(root, '.gitignore'), 'node_modules/\n');
  writeFileSync(join(root, 'old.ts'), '');
  if (scripts) writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'fixture', scripts }));
  if (installed) mkdirSync(join(root, 'node_modules'));
  git(root, 'init', '-q');
  git(root, 'add', '.');
  git(root, 'commit', '-q', '-m', 'fixture');
  return root;
}

function changeCode(root) {
  writeFileSync(join(root, 'app.ts'), 'export {};');
  return root;
}

test('test_run_when_no_package_json_returns_exit_0', async (t) => {
  assert.equal((await run({}, changeCode(tempRepo(t)))).exitCode, 0);
});

test('test_run_when_node_modules_missing_returns_exit_0', async (t) => {
  const root = changeCode(tempRepo(t, { scripts: { test: 'node fail.cjs' }, installed: false }));
  assert.equal((await run({}, root)).exitCode, 0);
});

test('test_run_when_only_markdown_changed_runs_nothing', async (t) => {
  const root = tempRepo(t, { scripts: { test: 'node pass.cjs' } });
  writeFileSync(join(root, 'README.md'), 'hello');
  assert.deepEqual(await run({}, root), { exitCode: 0 });
  assert.equal(existsSync(join(root, 'ran.log')), false);
});

test('test_run_when_checks_pass_returns_exit_0_silently', async (t) => {
  const pass = 'node pass.cjs';
  const root = changeCode(tempRepo(t, { scripts: { typecheck: pass, lint: pass, test: pass, deploy: pass } }));
  assert.deepEqual(await run({}, root), { exitCode: 0 });
  assert.equal(readFileSync(join(root, 'ran.log'), 'utf8'), 'xxx');
});

test('test_run_when_two_checks_fail_returns_exit_2_naming_both', async (t) => {
  const root = changeCode(tempRepo(t, { scripts: { typecheck: 'node fail.cjs', lint: 'node pass.cjs', test: 'node fail.cjs' } }));
  const result = await run({}, root);
  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /typecheck[\s\S]*expected 2, got 3[\s\S]*test[\s\S]*expected 2, got 3/);
  assert.doesNotMatch(result.stderr, /lint/);
});

test('test_run_when_output_is_long_keeps_the_end', async (t) => {
  const root = changeCode(tempRepo(t, { scripts: { test: 'node noisy.cjs' } }));
  const { stderr } = await run({}, root);
  assert.match(stderr, /LAST LINE/);
  assert.doesNotMatch(stderr, /FIRST LINE/);
  assert.ok(stderr.length < 4500, `stderr has ${stderr.length} characters`);
});

test('test_run_when_still_failing_after_retry_returns_exit_0_with_message', async (t) => {
  const root = changeCode(tempRepo(t, { scripts: { lint: 'node fail.cjs' } }));
  const result = await run({ stop_hook_active: true }, root);
  assert.equal(result.exitCode, 0);
  assert.match(JSON.parse(result.stdout).systemMessage, /lint/);
});

/** A busy computer needs a moment to clear away a program that was stopped. */
async function isGone(pid, triesLeft = 100) {
  try {
    process.kill(pid, 0);
  } catch (error) {
    return error.code === 'ESRCH';
  }
  if (triesLeft === 0) return false;
  await sleep(50);
  return isGone(pid, triesLeft - 1);
}

test('test_run_when_check_hangs_reports_timeout', async (t) => {
  const root = changeCode(tempRepo(t, { scripts: { test: 'node hang.cjs' } }));
  const result = await run({}, root, { scriptTimeoutMs: 1500 });
  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /timed out/);
  const pid = Number(readFileSync(join(root, 'hang.pid'), 'utf8'));
  assert.ok(await isGone(pid), 'the hung check is still running');
});

test('test_changedCodeFiles_when_name_has_spaces_and_non_latin_letters_returns_it', (t) => {
  const root = tempRepo(t);
  writeFileSync(join(root, "l'été à 東京.ts"), '');
  assert.deepEqual(changedCodeFiles(root), ["l'été à 東京.ts"]);
});

test('test_changedCodeFiles_when_code_file_deleted_returns_it', (t) => {
  const root = tempRepo(t);
  rmSync(join(root, 'old.ts'));
  assert.deepEqual(changedCodeFiles(root), ['old.ts']);
});

test('test_changedCodeFiles_when_not_a_git_repo_returns_nothing', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'clipbox-plain-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.deepEqual(changedCodeFiles(root), []);
});

test('test_run_when_package_json_is_broken_reports_it_once', async (t) => {
  const root = tempRepo(t, { scripts: {} });
  writeFileSync(join(root, 'package.json'), '{ "scripts": ');
  const first = await run({}, root);
  assert.equal(first.exitCode, 2);
  assert.match(first.stderr, /package\.json/);
  assert.equal((await run({ stop_hook_active: true }, root)).exitCode, 0);
});

function runScript(name, input, projectDir) {
  const script = fileURLToPath(new URL(`../${name}`, import.meta.url));
  const stdin = typeof input === 'string' ? input : JSON.stringify(input);
  return spawnSync(process.execPath, [script], { input: stdin, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir } });
}

test('test_turn_when_unfinished_code_was_not_touched_runs_no_checks', (t) => {
  const root = changeCode(tempRepo(t, { scripts: { test: 'node fail.cjs' } }));
  const input = { session_id: 'question', cwd: root };
  assert.equal(runScript('turn-start.mjs', input, root).status, 0);
  assert.equal(runScript('verify.mjs', input, root).status, 0);
});

test('test_turn_when_unfinished_code_was_edited_further_runs_checks', (t) => {
  const root = changeCode(tempRepo(t, { scripts: { test: 'node fail.cjs' } }));
  const input = { session_id: 'edit', cwd: root };
  runScript('turn-start.mjs', input, root);
  writeFileSync(join(root, 'app.ts'), 'export const a = 1;');
  assert.equal(runScript('verify.mjs', input, root).status, 2);
});

test('test_turn_when_only_another_session_was_recorded_runs_checks', (t) => {
  const root = changeCode(tempRepo(t, { scripts: { test: 'node fail.cjs' } }));
  runScript('turn-start.mjs', { session_id: 'first', cwd: root }, root);
  assert.equal(runScript('verify.mjs', { session_id: 'second', cwd: root }, root).status, 2);
});

test('test_turn_when_work_moves_to_a_worktree_checks_the_worktree', (t) => {
  const root = tempRepo(t, { scripts: { test: 'node fail.cjs' } });
  const worktree = join(root, 'node_modules/worktree');
  git(root, 'worktree', 'add', '-q', worktree);
  mkdirSync(join(worktree, 'node_modules'));
  runScript('turn-start.mjs', { session_id: 'move', cwd: root }, root);
  changeCode(worktree);
  assert.equal(runScript('verify.mjs', { session_id: 'move', cwd: worktree }, root).status, 2);
});

for (const name of ['turn-start.mjs', 'verify.mjs']) {
  test(`test_${name}_when_it_crashes_warns_without_blocking`, (t) => {
    const result = runScript(name, 'not json', tempRepo(t));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /hook input/);
  });
}
