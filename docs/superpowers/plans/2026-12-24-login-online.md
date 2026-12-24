# Login Online Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A friend opens a personal link, picks a password, and is signed in on ClipBox running on Cloudflare's real free plan.

**Architecture:** One Worker serves the React pages as static files and a Hono API under `/api`, with a D1 database. The browser does the slow password step and the server does one quick hash. A local command creates people and links until the owner page exists.

**Tech Stack:** TypeScript 6, React 19, Vite 8, Hono 5, Zod 4, Cloudflare Workers and D1, Vitest 5, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-24-clipbox-app-design.md`. This plan covers step 1 of its "Order of work".

## Global Constraints

- No friend's name, email or likeness in the repo. Tests use made-up people at `example.test`.
- Password step: PBKDF2-SHA256, 600,000 rounds, salt `clipbox|v1|` plus the email in lower case.
- Links: random 256-bit token after the `#`, valid 24 hours, one use, only the hash is stored.
- Sessions: end after 90 days without a visit and after one year in any case.
- Wrong passwords: 5 in a row, then a wait of one minute, doubling up to one hour.
- Passwords: at least 12 characters. The key, the token and the password are never logged.
- SQL uses prepared statements and lives only in `store` files. Times are milliseconds since 1970.
- Functions stay under 50 lines. Functions that depend on time take `now: number`.
- Tap targets are at least 40 px, text fields use at least 16 px text, nothing scrolls sideways at 360 px.
- Exact package versions, no ranges. TypeScript stays on 6.0.3, because `typescript-eslint` 8.77.0 does not accept 7.
- `npm test` ends by itself in under 90 seconds, the limit of the `verify.mjs` hook.
- Test names follow `test_<what>_<when>_<expected>`. Run `/verify` before each commit with code.

## Review Focus

1. A chat app opens the link to make a preview: the link still works afterwards (Task 5).
2. "Come in" is tapped twice, or a link is used on two devices at once: exactly one use succeeds (Task 5).
3. A phone keyboard adds a capital letter or a space to the email: signing in works (Task 2).
4. A password with accents is typed on a different device: it gives the same key (Task 2).
5. The connection drops while signing in: a clear message appears and the typed text stays (Task 8).

## Files

