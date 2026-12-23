import { spawnSync } from 'node:child_process';

function revParse(folder, flag) {
  const args = ['-C', folder, 'rev-parse', '--path-format=absolute', flag];
  const { status, stdout } = spawnSync('git', args, { encoding: 'utf8' });
  return status === 0 ? stdout.trimEnd() : null;
}

/**
 * The checkout being worked in: the project itself or one of its worktrees.
 * CLAUDE_PROJECT_DIR stays at the folder the session started in, while cwd
 * follows Claude into a worktree and also into subfolders and other repos.
 */
export function projectRoot(cwd, projectDir) {
  const repository = revParse(cwd, '--git-common-dir');
  if (!repository || repository !== revParse(projectDir, '--git-common-dir')) return projectDir;
  return revParse(cwd, '--show-toplevel') ?? projectDir;
}
