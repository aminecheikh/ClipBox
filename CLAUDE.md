# ClipBox

A free web app for a friend group spread across many countries. It first
answers two questions about a summer trip: when is everyone free, and where do
we go? Photo albums, collages and other shared things may follow.

## Feel

- Intuitive and simple first. A friend who opens the link on a phone should
  know what to do without instructions.
- Funny, wholesome, goofy and quirky, in the words as well as the pictures.
- Cheerful daylight pixel art: chunky clouds, a big sun, bobbing creatures. The
  inspiration is krillion.io. Do not copy its art or text.
- A joke never hides a button, a date or an error message.

## Must stay true

- Free to run. Check a service's current free limits before relying on it.
- Usable from anywhere: phones, slow connections, different time zones.
- Names can be in any script. Check that the pixel font shows them, and give it
  a readable fallback.
- Respect reduced-motion settings. Text stays readable over moving scenery.

## Architecture

- Build a solid base that can take new features. Keep boundaries clear, so each
  feature can be understood and tested without the others.
- Changing existing code is fine when it gives a better design.
- Write everything in TypeScript. The hooks in `.claude/hooks` are the
  exception: plain Node scripts, so they work before anything is installed.

Not decided yet: framework, database and host. Agree on them in the app's
design before adding them.

## Working rules

- One developer. Use small pull requests, which the developer merges.
- Write logic test-first: dates, votes, permissions, anything that saves data.
- Purely visual work needs no test-first step and does not count toward the
  coverage target. Look at it in a browser instead.
- Drifting clouds, sprites and similar decoration are allowed here, even though
  the global design rules discourage them.

## Hooks

`.claude/settings.json` runs these hooks:

- `guard-secrets.mjs` blocks edits to `.env`, key and credential files. It covers
  the edit tools, not shell commands, so do not write secrets from the shell.
  Put placeholders in `.env.example`.
- `format.mjs` runs the project's Prettier on each edited file.
- `verify.mjs` runs the `typecheck`, `lint` and `test` scripts before a turn
  ends, if uncommitted code changed during the turn. `turn-start.mjs` records
  the starting point. Failures get one repair attempt, then the developer sees a
  message. Fix what this turn broke, not the developer's unfinished work.

Formatting and checks wait until `package.json` and `node_modules` exist. A new
worktree needs its own install before they run there. When creating
`package.json`, define all three scripts, include the hook tests in `test`, and
make sure `test` exits instead of watching.

Hook tests: `node --test ".claude/hooks/tests/*.test.mjs"`

The repo switches on extra backend and animation skills. `/prototype`, which
builds several versions of a screen to compare, starts only when the developer
types it. Suggest it when the look is undecided.

Design docs and plans are in `docs/superpowers/`.