| File | Responsibility |
|------|----------------|
| `package.json`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore` | Tools |
| `vite.config.ts`, `vitest.config.ts`, `wrangler.jsonc`, `public/_headers`, `index.html` | Build, tests, hosting, page headers |
| `migrations/0001_login.sql` | Tables for people, links, sessions, attempts |
| `src/shared/email.ts`, `key.ts`, `password.ts`, `schemas.ts` | Rules used by browser, server and scripts |
| `src/server/index.ts`, `request-guard.ts` | App, errors, checks on every request |
| `src/server/people/store.ts` | SQL for people |
| `src/server/auth/secrets.ts` | Tokens and hashes |
| `src/server/auth/attempts.store.ts`, `sessions.store.ts`, `links.store.ts` | SQL for each table |
| `src/server/auth/routes.ts` | Login addresses |
| `scripts/invite-sql.ts`, `scripts/invite.ts` | Create a person and a link from the terminal |
| `scripts/gate.ts` | 200 sign-ins against the real site |
| `src/client/` | `api.ts`, `App.tsx`, `styles.css`, `auth/` pages, messages and word list |
| `tests/server/`, `tests/e2e/` | API tests in Cloudflare's local runtime, browser tests |

---

### Task 1: Project that builds, checks and answers

**Files:** Create the tool, build and hosting files above, `src/server/index.ts`, `src/client/main.tsx`, `src/client/App.tsx`. Modify `.gitignore`, `CLAUDE.md`. Test: `tests/server/health.test.ts`, `tests/server/setup.ts`, `tests/server/env.d.ts`.

**Interfaces (produces):** `GET /api/health` returns `{ ok: true }`. Unknown `/api` addresses return 404 `{ error: 'not-found' }`. npm scripts `dev`, `build`, `types`, `typecheck`, `lint`, `test`.

- [ ] **Step 1: Add the tools.** This combination was tried on 2026-12-24 and works:

```json
"scripts": {
  "dev": "vite build && wrangler dev --local-protocol https",
  "build": "vite build",
  "types": "wrangler types src/server/worker-env.d.ts",
  "typecheck": "tsc -b",
  "lint": "eslint . && prettier --check .",
  "test": "vitest run --coverage && node --test \".claude/hooks/tests/*.test.mjs\""
}
```

Dependencies: `hono` 5.0.5, `react` and `react-dom` 19.3.1, `zod` 4.6.7. Development: `@cloudflare/vitest-plugin` 1.13.2, `@types/node` 24.19.5, `@types/react` 19.3.4, `@types/react-dom` 19.3.0, `@vitejs/plugin-react` 6.4.0, `@vitest/coverage-istanbul` 5.1.2, `eslint` 10.17.0, `prettier` 3.10.3, `typescript` 6.0.3, `typescript-eslint` 8.77.0, `vite` 8.4.6, `vitest` 5.1.2, `wrangler` 4.177.0. Do not add `@cloudflare/vite-plugin`: version 2 ignores `wrangler.jsonc`.

- [ ] **Step 2: Configure them.**
  - `wrangler.jsonc`: name `clipbox`, main `src/server/index.ts`, `compatibility_date` `2026-12-01`, `assets` with `directory: "./dist"`, `not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`, and D1 binding `DB` with `migrations_dir: "migrations"` and an all-zero `database_id` until Task 9. The id is not a secret.
  - Three TypeScript projects: client (DOM), server with its tests (Workers types only), and Node for configs, scripts and browser tests. All strict, with `noUncheckedIndexedAccess`, `allowImportingTsExtensions` and `emitDeclarationOnly`. Imports end in `.ts`, so Node can run scripts directly.
  - Vitest has two projects: `shared` (Node, `src/**/*.test.ts` and `scripts/**/*.test.ts`) and `server` (`cloudflareTest`, with `readD1Migrations('migrations')` passed as `TEST_MIGRATIONS`). Coverage uses Istanbul with 80% for lines, functions, branches and statements, over `src/**/*.ts` and `scripts/invite-sql.ts`. Pages (`.tsx`) are covered by the browser tests.
  - `public/_headers`, for all pages: `Content-Security-Policy: default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'`, `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security: max-age=31536000`.
  - Prettier: single quotes, width 100. Ignore `.claude`, `docs`, `*.md`, `dist`, `coverage`, `.wrangler`, `src/server/worker-env.d.ts`.
  - `.gitignore`: add `dist/`, `coverage/`, `.wrangler/`, `test-results/`, `playwright-report/`, `.dev.vars*`.

- [ ] **Step 3: Write the failing test.** The setup file must call `reset()` first. Without it, tests see each other's rows.

```ts
// tests/server/setup.ts
beforeEach(async () => {
  await reset();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
});
// tests/server/health.test.ts
test('test_health_when_asked_returns_ok', async () => {
  const res = await SELF.fetch('https://clipbox.test/api/health');
  expect([res.status, await res.json()]).toEqual([200, { ok: true }]);
});
test('test_api_when_address_is_unknown_returns_404', async () => {
  const res = await SELF.fetch('https://clipbox.test/api/nope');
  expect([res.status, await res.json()]).toEqual([404, { error: 'not-found' }]);
});
```

- [ ] **Step 4:** Run `npm test`. Expected: both tests FAIL.
- [ ] **Step 5:** Implement the app in `src/server/index.ts` and an `App.tsx` that shows the heading "ClipBox".
- [ ] **Step 6:** Run `npm run types && npm run typecheck && npm run lint && npm test && npm run build`. Expected: all pass, including the 64 hook tests.
- [ ] **Step 7:** In `CLAUDE.md`, replace "Not decided yet: framework, database and host..." with the chosen stack, the design's folder list and the rule that SQL lives only in store files.
- [ ] **Step 8: Commit** `chore(app): set up the project`

### Task 2: Shared email, key and password rules

**Files:** Create `src/shared/email.ts`, `key.ts`, `password.ts`, `schemas.ts`, `src/client/auth/words.ts`. Test: one `.test.ts` beside each shared file.

