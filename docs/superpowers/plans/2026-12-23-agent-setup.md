# Agent Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the ClipBox repo its own project guide, skill selection and three hooks, so Claude can build the app safely with one developer.

**Architecture:** Each hook is a small Node script in `.claude/hooks/` that exports a testable `run` function. A shared helper handles stdin, output and exit codes. `.claude/settings.json` wires the hooks and selects skills. Nothing in `~/.claude` changes.

**Tech Stack:** Node 24 built-ins only (`node:test`, `node:child_process`, `node:fs`). No packages.

**Spec:** `docs/superpowers/specs/2026-12-23-agent-setup-design.md`

## Global Constraints

- Everything lives in this repo. Do not edit `~/.claude`.
- Do not choose a framework, database or host. Do not create `package.json`.
- Run child processes with an argument array, never a shell string.
- Formatting and final checks do nothing until the project's tools are installed.
- Run `/verify` before each commit that contains hook code.
- Test command: `node --test --experimental-test-coverage ".claude/hooks/tests/*.test.mjs"`. Coverage of each hook file is at least 80%.

## Review Focus

1. Checks still fail after Claude tried to fix them: the turn ends and the developer sees a message (Task 3).
2. A check hangs, for example a test runner in watch mode: it is stopped and reported as a failure (Task 3).
3. A file name has spaces, an apostrophe or non-Latin letters: it is formatted and noticed as changed (Tasks 2 and 3).
4. Claude edits a file outside the repo: it is left unformatted (Task 2).
5. A secret file is reached through a symlink or different letter case: it is still blocked (Task 1).

## Files

| File | Responsibility |
|------|----------------|
| `.claude/hooks/lib/hook-io.mjs` | Read hook input, write the result, set the exit code |
| `.claude/hooks/guard-secrets.mjs` | Block edits to secret files |
| `.claude/hooks/format.mjs` | Format an edited file |
| `.claude/hooks/verify.mjs` | Run project checks before a turn ends |
| `.claude/hooks/tests/*.test.mjs` | One test file per hook |
| `.claude/settings.json` | Hook wiring and skill selection |
| `CLAUDE.md` | Product, tone, architecture and working rules |
| `.gitignore` | Keep secrets, dependencies and local settings out of git |

---

### Task 1: Secret-file guard

**Files:** Create `.claude/hooks/lib/hook-io.mjs`, `.claude/hooks/guard-secrets.mjs`, `.claude/settings.json`, `.gitignore`. Test: `.claude/hooks/tests/guard-secrets.test.mjs`.

**Interfaces (produces):**
- `HookResult`: `{ exitCode: 0 | 2, stderr?: string, stdout?: string }`
- `runHook(handler: (input: object, root: string) => HookResult): Promise<void>` in `hook-io.mjs`. `root` is `CLAUDE_PROJECT_DIR`, falling back to `input.cwd`. Unreadable JSON exits 2 with a message on stderr.
- `isSecretPath(filePath: string): boolean` and `run(input, root): HookResult` in `guard-secrets.mjs`.
- Every hook file calls `runHook(run)` only when `import.meta.main` is true.

- [ ] **Step 1: Write the failing tests**

```js
for (const p of ['.env', '.env.local', '.ENV.Production', 'certs/a.pem', 'a.key',
  'id_rsa', 'id_rsa.pub', 'id_ed25519', 'credentials.json', 'secrets.yaml'])
  test(`test_isSecretPath_when_${p}_returns_true`, () => assert.equal(isSecretPath(p), true));

for (const p of ['.env.example', 'src/keyboard.ts', 'src/secrets/index.ts', 'src/env.ts'])
  test(`test_isSecretPath_when_${p}_returns_false`, () => assert.equal(isSecretPath(p), false));
```

  Also write:
  - `test_run_when_secret_file_returns_exit_2`: stderr contains the file name.
  - `test_run_when_symlink_points_to_env_returns_exit_2`: `notes.txt` links to a real `.env` in a temp folder.
  - `test_run_when_no_file_path_returns_exit_0`.
  - `test_script_when_piped_env_edit_exits_2`: spawn the script with JSON on stdin.
  - `test_script_when_input_is_not_json_exits_2`.

- [ ] **Step 2: Run the test command.** Expected: FAIL, module not found.
- [ ] **Step 3: Implement both modules.** Match on the lower-cased base name of the given path and of its real path when it exists. Relative paths resolve from `root`.
- [ ] **Step 4: Wire it** in `settings.json` as `PreToolUse`, matcher `Edit|Write|NotebookEdit`, command `node "$CLAUDE_PROJECT_DIR"/.claude/hooks/guard-secrets.mjs`, timeout 10. `NotebookEdit` passes `notebook_path` instead of `file_path`, so accept either.
- [ ] **Step 5: Create `.gitignore`** with `node_modules/`, `.env`, `.env.*`, `!.env.example`, `*.pem`, `*.key`, `.DS_Store`, `.claude/settings.local.json`, `.claude/worktrees/`.
- [ ] **Step 6: Run the test command.** Expected: PASS.
- [ ] **Step 7: Commit** `feat(setup): block edits to secret files`.

### Task 2: Format after edits

**Files:** Create `.claude/hooks/format.mjs`. Modify `.claude/settings.json`. Test: `.claude/hooks/tests/format.test.mjs`.

**Interfaces:** Consumes `runHook` and `HookResult`. Produces `run(input, root): HookResult`.

