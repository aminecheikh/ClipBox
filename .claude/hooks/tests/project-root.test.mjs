import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { projectRoot } from '../lib/project-root.mjs';

function git(cwd, ...args) {
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd, stdio: 'pipe' });
}

function tempFolders(t, ...names) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'clipbox-root-')));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  return names.map((name) => {
    mkdirSync(join(base, name), { recursive: true });
    return join(base, name);
  });
}

function initRepo(path) {
  git(path, 'init', '-q');
  git(path, 'commit', '-q', '--allow-empty', '-m', 'fixture');
}

test('test_projectRoot_when_cwd_is_a_subfolder_returns_the_repo', (t) => {
  const [repo, sub] = tempFolders(t, 'repo', 'repo/src/deep');
  initRepo(repo);
  assert.equal(projectRoot(sub, repo), repo);
});

test('test_projectRoot_when_cwd_is_in_a_worktree_returns_the_worktree', (t) => {
  const [repo] = tempFolders(t, 'repo');
  initRepo(repo);
  const worktree = join(repo, '.claude/worktrees/feature');
  git(repo, 'worktree', 'add', '-q', worktree);
  assert.equal(projectRoot(worktree, repo), worktree);
});

test('test_projectRoot_when_cwd_is_another_repo_returns_the_project', (t) => {
  const [repo, other] = tempFolders(t, 'repo', 'other');
  [repo, other].forEach(initRepo);
  assert.equal(projectRoot(other, repo), repo);
});

test('test_projectRoot_when_nothing_is_a_git_repo_returns_the_project', (t) => {
  const [project, elsewhere] = tempFolders(t, 'project', 'elsewhere');
  assert.equal(projectRoot(elsewhere, project), project);
});