**Interfaces (produces):**
- `normalizeEmail(email: string): string` trims and lowercases.
- `deriveKey(password: string, email: string): Promise<string>` returns 64 lowercase hex characters. It uses `crypto.subtle`, normalizes the email itself and the password to NFC.
- `passwordProblem(password: string): 'short' | 'long' | 'common' | null`. Counts code points, 12 to 200.
- `suggestPassword(words: readonly string[], randomBelow?: (limit: number) => number): string`
- Zod schemas `linkInput { token }`, `useLinkInput { token, key }`, `signInInput { email, key }`. A token is 43 base64url characters, a key is 64 hex characters, an email has at most 254 characters and is normalized. Unknown fields are rejected.
- `type Person = { name: string; role: 'owner' | 'friend' }`
- `type ErrorCode = 'bad-request' | 'forbidden' | 'not-found' | 'wrong-sign-in' | 'wait' | 'link-expired' | 'server'`

- [ ] **Step 1: Write the failing tests**

```ts
const expected = (password: string, email: string) =>
  pbkdf2Sync(password, `clipbox|v1|${email}`, 600_000, 32, 'sha256').toString('hex'); // node:crypto
test('test_deriveKey_when_compared_with_node_matches', async () =>
  expect(await deriveKey('pool duck marshmallow', 'maya@example.test'))
    .toBe(expected('pool duck marshmallow', 'maya@example.test')));
test('test_deriveKey_when_email_has_capitals_and_spaces_gives_same_key', async () =>
  expect(await deriveKey('pool duck marshmallow', ' Maya@Example.test '))
    .toBe(expected('pool duck marshmallow', 'maya@example.test')));
test('test_deriveKey_when_accents_are_typed_differently_gives_same_key', async () =>
  expect(await deriveKey('Zoe\u0308 swims at night', 'maya@example.test'))
    .toBe(expected('Zo\u00eb swims at night', 'maya@example.test')));
test.each([['elevenchars', 'short'], ['twelve chars', null], ['🦆'.repeat(11), 'short'],
  ['x'.repeat(201), 'long'], ['Password1234', 'common'], ['aaaaaaaaaaaa', 'common']])(
  'test_passwordProblem_when_%s_returns_%s', (password, problem) =>
    expect(passwordProblem(password)).toBe(problem));
test('test_suggestPassword_when_called_joins_four_words', () =>
  expect(suggestPassword(['duck', 'pool', 'sun'], (limit) => limit - 1)).toBe('sun sun sun sun'));
```

Schema tests: a valid value of each kind passes, and a short token, an uppercase key, an extra field and a 255-character email each fail.

