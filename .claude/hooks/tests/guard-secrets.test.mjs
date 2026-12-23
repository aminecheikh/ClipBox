import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { isSecretPath, run } from '../guard-secrets.mjs';

const SCRIPT = fileURLToPath(new URL('../guard-secrets.mjs', import.meta.url));

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'clipbox-guard-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function runScript(stdin, root) {
  return spawnSync(process.execPath, [SCRIPT], {
    input: stdin,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  });
}

for (const p of ['.env', '.env.local', '.ENV.Production', 'certs/a.pem', 'a.key',
  'id_rsa', 'id_rsa.pub', 'id_ed25519', 'credentials.json', 'secrets.yaml']) {
  test(`test_isSecretPath_when_${p}_returns_true`, () => assert.equal(isSecretPath(p), true));
}

for (const p of ['.env.example', 'src/keyboard.ts', 'src/secrets/index.ts', 'src/env.ts']) {
  test(`test_isSecretPath_when_${p}_returns_false`, () => assert.equal(isSecretPath(p), false));
}

test('test_run_when_secret_file_returns_exit_2', (t) => {
  const result = run({ tool_input: { file_path: 'config/.env.local' } }, tempDir(t));
  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /\.env\.local/);
});

test('test_run_when_notebook_path_is_secret_returns_exit_2', (t) => {
  const result = run({ tool_input: { notebook_path: 'secrets.ipynb' } }, tempDir(t));
  assert.equal(result.exitCode, 2);
});

test('test_run_when_symlink_points_to_env_returns_exit_2', (t) => {
  const root = tempDir(t);
  writeFileSync(join(root, '.env'), '');
  symlinkSync(join(root, '.env'), join(root, 'notes.txt'));
  assert.equal(run({ tool_input: { file_path: 'notes.txt' } }, root).exitCode, 2);
});

test('test_run_when_ordinary_file_returns_exit_0', (t) => {
  assert.equal(run({ tool_input: { file_path: 'src/app.ts' } }, tempDir(t)).exitCode, 0);
});

test('test_run_when_no_file_path_returns_exit_0', (t) => {
  assert.equal(run({ tool_input: {} }, tempDir(t)).exitCode, 0);
});

test('test_script_when_piped_env_edit_exits_2', (t) => {
  const root = tempDir(t);
  const result = runScript(JSON.stringify({ cwd: root, tool_input: { file_path: join(root, '.env') } }), root);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /\.env/);
});

test('test_script_when_ordinary_edit_exits_0_silently', (t) => {
  const root = tempDir(t);
  const result = runScript(JSON.stringify({ cwd: root, tool_input: { file_path: join(root, 'app.ts') } }), root);
  assert.equal(result.status, 0);
  assert.equal(result.stdout + result.stderr, '');
});

test('test_script_when_input_is_not_json_exits_2', (t) => {
  const result = runScript('not json', tempDir(t));
  assert.equal(result.status, 2);
  assert.match(result.stderr, /hook input/i);
});

test('test_run_when_symlinks_lead_to_a_missing_env_returns_exit_2', (t) => {
  const root = tempDir(t);
  symlinkSync('.env', join(root, 'middle.txt'));
  symlinkSync('middle.txt', join(root, 'notes.txt'));
  assert.equal(run({ tool_input: { file_path: 'notes.txt' } }, root).exitCode, 2);
});

test('test_run_when_symlinks_form_a_loop_returns_exit_0', (t) => {
  const root = tempDir(t);
  symlinkSync('b.txt', join(root, 'a.txt'));
  symlinkSync('a.txt', join(root, 'b.txt'));
  assert.equal(run({ tool_input: { file_path: 'a.txt' } }, root).exitCode, 0);
});

for (const p of ['.env', 'a.pem', 'id_rsa', 'id_ed25519.pub', 'credentials.json', 'secrets.yaml', 'config/secrets.json']) {
  test(`test_gitignore_when_${p}_ignores_it`, () => {
    const repo = fileURLToPath(new URL('../../../', import.meta.url));
    assert.equal(spawnSync('git', ['check-ignore', '-q', '--no-index', p], { cwd: repo }).status, 0);
  });
}