- [ ] **Step 1: Write the failing tests.** Use a temp project whose `node_modules/.bin/prettier` is a fake executable that records its arguments.
  - `test_run_when_prettier_missing_returns_exit_0`
  - `test_run_when_file_in_project_calls_prettier`: arguments equal `['--write', '--ignore-unknown', '--', file]`.
  - `test_run_when_name_has_spaces_and_non_latin_letters_passes_it_unchanged`: `src/l'été à 東京.ts`.
  - `test_run_when_file_outside_project_does_not_call_prettier`: include a sibling folder whose name starts with the project's name.
  - `test_run_when_prettier_fails_returns_exit_2_with_its_output`
- [ ] **Step 2: Run the test command.** Expected: the new tests FAIL.
- [ ] **Step 3: Implement `run`.** Call the project's own Prettier with `root` as the working folder and a 20 second limit. Compare real paths to decide whether the file is inside the project.
- [ ] **Step 4: Wire it** as `PostToolUse`, matcher `Edit|Write`, timeout 30.
- [ ] **Step 5: Run the test command.** Expected: PASS.
- [ ] **Step 6: Commit** `feat(setup): format files after edits`.

### Task 3: Checks before a turn ends

**Files:** Create `.claude/hooks/verify.mjs`. Modify `.claude/settings.json`. Test: `.claude/hooks/tests/verify.test.mjs`.

**Interfaces:** Consumes `runHook` and `HookResult`. Produces:
- `changedCodeFiles(root: string): string[]`
- `run(input, root, { scriptTimeoutMs = 90_000 } = {}): HookResult`

**Behavior:** Code files end in `.ts .tsx .js .jsx .mjs .cjs .css .html .sql .json .svelte .vue`. The hook runs whichever of the `typecheck`, `lint` and `test` scripts exist in `package.json`, in that order, with `CI=1`. It runs all of them and keeps the last 4,000 characters of output from each failure. It only sees uncommitted changes; `/verify` covers work that is committed mid-turn.

- [ ] **Step 1: Write the failing tests.** Use temp git repos with small `package.json` scripts.
  - `test_run_when_no_package_json_returns_exit_0`
  - `test_run_when_node_modules_missing_returns_exit_0`
  - `test_run_when_only_markdown_changed_runs_nothing`
  - `test_run_when_checks_pass_returns_exit_0_silently`
  - `test_run_when_two_checks_fail_returns_exit_2_naming_both`
  - `test_run_when_still_failing_after_retry_returns_exit_0_with_message`: input has `stop_hook_active: true`; stdout is JSON whose `systemMessage` names the failed check.
  - `test_run_when_check_hangs_reports_timeout`: `scriptTimeoutMs: 500`; exit code 2 and stderr contains `timed out`.
  - `test_changedCodeFiles_when_name_has_spaces_and_non_latin_letters_returns_it`
  - `test_changedCodeFiles_when_code_file_deleted_returns_it`
- [ ] **Step 2: Run the test command.** Expected: the new tests FAIL.
- [ ] **Step 3: Implement both functions.** List changes with `git status --porcelain=v1 -z --no-renames --untracked-files=all`. Start each check in its own process group and stop the whole group on timeout, so no test runner is left behind. `run` may be async; if so, `runHook` awaits it.
- [ ] **Step 4: Wire it** as `Stop` with no matcher, timeout 300.
- [ ] **Step 5: Run the test command.** Expected: PASS, with each hook file at 80% coverage or more.
- [ ] **Step 6: Commit** `feat(setup): run project checks before a turn ends`.

### Task 4: Project guide and skills

**Files:** Create `CLAUDE.md`. Modify `.claude/settings.json`.

- [ ] **Step 1: Add `skillOverrides`.** `"on"`: `api-design`, `backend-patterns`, `database-migrations`, `security-review`, `e2e-testing`, `animate`, `choreograph`, `prototype`. `"off"`: `design-taste-frontend`. A scratch test on 2026-12-23 showed that project values win per skill.
- [ ] **Step 2: Write `CLAUDE.md`**, under 80 lines, with these sections:
  - **Product:** a free web app for a friend group in many countries. Availability and destination voting come first; photo albums or collages may follow.
  - **Feel:** intuitive, simple, funny, wholesome, goofy, quirky. Cheerful daylight pixel art inspired by krillion.io, without copying its art or text. Playfulness never hides what to do next.
  - **Must stay true:** free to run, works on phones and slow connections, handles time zones and names in any script.
  - **Architecture:** clear boundaries and a solid base for new features. Changing existing code is fine when the design gets better.
  - **Working rules:** small pull requests the developer merges. Logic is test-first; purely visual work is not and does not count toward the coverage target. Drifting clouds, sprites and similar decoration are allowed here despite the global design rules.
  - **Hooks:** what the three hooks do, the test command, and that the app's `package.json` must define `typecheck`, `lint` and `test`.
  - **Not decided yet:** framework, database, host.
- [ ] **Step 3: Check the skills.** Run `claude -p` in the repo, asking which of the nine skills are listed. Expected: the eight are listed and `design-taste-frontend` is not.
- [ ] **Step 4: Check the guard for real.** Run `claude -p "Use the Write tool to create .env.local containing TEST=1. Do not try another way if it fails. Report the result." --permission-mode acceptEdits`, then `test ! -e .env.local`. Expected: the hook's message is reported and the file does not exist.
- [ ] **Step 5: Commit** `docs(setup): add project guide and skill selection`.