- [ ] **Step 2:** Run `npx vitest run --project shared`. Expected: FAIL, modules missing.
- [ ] **Step 3: Implement.** "Common" ignores case and covers one repeated character plus a list of about 30 well-known passwords of 12 or more characters. The default `randomBelow` uses `crypto.getRandomValues` and rejects values that would make some words likelier. `words.ts` holds the EFF short word list 1 (1,296 words). Check its licence on eff.org and credit it in `README.md`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(auth): add shared password and input rules`

### Task 3: Tables, secrets and invitations

**Files:** Create `migrations/0001_login.sql`, `src/server/auth/secrets.ts`, `src/server/people/store.ts`, `scripts/invite-sql.ts`, `scripts/invite.ts`. Test: `tests/server/invite.test.ts`, `tests/server/secrets.test.ts`, helper `tests/server/helpers.ts`.

**Interfaces (produces):**
- `randomToken(): string`, `newSalt(): string` (16 bytes as hex), `sha256Hex(text: string): Promise<string>`, `hashKey(key: string, salt: string): Promise<string>`, `sameHash(a: string, b: string): boolean` with `crypto.subtle.timingSafeEqual`.
- `type PersonRow = { id; email; name; role; salt: string | null; keyHash: string | null }`
- `findPersonByEmail(db: D1Database, email: string)` and `findPersonById(db, id: string)`, both `Promise<PersonRow | null>`.
- `savePasswordStatement(db, personId: string, salt: string, keyHash: string): D1PreparedStatement`
- `buildInvite(input: { email: string; name: string; role: Person['role']; now: number }): Promise<{ token: string; statements: string[] }>`. Web APIs only, since tests run it inside the Workers runtime.
- Test helper `invite(email?, name?): Promise<string>` runs those statements with `env.DB.batch` and returns the token.

- [ ] **Step 1: Write the migration**

```sql
CREATE TABLE people (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'friend')),
  salt TEXT,
  key_hash TEXT,
  created_at INTEGER NOT NULL,
  CHECK ((salt IS NULL) = (key_hash IS NULL))
) STRICT;
CREATE TABLE links (
  token_hash TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
) STRICT;
CREATE INDEX links_person ON links (person_id);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  last_visit_at INTEGER NOT NULL
) STRICT;
CREATE INDEX sessions_person ON sessions (person_id);
CREATE TABLE sign_in_attempts (
  email_hash TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  last_at INTEGER NOT NULL,
  blocked_until INTEGER NOT NULL
) STRICT;
CREATE INDEX attempts_last ON sign_in_attempts (last_at);
```

- [ ] **Step 2: Write the failing tests**
  - `test_buildInvite_when_person_is_new_creates_person_and_link`: one person without a password, one link whose `token_hash` is `sha256Hex(token)` and whose `expires_at` is `now + 86_400_000`.
  - `test_buildInvite_when_person_exists_keeps_them_and_replaces_old_links`: same person id, name and password, exactly one link.
  - `test_buildInvite_when_called_clears_the_wait`: the attempts row for that email is gone.
  - `test_buildInvite_when_name_has_quotes_stores_it_exactly`: name `O'Duck"); -- 🦆 سلام`.
  - `test_people_when_removed_lose_links_and_sessions`
  - `test_hashKey_when_salt_differs_gives_other_hash`, `test_sameHash_when_lengths_differ_returns_false`, `test_randomToken_when_called_has_43_url_safe_characters`.
- [ ] **Step 3:** Run `npx vitest run --project server`. Expected: FAIL.
- [ ] **Step 4: Implement.** Wrangler's command takes no parameters, so every text value in `statements` is written as `CAST(X'<UTF-8 bytes as hex>' AS TEXT)`. Nothing typed can then become SQL. `scripts/invite.ts` asks for name, email, owner yes or no, and with `--remote` also the site address, so nothing lands in the shell history. It calls `wrangler d1 execute clipbox --local|--remote --command <sql>` through `execFile` and prints `<site>/join#<token>`. The local site is `https://localhost:8787`. Add the script `"invite": "node scripts/invite.ts"`.
- [ ] **Step 5:** Run the tests again. Expected: PASS. Then run `npx wrangler d1 migrations apply clipbox --local` and `npm run invite` with a made-up person. Expected: a link.
- [ ] **Step 6: Commit** `feat(auth): add login tables and the invite command`

### Task 4: Sessions and waiting after wrong passwords

**Files:** Create `src/server/auth/sessions.store.ts`, `attempts.store.ts`. Test: `tests/server/sessions.test.ts`, `attempts.test.ts`.

**Interfaces:**
- Consumes: `randomToken`, `sha256Hex`, helper `invite`.
- Produces: `startSession(db, personId: string, now: number): Promise<string>` returns the token.
- `readSession(db, token: string, now: number): Promise<{ personId: string } | null>`
- `endSession(db, token: string): Promise<void>`, `endSessionsStatement(db, personId: string): D1PreparedStatement`
- `reserveAttempt(db, email: string, now: number): Promise<{ allowed: true } | { allowed: false; waitSeconds: number }>`
- `clearAttemptsStatement(db, emailHash: string): D1PreparedStatement`

- [ ] **Step 1: Write the failing tests** (`DAY = 86_400_000`)
  - A session is readable after 89 days without a visit and gone after 91.
  - Visited every 30 days, it is still readable on day 364 and gone on day 366.
  - Two reads within a day write `last_visit_at` once. A read after more than a day updates it.
  - The table never contains the token itself.
  - `test_reserveAttempt_when_five_are_wrong_waits_one_minute`: attempts 1 to 5 are allowed, the sixth right after returns `{ allowed: false, waitSeconds: 60 }`.
  - `test_reserveAttempt_when_wrong_again_doubles_up_to_one_hour`: always trying when the wait ends, the waits are 60, 120, 240, 480, 960, 1920, 3600, 3600 seconds.
  - `test_reserveAttempt_when_twenty_arrive_at_once_allows_five`: with `Promise.all`.
  - `test_reserveAttempt_when_last_try_was_a_day_ago_starts_over`.
