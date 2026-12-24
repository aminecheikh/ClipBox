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

## Private material

The developer keeps photos, videos and other private references in
`../private pictures for clipbox`, next to this repo. This repo is public.

- Look at those files only as reference for drawing. Leave them where they are.
- Nothing from that folder goes to GitHub, the live app or any other online
  service. That covers originals, copies, crops, traced or converted versions,
  embedded image data, and screenshots that show them, including in commits,
  issues and pull requests.
- Do not write down private details seen in them, such as faces, full names,
  addresses or photo locations.
- Pixel art drawn from scratch may ship. Ask the developer before publishing a
  character based on a real friend.
- Friends' names, emails, answers and uploads live in the database, never in the
  repo. Use made-up people in tests and examples.

## Architecture

- Build a solid base that can take new features. Keep boundaries clear, so each
  feature can be understood and tested without the others.
- Changing existing code is fine when it gives a better design.
- Write everything in TypeScript. The hooks in `.claude/hooks` are the
  exception: plain Node scripts, so they work before anything is installed.

Chosen on 2026-12-24, with the reasons in `docs/superpowers/specs/`:

- One Cloudflare Worker on the free plan serves the pages and the API, with a D1
  database. React and Vite for pages, Hono for the API, Zod to check input.
- `src/shared/` holds rules used everywhere, `src/server/` and `src/client/` have
  one folder per feature, and `src/scenes/` holds drawing code that knows nothing
  about React or the network.
- SQL lives only in `store` files, with prepared statements. The one exception is
  `scripts/invite-sql.ts`.
- A feature uses another feature's exported functions, never its tables or files.
- The free plan allows 10 ms of computing per request, so keep slow work in the
  browser.

Run `npm run dev` in tmux, `npm run types` after changing `wrangler.jsonc`, and
`npx vitest run --project shared` or `--project server` for one half of the tests.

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
