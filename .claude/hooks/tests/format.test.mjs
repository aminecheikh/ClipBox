import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { run } from '../format.mjs';

const RECORDS_ARGUMENTS = `require('node:fs').writeFileSync('prettier-call.json', JSON.stringify(process.argv.slice(2)));`;
const FAILS = `console.error('SyntaxError: Unexpected token (3:7)'); process.exit(2);`;

function writeFile(path, content = '') {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  return path;
}

function tempProject(t, prettierBody) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'clipbox-format-')));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'project');
  mkdirSync(root);
  if (prettierBody) {
    const bin = join(root, 'node_modules/.bin/prettier');
    mkdirSync(dirname(bin), { recursive: true });
    writeFileSync(bin, `#!/usr/bin/env node\n${prettierBody}\n`, { mode: 0o755 });
  }
  return { base, root };
}

function prettierArguments(root) {
  const record = join(root, 'prettier-call.json');
  return existsSync(record) ? JSON.parse(readFileSync(record, 'utf8')) : null;
}

const edit = (filePath) => ({ tool_input: { file_path: filePath } });

test('test_run_when_prettier_missing_returns_exit_0', (t) => {
  const { root } = tempProject(t);
  const file = writeFile(join(root, 'src/app.ts'));
  assert.equal(run(edit(file), root).exitCode, 0);
});

test('test_run_when_file_in_project_calls_prettier', (t) => {
  const { root } = tempProject(t, RECORDS_ARGUMENTS);
  const file = writeFile(join(root, 'src/app.ts'));
  assert.equal(run(edit(file), root).exitCode, 0);
  assert.deepEqual(prettierArguments(root), ['--write', '--ignore-unknown', '--', file]);
});

test('test_run_when_name_has_spaces_and_non_latin_letters_passes_it_unchanged', (t) => {
  const { root } = tempProject(t, RECORDS_ARGUMENTS);
  const file = writeFile(join(root, "src/l'été à 東京.ts"));
  run(edit(file), root);
  assert.equal(prettierArguments(root)?.at(-1), file);
});

test('test_run_when_file_outside_project_does_not_call_prettier', (t) => {
  const { base, root } = tempProject(t, RECORDS_ARGUMENTS);
  const outside = [writeFile(join(base, 'notes.md')), writeFile(join(base, 'project-old/app.ts'))];
  for (const file of outside) assert.equal(run(edit(file), root).exitCode, 0);
  assert.equal(prettierArguments(root), null);
});

test('test_run_when_symlink_leads_outside_project_does_not_call_prettier', (t) => {
  const { base, root } = tempProject(t, RECORDS_ARGUMENTS);
  symlinkSync(writeFile(join(base, 'notes.md')), join(root, 'notes.md'));
  run(edit(join(root, 'notes.md')), root);
  assert.equal(prettierArguments(root), null);
});

test('test_run_when_file_no_longer_exists_does_not_call_prettier', (t) => {
  const { root } = tempProject(t, RECORDS_ARGUMENTS);
  assert.equal(run(edit(join(root, 'gone.ts')), root).exitCode, 0);
  assert.equal(prettierArguments(root), null);
});

test('test_run_when_no_file_path_returns_exit_0', (t) => {
  const { root } = tempProject(t, RECORDS_ARGUMENTS);
  assert.equal(run({}, root).exitCode, 0);
});

test('test_run_when_prettier_fails_returns_exit_2_with_its_output', (t) => {
  const { root } = tempProject(t, FAILS);
  const file = writeFile(join(root, 'src/app.ts'));
  const result = run(edit(file), root);
  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /Unexpected token \(3:7\)/);
});