- [ ] **Step 2:** Run `npx vitest run --project server`. Expected: FAIL.
- [ ] **Step 3: Implement.** An attempt is counted before the password is checked and cleared on success, so parallel guesses cannot slip through. First delete rows with `last_at` older than a day, then run this. No returned row means blocked.

```sql
INSERT INTO sign_in_attempts (email_hash, count, last_at, blocked_until) VALUES (?1, 1, ?2, 0)
ON CONFLICT (email_hash) DO UPDATE SET
  count = count + 1,
  last_at = ?2,
  blocked_until = CASE WHEN count + 1 < 5 THEN 0
    ELSE ?2 + min(3600000, 60000 * (1 << min(count + 1 - 5, 6))) END
WHERE blocked_until <= ?2
RETURNING count
```

`startSession` also deletes that person's sessions that are past either limit.

- [ ] **Step 4:** Run the tests again. Expected: PASS.
- [ ] **Step 5: Commit** `feat(auth): add sessions and growing waits`

### Task 5: Login addresses

**Files:** Create `src/server/request-guard.ts`, `src/server/auth/links.store.ts`, `src/server/auth/routes.ts`. Modify `src/server/index.ts`. Test: `tests/server/request-guard.test.ts`, `links.test.ts`, `sign-in.test.ts`.

**Interfaces:**
- Consumes: everything from Tasks 2 to 4.
- Produces:

| Request | Success | Failure |
|---|---|---|
| `POST /api/links/look` `{ token }` | 200 `{ name, email }`, changes nothing | 410 `link-expired` |
| `POST /api/links/use` `{ token, key }` | 200 `{ person }` and the cookie | 410 `link-expired` |
| `POST /api/session` `{ email, key }` | 200 `{ person }` and the cookie | 401 `wrong-sign-in`, 429 `wait` with `waitSeconds` |
| `GET /api/session` | 200 `{ person: Person \| null }` | |
| `DELETE /api/session` `{}` | 204, cookie removed | |

- `findLink(db, token, now)` and `claimLink(db, token, now)`, both `Promise<{ personId: string } | null>`.
- `requireSession`: Hono middleware that sets `personId` or answers 401 `forbidden`, for later features.

- [ ] **Step 1: Write the failing tests**
  - Guard: a `POST` with `text/plain`, with no `Origin`, with `Origin: https://evil.test`, or with `Sec-Fetch-Site: cross-site` gets 403 `forbidden`. The right `Origin` without `Sec-Fetch-Site` passes, since older iPhones do not send it. A body over 16 KB or with broken JSON gets 400. API answers carry `Cache-Control: no-store`.
  - `test_look_when_opened_three_times_link_still_works`.
  - `test_use_when_sent_twice_at_once_succeeds_once`: `Promise.all` gives one 200 and one 410, and one session exists.
  - `test_use_when_link_is_old_used_or_replaced_returns_410`, one case each.
  - `test_use_when_password_is_reset_ends_other_sessions`: the old cookie then gives `person: null`, the new one works, the old key gives 401.
  - `test_cookie_when_set_is_locked_down`: name `__Host-session`, with `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Max-Age=31536000` and no `Domain`.
  - `test_signIn_when_email_is_unknown_answers_like_wrong_password`: same status, body and header names for an unknown email, a wrong key and a person without a password. All three reach 429 on the sixth try.
  - `test_signIn_when_right_after_four_wrong_clears_the_count`.
  - `test_signIn_when_blocked_leaves_open_sessions_alone`.
  - `test_signOut_when_done_makes_the_old_cookie_useless`.
  - `test_error_when_database_fails_hides_details`: with the `people` table renamed, the answer is 500 `{ error: 'server' }`, and nothing logged contains the key or email.
