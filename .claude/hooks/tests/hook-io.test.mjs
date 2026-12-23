import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const HOOK_IO = new URL('../lib/hook-io.mjs', import.meta.url).href;

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'clipbox-io-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function runNode(script, input = '{}') {
  return spawnSync(process.execPath, [script], { input, encoding: 'utf8' });
}

test('test_runHook_when_handler_throws_exits_2_with_the_reason', (t) => {
  const script = join(tempDir(t), 'hook.mjs');
  writeFileSync(script, `import { runHook } from '${HOOK_IO}'; await runHook(() => { throw new Error('boom'); });`);
  const result = runNode(script);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /boom/);
});

test('test_isEntryPoint_when_run_directly_or_by_symlink_is_true', (t) => {
  const dir = tempDir(t);
  const script = join(dir, 'hook.mjs');
  writeFileSync(script, `import { isEntryPoint } from '${HOOK_IO}'; process.stdout.write(String(isEntryPoint(import.meta.url)));`);
  symlinkSync(script, join(dir, 'link.mjs'));
  assert.equal(runNode(script).stdout, 'true');
  assert.equal(runNode(join(dir, 'link.mjs')).stdout, 'true');
});

test('test_isEntryPoint_when_imported_is_false', (t) => {
  const dir = tempDir(t);
  const hook = join(dir, 'hook.mjs');
  writeFileSync(hook, `import { isEntryPoint } from '${HOOK_IO}'; process.stdout.write(String(isEntryPoint(import.meta.url)));`);
  const importer = join(dir, 'importer.mjs');
  writeFileSync(importer, `import '${pathToFileURL(hook).href}';`);
  assert.equal(runNode(importer).stdout, 'false');
});
