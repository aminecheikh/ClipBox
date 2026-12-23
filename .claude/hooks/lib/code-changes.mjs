import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join } from 'node:path';

const CODE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css', '.html', '.sql', '.json', '.svelte', '.vue'];
const STATUS_PREFIX_LENGTH = 3;

const sha256 = (content) => createHash('sha256').update(content).digest('hex');

function readOr(fallback, path) {
  try {
    return readFileSync(path);
  } catch {
    return fallback;
  }
}

/** @returns {string[]} uncommitted code files, deleted ones included */
export function changedCodeFiles(root) {
  const args = ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all'];
  const { status, stdout } = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (status !== 0) return [];
  return stdout
    .split('\0')
    .map((entry) => entry.slice(STATUS_PREFIX_LENGTH))
    .filter((file) => CODE_EXTENSIONS.includes(extname(file).toLowerCase()));
}

function fingerprint(root) {
  const files = changedCodeFiles(root).map((file) => [file, sha256(readOr('deleted', join(root, file)))]);
  return sha256(JSON.stringify([root, files]));
}

const recordPath = (sessionId) => join(tmpdir(), 'clipbox-turns', sha256(String(sessionId)));

/** Remembers the uncommitted code as it is when the developer sends a message. */
export function recordTurnStart(sessionId, root) {
  const path = recordPath(sessionId);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, fingerprint(root));
}

/** True when there is uncommitted code that differs from the start of the turn, or no record of it. */
export function codeChangedThisTurn(sessionId, root) {
  if (changedCodeFiles(root).length === 0) return false;
  return String(readOr('', recordPath(sessionId))) !== fingerprint(root);
}