- [ ] **Step 2:** Run `npx vitest run --project server`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The guard covers every method except GET and HEAD.
  - `claimLink` is a single `UPDATE links SET used_at = ... WHERE token_hash = ... AND used_at IS NULL AND expires_at > ... RETURNING person_id`. The new password, ending old sessions and clearing attempts then run in one `db.batch`. If that batch fails, the link is spent and the owner sends a new one.
  - An unknown email is compared with a fixed dummy salt and hash, so the same work happens.
  - The error handler logs the method, path and error name only.
- [ ] **Step 4:** Run `npm test`. Expected: PASS with coverage of at least 80%.
- [ ] **Step 5:** Run the `security-review` skill on Tasks 2 to 5 and fix what it finds, each with a failing test first.
- [ ] **Step 6: Commit** `feat(auth): add links, sign-in and sign-out`

### Task 6: Browser requests and messages

**Files:** Create `src/client/api.ts`, `src/client/auth/messages.ts`. Test: one `.test.ts` beside each.

**Interfaces (produces):**
- `type Result<T> = { ok: true; data: T } | { ok: false; error: ErrorCode | 'offline'; waitSeconds?: number }`
- `callApi<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: object): Promise<Result<T>>`. It never throws and gives up after 15 seconds with an `AbortController`, because `AbortSignal.timeout` is missing on older phones.
- `messageFor(error: ErrorCode | 'offline', waitSeconds?: number): string`

- [ ] **Step 1: Write the failing tests.** `fetch` is replaced, as it is the boundary to the network. Cases: 200 with data, 204, an error with a code, an HTML error page (gives `server`), a rejected `fetch` and a timeout (both give `offline`). Exact messages:

| Error | Message |
|---|---|
| `wrong-sign-in` | That email and password don't match. Check both, or ask for a new link. |
| `wait`, 60 | Too many tries. Try again in 1 minute. |
| `wait`, 61 | Too many tries. Try again in 2 minutes. |
| `link-expired` | This link has worn out. Ask whoever sent it for a new one. |
| `offline` | No connection. Check your internet and try again. |
| all others | Something broke on our side. Try again in a moment. |

- [ ] **Step 2:** Run `npx vitest run --project shared`. Expected: FAIL.
- [ ] **Step 3:** Implement both files.
- [ ] **Step 4:** Run it again. Expected: PASS.
- [ ] **Step 5: Commit** `feat(app): add API calls and messages`

### Task 7: Join, sign-in and hello pages

**Files:** Create `src/client/auth/JoinPage.tsx`, `SignInPage.tsx`, `HelloPage.tsx`, `PasswordFields.tsx`, `src/client/styles.css`. Modify `App.tsx`. The browser tests come in Task 8, so this task is checked by eye.

**Interfaces:** Consumes `callApi`, `messageFor`, `deriveKey`, `passwordProblem`, `suggestPassword`. `App` shows `JoinPage` on `/join`, otherwise `HelloPage` or `SignInPage` depending on `GET /api/session`.

- [ ] **Step 1: Build the pages with this wording.**
  - **Join:** "Is that you, {name}?" with the button "That's me". Then "Pick a password", the hint "At least 12 characters. A short silly sentence works well.", the fields "Password" and "Same password again", and the buttons "Suggest one", "Show password" and "Come in". Problems: "Make it at least 12 characters.", "That's too long. Keep it under 200 characters.", "Everybody guesses that one. Try something sillier.", "The two passwords are different."
  - **Sign in:** "Welcome back", "Email", "Password", "Come in", and "Forgot it? Ask whoever invited you for a new link."
  - **Hello:** "Hello, {name}!", "You're in. The villa is still being built.", and "Sign out".
- [ ] **Step 2: Behaviour.**
  - "Suggest one" fills both fields and shows the password, with "Save this somewhere safe."
  - While working, the button is disabled and reads "Opening the gate...".
  - After an error, typed text stays and the message is announced (`role="alert"`).
  - The token stays in the address until it has been used, so a reload works. Then `history.replaceState` removes it.
  - The email field has `type="email"`, `autocomplete="username"`, `autocapitalize="none"`. Password fields use `new-password` or `current-password`. The join form contains the email, read-only, so password managers save the pair.
- [ ] **Step 3: Look.** Pale sky background, cream panel, dark outline and yellow main button, as in the approved prototype. System font for now. The pixel font arrives with the villa.
- [ ] **Step 4:** Run `npm run dev` in a tmux session and look at 360, 390 and 1440 px wide, with keyboard only and with 200% text size. Expected: nothing cut off, visible focus, no sideways scrolling.
- [ ] **Step 5: Commit** `feat(auth): add join, sign-in and hello pages`

### Task 8: Browser tests

**Files:** Create `playwright.config.ts`, `tests/e2e/login.spec.ts`, `tests/e2e/invite.ts`. Modify `package.json` (`"e2e": "playwright test"`, `@playwright/test` 1.66.1).

**Interfaces:** Consumes `buildInvite`. The server runs with `--persist-to .wrangler/e2e`, so tests never touch the development database.

- [ ] **Step 1: Write the tests.** Run in Chromium and WebKit at 390x760, with `ignoreHTTPSErrors` for the local certificate. Each test invites its own made-up person.
  - Open a link, pick a password, see "Hello", reload, still signed in, token gone from the address.
  - Open the same link again: the worn-out message.
  - Sign out, sign in with ` Maya@Example.test ` in capitals and spaces: "Hello".
  - Wrong password: the message appears and the email is still filled in.
  - Offline (`context.setOffline(true)`), then "Come in": the connection message appears, both fields keep their text, and after going online "Come in" works.
  - Tap "Suggest one", then "Come in": "Hello".
  - At 360 px, `scrollWidth` equals `clientWidth` on all pages.
- [ ] **Step 2:** Run `npx playwright install chromium webkit`, then `npm run e2e`. Expected: PASS in both. Break the expected heading once to see a test fail, then restore it.
- [ ] **Step 3:** Fix what fails, then run `npm test && npm run e2e`. Expected: PASS.
- [ ] **Step 4: Commit** `test(auth): cover login in two browsers`

### Task 9: Online, and the gate

**Files:** Create `scripts/gate.ts`. Modify `wrangler.jsonc` (real `database_id`), `package.json` (`"release": "npm run build && wrangler d1 migrations apply clipbox --remote && wrangler deploy"`), `README.md`.

**Needs the developer.** Stop and ask before the first step that touches Cloudflare. The developer creates the free account with two-factor sign-in, runs `npx wrangler login`, and picks the `workers.dev` name. They run `npm run invite -- --remote` in their own terminal window, because it handles real emails and prints a working link.

- [ ] **Step 1: Write `scripts/gate.ts`.** It asks for the site address, email and password of a made-up account, derives the key once, then sends 200 sign-ins one after another. It prints the count per status and the middle and slowest times, and exits 1 if any answer is not 200. Try it on the local server first. Expected: 200 times 200.
- [ ] **Step 2:** With the developer's OK, run `npx wrangler d1 create clipbox --location weur`, put the id into `wrangler.jsonc`, and run `npm run release`. Expected: an address that shows the sign-in page.
- [ ] **Step 3: Check the live site.** The headers from Task 1 are present, an `http://` visit cannot reach the sign-in form without being sent to `https://`, and `/api/health` answers.
- [ ] **Step 4: Run the gate** while `npx wrangler tail --format json` records computing time. Expected: 200 times 200, no "exceeded CPU" outcome. Write the middle and highest computing time into the design.
- [ ] **Step 5: Real phones.** The developer opens a link from the group's chat app on an iPhone and an Android phone, picks a password, closes the browser, and returns the next day. Expected: still signed in.
- [ ] **Step 6:** Remove the made-up account from the online database. Check first with a `SELECT` that exactly that one person matches.
- [ ] **Step 7:** Check whether Cloudflare's rate limiter is included in the free plan and write the answer into the design.
- [ ] **Step 8:** Add to `README.md` how to run, test and release. Commit `feat(app): put login online`

**If the gate fails:** stop. Report the numbers, and choose with the developer between a different login and a different host.

## Pull requests

1. Design, this plan and the private-material rule.
2. Tasks 1 to 5: setup and API.
3. Tasks 6 to 8: pages and browser tests.
4. Task 9: online, with the gate's numbers.

## Not in this plan

The villa, characters, owner page, trips and dates get their own plans after the gate. The backup command comes with the first migration after this one, because until then the online database holds only test sign-ins.
