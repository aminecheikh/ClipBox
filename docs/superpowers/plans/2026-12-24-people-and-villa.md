# People and the Villa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Signing in opens the living villa with everyone's character. Friends change their own name, lines and password, and the owner connects characters to accounts on the website.

**Architecture:** The server adds characters, a villa address and owner-only friends addresses to the existing Worker and D1 database. The villa is plain canvas code in `src/scenes/`: pure functions decide who is where at a given moment, and separate code draws it. React pages put buttons, speech bubbles and forms on top.

**Tech Stack:** As in step 1 (TypeScript 6, React 19, Vite 8, Hono 5, Zod 4, Workers, D1, Vitest 5, Playwright), plus `@fontsource/jersey-15` 5.3.1 (OFL-1.1) for the pixel font.

**Spec:** `docs/superpowers/specs/2026-12-24-clipbox-app-design.md`. This plan covers step 2 of its "Order of work".

## Global Constraints

- The repo is public. No friend's name, email, joke or likeness in code, tests, commits or pull requests. The words on the hot tub sign, what someone shouts, and who climbs the roof are data in the database, never code.
- The approved prototype is in the developer's private folder. Redraw its scenery and movement as clean modules. Leave behind its list of people, everything written for one person, the hot tub's sayings, the sign letters and every name check. Do not copy the file into the repo.
- Without signing in there is only the sign-in page: the CLIPBOX towels with all characters around them. Visitors get looks in a random order, and no name, line, sign word, email or id. Their browser does not load the villa.
- The sign-in page never says whether a typed name or a tapped character is right before the password is checked.
- A character exists without an account. The villa shows all of them. An account always has exactly one character, and a character has at most one account. At most 20 characters.
- A name has 1 to 24 letters or signs, a character at most 8 lines of at most 60. Names and lines may be in any script.
- Everything from step 1 stays true: password rules, links, sessions, prepared statements only in `store` files, exact versions, functions under 50 lines, `now: number` where time matters.
- 10 ms of computing per request. The villa address uses two database calls, one for the session and one for the rest.
- The scene redraws at most 12 times a second and stops while the tab is hidden.
- Reduced motion: nobody walks, bobs, drifts or splashes.
- Tap targets are at least 40 px, text fields use at least 16 px text, nothing but the villa itself scrolls sideways at 360 px.
- iPhones from iOS 15.4.
- Test names follow `test_<what>_<when>_<expected>`. Run `/verify` before each commit with code.

## Review Focus

1. Somebody who is not signed in asks the server for the villa: they get looks and nothing that says who is who, also not by trying names (Tasks 3, 6 and 11).
2. Two tabs or a slow phone save an old password change after a reset: the newer password stays (Task 4).
3. An account moves to another character, or is removed, while two requests arrive at once: no character is lost, and no account ends up with none or two (Task 5).
4. The owner's stolen session is used to lock the owner out: no link can be made for an owner, and the old password is needed for a new one (Tasks 4 and 5).
5. A name or line is Arabic, an emoji, or one word of 60 letters: it shows in full, inside the screen, on a phone (Task 12).
6. A session ends while somebody types their lines: the text is still there after signing in again (Task 12).

## Files

| File | Responsibility |
|------|----------------|
| `migrations/0002_characters.sql` | Characters and scene words |
| `src/shared/look.ts`, `profile.ts` | What a look, a name and a line may be, and the starter look |
| `src/server/characters/store.ts`, `words.store.ts`, `routes.ts` | Characters, scene words, the villa and my character |
| `src/server/friends/routes.ts` | The owner's addresses, using the exported functions of the others |
| `src/server/auth/password.store.ts` | Replacing a password |
| `src/server/auth/links.store.ts` | Adds making a link |
| `src/scenes/logo.ts` | The CLIPBOX towels, for the sign-in page and the villa |
| `src/scenes/pixels.ts` | Rectangles, discs, shades, repeatable randomness |
| `src/scenes/characters/` | `parts.ts` (look and pose to rectangles), `sprites.ts` (canvases), `cat.ts` |
| `src/scenes/villa/layout.ts` | Paths, spots and routines, as data |
| `src/scenes/villa/routes.ts`, `routine.ts`, `games.ts`, `view.ts` | Who is where, the ball, how the scene fits a screen |
| `src/scenes/villa/ground.ts`, `buildings.ts`, `garden.ts`, `surroundings.ts`, `moving.ts`, `scene.ts` | Drawing |
| `src/client/route.ts`, `Logo.tsx` | Which page is open, the logo |
| `src/client/villa/` | `VillaPage`, `VillaCanvas`, `Bubble`, `WhoIsHere`, `sayings.ts` |
| `src/client/people/` | `MyCharacterPage`, `CharacterForm`, `ChangePassword`, `FriendsPage`, `Portrait` |
| `scripts/backup.ts`, `characters-sql.ts`, `characters.ts`, `made-up-characters.json` | Backup, loading characters, made-up people |

---

### Task 1: Backup, older phones and the font

**Files:** Create `scripts/backup.ts`. Modify `package.json`, `vite.config.ts`, `src/client/main.tsx`, `styles.css`, `README.md`.

**Interfaces (produces):** `npm run backup` writes `../clipbox data/backups/clipbox-<YYYY-MM-DDTHH-mm-ss>.sql`. `npm run release` becomes build, backup, migrate, deploy, and stops at the first failure.

- [ ] **Step 1: Write `scripts/backup.ts`.** It creates the folder with mode 700, runs `wrangler d1 export clipbox --remote --skip-confirmation --output <file>` with `execFile`, sets the file to mode 600 and prints its path. It exits 1 if the file is missing, empty, or has no `CREATE TABLE people`. `--local` exports the local database instead, for trying it out.
- [ ] **Step 2:** Run `npm run backup -- --local`. Expected: a path outside the repo, and `git status` shows nothing new from it.
- [ ] **Step 3: Restore it once.** Load that file into a fresh local database with `wrangler d1 execute clipbox --local --persist-to <empty scratch folder> --file <file>`. Expected: `SELECT count(*) FROM people` gives the same number as before. Write the restore steps in `README.md`.
- [ ] **Step 4:** In `vite.config.ts` set `build.target` to `['safari15.4', 'chrome100', 'firefox100']` and `build.assetsInlineLimit` to `0`, since our page rules block inlined files.
- [ ] **Step 5:** Install `@fontsource/jersey-15` 5.3.1 exactly and use it for headings, buttons and bubbles: `'Jersey 15', 'Trebuchet MS', system-ui, sans-serif`. Form text stays in the readable font. Credit it in `README.md`.
- [ ] **Step 6:** Run `npm run typecheck && npm run lint && npm test && npm run e2e`. Expected: all pass, and the browser loads the font from our own address.
- [ ] **Step 7: Commit** `chore(app): add backups, the pixel font and older iPhones`

### Task 2: What a character is

**Files:** Create `src/shared/look.ts`, `src/shared/profile.ts`. Test: a `.test.ts` beside each.

**Interfaces (produces):**
- `lookSchema` (Zod, strict) and `type Look`:
  - `style`: `short | swept | quiff | curls | mop | straight | fringe | waves | loose | longLoose | bigCurls | pony | curlyPony`
  - `hair`, `skin`, `top`, `pants`: `#rrggbb` in lower case. Optional: `shoes`, `jacket`, `swim`.
  - `leg`: 4 to 8. `sleeve`: `none | tee | long`. `cut`: `jeans | wide | shorts`. Optional booleans `open`, `grin`.
  - `face`: at most 4 of `{ part: 'shades' | 'glasses' | 'beard' | 'cap' | 'hoops' | 'pearls', color? }`
  - `marks` and `faceMarks`: at most 24 each of `[x, y, width, height, color]`, whole numbers, x and y from -9 to 24, sizes 1 to 24. `faceMarks` also show in the water.
  - Optional `habit`: `climber | shouter`
- `starterLook(seed: string): Look`, always the same for the same seed.
- `profileInput` (Zod, strict): `{ name, lines }`. Trims, removes control characters and invisible direction marks, drops empty lines, counts code points.
- `NAME_LENGTH = 24`, `LINE_LENGTH = 60`, `MAX_LINES = 8`

- [ ] **Step 1: Write the failing tests**

```ts
test('test_starterLook_when_seed_repeats_gives_same_valid_look', () => {
  expect(starterLook('a')).toEqual(starterLook('a'));
  for (let i = 0; i < 200; i += 1) expect(lookSchema.safeParse(starterLook(`${i}`)).success).toBe(true);
  expect(new Set(Array.from({ length: 200 }, (_, i) => JSON.stringify(starterLook(`${i}`)))).size)
    .toBeGreaterThan(100);
});
test.each([
  [{ hair: 'red' }], [{ hair: '#FFFFFF' }], [{ leg: 9 }], [{ style: 'helmet' }], [{ extra: 1 }],
  [{ marks: [[0, 0, 0, 1, '#ffffff']] }], [{ marks: Array(25).fill([0, 0, 1, 1, '#ffffff']) }],
])('test_lookSchema_when_given_%j_refuses', (change) =>
  expect(lookSchema.safeParse({ ...starterLook('a'), ...change }).success).toBe(false));
test.each([
  [{ name: '  Maya ', lines: [' hi ', '', 'WATCH OUT!!!'] }, { name: 'Maya', lines: ['hi', 'WATCH OUT!!!'] }],
  [{ name: 'مايا', lines: ['🦆'.repeat(60)] }, { name: 'مايا', lines: ['🦆'.repeat(60)] }],
  [{ name: 'Ma\u0007y\u202ea', lines: [] }, { name: 'Maya', lines: [] }],
])('test_profileInput_when_given_%j_cleans_it', (input, clean) =>
  expect(profileInput.parse(input)).toEqual(clean));
test.each([
  [{ name: '   ', lines: [] }], [{ name: 'x'.repeat(25), lines: [] }],
  [{ name: 'Maya', lines: ['x'.repeat(61)] }], [{ name: 'Maya', lines: Array(9).fill('hi') }],
])('test_profileInput_when_given_%j_refuses', (input) =>
  expect(profileInput.safeParse(input).success).toBe(false));
```

- [ ] **Step 2:** Run `npx vitest run --project shared`. Expected: FAIL, modules missing.
- [ ] **Step 3: Implement.** `starterLook` picks from small lists of natural hair and skin colours and bright clothes with a string hash, and never sets `habit`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(people): define looks, names and lines`

### Task 3: Characters, the villa and my character

**Files:** Create `migrations/0002_characters.sql`, `src/server/characters/store.ts`, `words.store.ts`, `routes.ts`. Modify `people/store.ts`, `auth/routes.ts`, `server/index.ts`, `shared/schemas.ts`, `scripts/invite-sql.ts`, `client/auth/messages.ts`. Test: `tests/server/villa.test.ts`, `my-character.test.ts`, `invite.test.ts`.

**Interfaces**
- Consumes: `Look`, `starterLook`, `profileInput` (Task 2), `requireSession`.
- Produces:
  - `type Character = { id: string; name: string; look: Look; lines: string[] }`. A missing look in the database reads as `starterLook(id)`.
  - `GET /api/villa` → `Villa = { me: { characterId: string; role: Person['role'] }; characters: Character[]; words: { tub: string | null } }`, in the order they were made.
  - `GET /api/me` → `Character & { email: string; role }`. `PATCH /api/me` with `profileInput` → the same shape.
  - `POST /api/links/look` also returns `look`.
  - `saveProfileStatements(db, characterId: string, profile: { name; lines }): D1PreparedStatement[]` changes the character's name and lines and the account's name together.
  - `ErrorCode` gains `'signed-out'` (401 from `requireSession`, which returned `'forbidden'` before).
  - `buildInvite` also makes a character for a new person.

- [ ] **Step 1: Write the migration.** Accounts that exist already get a character of their own.

```sql
CREATE TABLE characters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  look TEXT,
  lines TEXT NOT NULL DEFAULT '[]',
  person_id TEXT UNIQUE REFERENCES people (id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL
) STRICT;
INSERT INTO characters (id, name, person_id, created_at) SELECT id, name, id, created_at FROM people;
CREATE TABLE scene_words (
  place TEXT PRIMARY KEY,
  words TEXT NOT NULL
) STRICT;
```

- [ ] **Step 2: Write the failing tests**

```ts
const addCharacter = (id: string, name: string) =>
  env.DB.prepare('INSERT INTO characters (id, name, created_at) VALUES (?, ?, 1)').bind(id, name).run();

test.each(['/villa', '/me', '/friends'])('test_%s_when_signed_out_tells_nothing', async (path) => {
  await addCharacter('c1', 'Noor');
  const { status, data } = await call('GET', path);
  expect([status, data]).toEqual([401, { error: 'signed-out' }]);
});
test('test_villa_when_signed_in_shows_characters_without_an_account_too', async () => {
  await addCharacter('c1', 'Noor');
  await env.DB.prepare(`INSERT INTO scene_words VALUES ('tub', 'BUBBLES')`).run();
  const { cookie } = await join(MAYA);
  const { data } = await call('GET', '/villa', { cookie });
  const id = expect.any(String) as string;
  expect(data).toEqual({
    me: { characterId: id, role: 'friend' },
    characters: [
      { id: 'c1', name: 'Noor', lines: [], look: starterLook('c1') },
      { id, name: 'Maya', lines: [], look: expect.any(Object) },
    ],
    words: { tub: 'BUBBLES' },
  });
  expect(JSON.stringify(data)).not.toContain('example.test');
});
test('test_saveMe_when_valid_changes_only_me', async () => {
  const maya = await join(MAYA);
  await join('noor@example.test');
  const saved = await call('PATCH', '/me', { cookie: maya.cookie, body: { name: 'Captain', lines: ['ahoy'] } });
  expect([saved.status, saved.data]).toMatchObject([200, { name: 'Captain', lines: ['ahoy'], email: MAYA }]);
  expect(await whoAmI(maya.cookie)).toMatchObject({ person: { name: 'Captain' } });
  expect(await rows(`SELECT count(*) AS count FROM characters WHERE name = 'Captain'`)).toEqual([{ count: 1 }]);
});
test('test_invite_when_repeated_makes_one_character', async () => {
  await invite();
  await invite();
  expect(await rows('SELECT count(*) AS count FROM characters')).toEqual([{ count: 1 }]);
});
```

Also: an unknown field such as `role` or `look` gives 400 and changes nothing; an account made before the migration has a character after it.

- [ ] **Step 3:** Run `npx vitest run --project server`. Expected: the new tests FAIL.
- [ ] **Step 4: Implement.** Characters and words come from one batch.
- [ ] **Step 5:** Run `npm run types && npm test`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(characters): serve the villa and my character`

### Task 4: Change my password

**Files:** Create `src/server/auth/password.store.ts`. Modify `auth/routes.ts`, `auth/sessions.store.ts`, `shared/schemas.ts`. Test: `tests/server/change-password.test.ts`.

**Interfaces (produces):**
- `POST /api/me/password` with `{ key, newKey }` → 204. Wrong old password: 401 `wrong-sign-in`. Too many: 429 `wait`.
- `replacePassword(db, change: { personId; sessionTokenHash; oldHash; salt; keyHash }): Promise<boolean>`, one all-or-nothing batch.
- `readSession` also returns `tokenHash`, and `requireSession` sets it.

- [ ] **Step 1: Write the failing tests**

```ts
test('test_changePassword_when_old_is_right_keeps_this_device_and_ends_others', async () => {
  const here = await join(MAYA);
  const elsewhere = await signIn(MAYA);
  const res = await call('POST', '/me/password', { cookie: here.cookie, body: { key: KEY, newKey: OTHER_KEY } });
  expect(res.status).toBe(204);
  expect(await whoAmI(here.cookie)).toMatchObject({ person: { name: 'Maya' } });
  expect(await whoAmI(elsewhere.cookie)).toEqual({ person: null });
  expect((await signIn(MAYA)).status).toBe(401);
  expect((await signIn(MAYA, OTHER_KEY)).status).toBe(200);
});
test('test_changePassword_when_old_is_wrong_changes_nothing_and_counts', async () => {
  const { cookie } = await join(MAYA);
  const guess = () => call('POST', '/me/password', { cookie, body: { key: OTHER_KEY, newKey: OTHER_KEY } });
  for (let i = 0; i < 5; i += 1) expect((await guess()).status).toBe(401);
  expect((await guess()).status).toBe(429);
  expect(await whoAmI(cookie)).toMatchObject({ person: { name: 'Maya' } });
});
test('test_replacePassword_when_password_changed_meanwhile_changes_nothing', async () => {
  const { cookie } = await join(MAYA);
  const [person] = await rows<{ id: string }>('SELECT id FROM people');
  const change = { personId: person!.id, sessionTokenHash: 'x', oldHash: 'not the current hash', salt: 's', keyHash: 'k' };
  expect(await replacePassword(env.DB, change)).toBe(false);
  expect((await signIn(MAYA)).status).toBe(200);
  expect(await whoAmI(cookie)).toMatchObject({ person: { name: 'Maya' } });
});
```

Also: without a session 401 `signed-out`; an unused link made earlier stops working after the change; neither key appears in the database.

- [ ] **Step 2:** Run `npx vitest run --project server`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Order as for signing in: `limitSignIns`, `reserveAttempt`, compare with `sameHash`, replace, clear the count. In the batch, the update carries `WHERE id = ? AND key_hash = ?oldHash`, and deleting other sessions and open links happens only if the new hash is in place.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(auth): let friends change their password`

### Task 5: Friends, for the owner

**Files:** Create `src/server/friends/routes.ts`. Modify `people/store.ts`, `characters/store.ts`, `auth/links.store.ts`, `auth/routes.ts`, `server/index.ts`, `shared/schemas.ts`. Test: `tests/server/friends.test.ts`.

**Interfaces (produces):** `requireOwner: MiddlewareHandler<SignedInApp>`, 403 `forbidden` for friends. It reads the role from the database on every request. `:id` is always a character's id.

| Address | Does | Answers |
|---|---|---|
| `GET /api/friends` | Lists every character | 200 `{ friends: Friend[] }` |
| `POST /api/friends` with `{ name }` | Adds a character with a starter look | 201 `{ id }`, 409 `full` for the 21st |
| `PATCH /api/friends/:id` with `profileInput` | Corrects name and lines | 200 |
| `DELETE /api/friends/:id` | Deletes a character without an account | 204, 409 `has-account` |
| `POST /api/friends/:id/account` with `{ email, from? }` | New email: makes an account and a link. Known email: asks first, by saying which character it has now and whether that one would be deleted. With that character's id in `from`, the account moves | 201 `{ token }`, 200 `{ known }`, 200 `{ token: null }`, 409 `has-account` |
| `POST /api/friends/:id/link` | Makes a new link, ends older ones and a running wait | 201 `{ token }` |
| `DELETE /api/friends/:id/account` | Removes the account, its sessions and links. The character stays | 204 |

- `type Friend = Character & { account: { email: string; role; state: 'joined' | 'link-open' | 'no-link' } | null }`. Someone who joined stays `joined` while a new link is open.
- `makeLinkStatements(db, person: { id; email }, now: number): Promise<{ token: string; statements: D1PreparedStatement[] }>`
- `ErrorCode` gains `'full'` and `'has-account'`.
- When an account moves, a character left behind without a look of its own is deleted. One with a look stays and waits.

- [ ] **Step 1: Write the failing tests**

```ts
const OWNER = { email: 'owner@example.test', name: 'Ola', role: 'owner' } as const;
const joinOwner = async () => useLink(await invite(OWNER));
const NOOR = 'noor@example.test';
/** A character with its own look and no account, as the private file makes them. */
const addNoor = () =>
  env.DB.prepare(`INSERT INTO characters (id, name, look, created_at) VALUES ('${ID}', 'Noor', ?, 1)`)
    .bind(JSON.stringify(starterLook('n'))).run();

test('test_friends_when_asked_by_a_friend_or_visitor_refuses_everything', async () => {
  await addNoor();
  const { cookie } = await join(MAYA);
  const requests = [['GET', ''], ['POST', ''], ['PATCH', `/${ID}`], ['DELETE', `/${ID}`],
    ['POST', `/${ID}/account`], ['POST', `/${ID}/link`], ['DELETE', `/${ID}/account`]] as const;
  for (const [method, path] of requests) {
    expect((await call(method, `/friends${path}`, { cookie })).data).toEqual({ error: 'forbidden' });
    expect((await call(method, `/friends${path}`)).data).toEqual({ error: 'signed-out' });
  }
  expect(await rows('SELECT count(*) AS count FROM characters')).toEqual([{ count: 2 }]);
});
test('test_giveAccount_when_email_is_new_returns_a_link_to_that_character', async () => {
  await addNoor();
  const { cookie } = await joinOwner();
  const given = await call('POST', `/friends/${ID}/account`, { cookie, body: { email: ' NOOR@example.test' } });
  expect(given.status).toBe(201);
  const noor = await useLink((given.data as { token: string }).token);
  expect(noor.data).toEqual({ person: { name: 'Noor', role: 'friend' } });
  expect((await call('GET', '/me', { cookie: noor.cookie })).data).toMatchObject({ id: ID, email: NOOR });
});
test('test_giveAccount_when_email_is_known_moves_the_account', async () => {
  await addNoor();
  const { cookie } = await joinOwner();
  const moved = await call('POST', `/friends/${ID}/account`, { cookie, body: { email: OWNER.email } });
  expect([moved.status, moved.data]).toEqual([200, { token: null }]);
  expect((await call('GET', '/me', { cookie })).data).toMatchObject({ id: ID, name: 'Noor', role: 'owner' });
  expect(await rows('SELECT count(*) AS count FROM characters')).toEqual([{ count: 1 }]);
});
test('test_removeAccount_when_signed_in_elsewhere_ends_it_and_keeps_the_character', async () => {
  await addNoor();
  const { cookie } = await joinOwner();
  const given = await call('POST', `/friends/${ID}/account`, { cookie, body: { email: NOOR } });
  const noor = await useLink((given.data as { token: string }).token);
  expect((await call('DELETE', `/friends/${ID}/account`, { cookie })).status).toBe(204);
  expect(await whoAmI(noor.cookie)).toEqual({ person: null });
  expect((await signIn(NOOR)).status).toBe(401);
  expect(await rows(`SELECT name, person_id AS account FROM characters WHERE id = '${ID}'`))
    .toEqual([{ name: 'Noor', account: null }]);
});
test('test_owner_when_target_is_an_owner_cannot_remove_or_link', async () => {
  const { cookie } = await joinOwner();
  const [own] = await rows<{ id: string }>('SELECT id FROM characters');
  expect((await call('DELETE', `/friends/${own!.id}/account`, { cookie })).status).toBe(403);
  expect((await call('POST', `/friends/${own!.id}/link`, { cookie })).status).toBe(403);
  expect(await whoAmI(cookie)).toMatchObject({ person: { role: 'owner' } });
});
```

`ID` is a fixed UUID. Also: a character with an account refuses a second one and refuses deletion; giving one character to two emails at once leaves exactly one account on it, and no account without a character; the 21st character answers `full`, also when two are added at once; an unknown id gives 404, an id that is not a UUID 400; the token's plain text is not in the database; `state` for each case.

- [ ] **Step 2:** Run `npx vitest run --project server`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Each change is one all-or-nothing batch whose statements check the state themselves, so two at once cannot both pass. An owner who loses the password uses the terminal command, as today.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(friends): let the owner connect characters and accounts`

### Task 6: Find yourself

**Files:** Modify `src/server/characters/routes.ts`, `store.ts`, `src/server/auth/routes.ts`, `src/shared/schemas.ts`, `src/client/auth/messages.ts`. Create `src/shared/same-name.ts`. Test: `tests/server/find-yourself.test.ts`, `src/shared/same-name.test.ts`, `tests/server/links.test.ts`.

**Interfaces (produces):**
- `GET /api/crew`, for everyone → `{ looks: Look[] }`, in a new random order each time.
- `POST /api/links/look` with `{ token }` → `{ crew: { id: string; look: Look }[] }` in a random order, or `{ invited: Invited }` when the invited character has no look of its own, because nobody can recognise a starter look. `Invited = { characterId: string; name: string; email: string; look: Look }`.
- `POST /api/links/claim` with `{ token, characterId, name }` → `{ invited: Invited }`. Another character: 409 `not-you`. The right character with another name: 409 `other-name` with `{ hint: string }`, the first letter of the right name.
- `POST /api/links/use` takes `{ token, key, characterId }` and answers 409 `not-you` for another character, without using up the link.
- `isSameName(typed: string, name: string): boolean` ignores case, accents, spaces around and between, and also accepts the first word of the name.
- `ErrorCode` gains `'not-you'` and `'other-name'`.

- [ ] **Step 1: Write the failing tests**

```ts
test('test_crew_when_visitor_asks_reveals_only_looks', async () => {
  await addNoor(); // the character with a look from Task 5, with lines and a sign word added
  await join(MAYA);
  const { status, data } = await call('GET', '/crew');
  expect([status, data]).toEqual([200, { looks: [expect.any(Object), expect.any(Object)] }]);
  expect(JSON.stringify(data)).not.toMatch(/noor|maya|example|towel|bubbles|"id"/i);
});
test('test_claim_when_character_is_someone_else_keeps_name_and_link_secret', async () => {
  const token = await inviteNoor(); // an account and a link for Noor's character, through Task 5
  const wrong = await call('POST', '/links/claim', { body: { token, characterId: OTHER_ID, name: 'Noor' } });
  expect([wrong.status, wrong.data]).toEqual([409, { error: 'not-you' }]);
  const used = await call('POST', '/links/use', { body: { token, key: KEY, characterId: OTHER_ID } });
  expect([used.status, used.data]).toEqual([409, { error: 'not-you' }]);
  const right = await call('POST', '/links/claim', { body: { token, characterId: ID, name: ' noor ' } });
  expect(right.data).toMatchObject({ invited: { name: 'Noor', email: NOOR } });
});
test.each([['zoe', 'Zoë'], ['MAYA', 'Maya'], ['maya', 'Maya Lou'], ['مايا', 'مايا']])(
  'test_isSameName_when_%s_and_%s_accepts', (typed, name) => expect(isSameName(typed, name)).toBe(true));
test.each([['', 'Maya'], ['May', 'Maya'], ['Lou', 'Maya Lou'], ['🦆', '🐸']])(
  'test_isSameName_when_%s_and_%s_refuses', (typed, name) => expect(isSameName(typed, name)).toBe(false));
```

Also: opening a link three times still changes nothing; the crew from a link has no names; a wrong name gives the hint and keeps the link; the order differs between 30 requests; a link for a character with a starter look answers with `invited` at once; an invalid link answers `link-expired` in all three.

- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Build the visitors' answer from looks alone, instead of removing fields from full characters. Shuffle with `crypto.getRandomValues`. Keep the current pages working: `JoinPage` uses the new answers in the simplest way until Task 11 replaces it.
- [ ] **Step 4:** Run `npm test && npm run e2e`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(auth): let friends find themselves`

### Task 7: Loading the real characters

**Files:** Create `scripts/characters-sql.ts`, `scripts/characters.ts`, `scripts/made-up-characters.json`. Modify `package.json`, `CLAUDE.md`, `README.md`, `tests/e2e/invite.ts`. Test: `tests/server/load-characters.test.ts`.

**Interfaces (produces):**
- File format: `{ characters: [{ id: string (UUID), name, look: Look, lines: string[] }], words: { tub?: string } }`. `words.tub` is at most 10 letters from A to Z. There are no emails in it.
- `buildCharacters(file: unknown, now: number): string[]`, the statements. Throws a message with the entry number and field, never a name.
- `npm run characters -- <file>` for the local database, with `--remote` for the real one.

The developer's file lives in `../clipbox data/characters.json`, outside the repo and apart from the photos.

- [ ] **Step 1: Write the failing tests:** loading makes characters without accounts; loading again updates looks and the sign but keeps names, lines and accounts as they are now; a quote or `;` inside a line is stored as typed; a broken look or two equal ids stop everything before any statement; `made-up-characters.json` is valid and has 12 characters.
- [ ] **Step 2:** Run `npx vitest run --project server tests/server/load-characters.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Share `sqlText` with `invite-sql.ts`. The command prints counts only. Extend the SQL exception in `CLAUDE.md` to `scripts/*-sql.ts`. The browser tests load the made-up characters, one of them a climber and one a shouter.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(characters): load characters from a private file`

### Task 8: Drawing characters

**Files:** Create `src/scenes/pixels.ts`, `src/scenes/characters/parts.ts`, `sprites.ts`, `cat.ts`. Modify `vitest.config.ts` (coverage leaves out `src/scenes/**`, the tests still run). Test: `src/scenes/characters/parts.test.ts`.

**Interfaces (produces):**
- `type Part = readonly [x: number, y: number, width: number, height: number, color: string]`
- `type Pose = 'stand' | 'stepA' | 'stepB' | 'sit' | 'reach' | 'wet' | 'wetReach' | 'cook' | 'eat' | 'mad' | 'madWet' | 'drink' | 'tipsyA' | 'tipsyB' | 'roof'`
- `partsOf(look: Look, pose: Pose): readonly Part[]`
- `createWardrobe(look: Look): (pose: Pose) => HTMLCanvasElement`, 24 by 38 pixels, each pose drawn once when first needed.
- `catSprite(): HTMLCanvasElement`

- [ ] **Step 1: Write the failing tests:** every pose of 50 starter looks gives parts inside the 24 by 38 frame; `faceMarks` are in `wet` and `marks` are not; `wet` has no jacket and uses `swim` for the top; `reach` has both hands above the head; `mad` recolours the skin only for a `shouter`.
- [ ] **Step 2:** Run `npx vitest run --project shared`. Expected: FAIL.
- [ ] **Step 3: Implement** from the prototype's `HAIR`, `FACE`, `friendParts` and `sprite`, split by concern. Props such as apron, plate, bottle and fruit are parts here. The things only one friend wears are `marks` in the private file.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Draw all poses of the made-up characters on a scratch page at 6 times the size and look at them next to the prototype. Expected: the same drawing style, no stray pixels.
- [ ] **Step 6: Commit** `feat(scenes): draw characters from their look`

### Task 9: Who is where

**Files:** Create `src/scenes/villa/layout.ts`, `routes.ts`, `routine.ts`, `games.ts`, `view.ts`. Test: a `.test.ts` beside `routine.ts`, `games.ts` and `view.ts`.

**Interfaces (produces):**
- `VILLA: Layout`, data only: size 720 by 240, `paths`, `spots` with `{ x, y, links, activity }`, 20 `routines` of 8 spots, one `climberRoutine`.
- `type Activity = 'polo' | 'float' | 'duck' | 'bomb' | 'lie' | 'sit' | 'tub' | 'cook' | 'eat' | 'table' | 'volley' | 'dance' | 'pet' | 'car' | 'house' | 'talk' | 'roof' | 'drink' | 'walk'`
- `type Place = { key: string; x: number; y: number; height: number; activity: Activity; isHidden: boolean; isSwimming: boolean; isFlipped: boolean; isTipsy: boolean }`
- `createRoutine(layout: Layout, people: { key: string; habit?: Look['habit'] }[], isStill: boolean): (seconds: number) => Place[]`
- `ballAt(places: Place[], game: 'polo' | 'volley', seconds: number): { x; y; floor; from; to; share } | null`
- `fitView(screen: { width; height; density }, mode: 'auto' | 'whole' | 'close'): { scale; isWhole; width; height; offsetX; offsetY }`

- [ ] **Step 1: Write the failing tests**

```ts
const people = Array.from({ length: 20 }, (_, i) => ({ key: `${i}`, ...(i === 3 ? { habit: 'climber' as const } : {}) }));
test('test_routines_when_any_round_is_checked_never_share_a_spot', () => {
  for (let round = 0; round < 8; round += 1) {
    const spots = [...VILLA.routines, VILLA.climberRoutine].map((routine) => routine[round]);
    expect(new Set(spots).size).toBe(21);
    expect(spots.every((spot) => spot! in VILLA.spots)).toBe(true);
  }
});
test('test_routine_when_time_passes_nobody_jumps', () => {
  const at = createRoutine(VILLA, people, false);
  for (let t = 0; t < 640; t += 0.1) {
    const [before, after] = [at(t), at(t + 0.1)];
    before.forEach((place, i) => {
      if (place.isHidden || after[i]!.isHidden) return;
      expect(Math.hypot(after[i]!.x - place.x, after[i]!.y - place.y)).toBeLessThan(9);
    });
  }
});
test('test_routine_when_there_is_a_climber_only_they_are_on_the_roof', () => {
  const at = createRoutine(VILLA, people, false);
  const climbers = new Set<string>();
  for (let t = 0; t < 640; t += 1) at(t).filter((p) => p.activity === 'roof').forEach((p) => climbers.add(p.key));
  expect([...climbers]).toEqual(['3']);
});
test('test_routine_when_motion_is_reduced_nobody_walks', () => {
  const at = createRoutine(VILLA, people, true);
  for (let t = 0; t < 320; t += 5) expect(at(t).some((p) => p.activity === 'walk')).toBe(false);
});
test.each([
  [{ width: 1440, height: 900, density: 1 }, { scale: 2, isWhole: true }],
  [{ width: 390, height: 844, density: 3 }, { scale: 2, isWhole: false }],
  [{ width: 844, height: 390, density: 3 }, { scale: 5 / 3, isWhole: false }],
])('test_fitView_when_screen_is_%j_fits', (screen, fit) =>
  expect(fitView(screen, 'auto')).toMatchObject(fit));
```

Also: one person, no people, and two climbers (the first one climbs) work; every spot can be reached from every other; in every round at least two of the first 12 routines play polo or volleyball together; `ballAt` is `null` with fewer than two players.

- [ ] **Step 2:** Run `npx vitest run --project shared`. Expected: FAIL.
- [ ] **Step 3: Implement.** Take paths, spots, speeds and the splash cycle from the prototype. Keep its 12 routines, without names, and add 8. People take routines in the order they are given.
- [ ] **Step 4:** Run the same command. Expected: PASS, in under 10 seconds.
- [ ] **Step 5: Commit** `feat(scenes): plan the day at the villa`

### Task 10: Drawing the villa

**Files:** Create `src/scenes/logo.ts`, and `ground.ts`, `buildings.ts`, `garden.ts`, `surroundings.ts`, `moving.ts`, `scene.ts` in `src/scenes/villa/`.

**Interfaces**
- Consumes: Tasks 8 and 9.
- Produces: `createVillaScene(input: { people: { key: string; look: Look }[]; tubSign: string | null; isStill: boolean }): VillaScene`, with `VillaScene = { placesAt(seconds): Place[]; draw(ctx: CanvasRenderingContext2D, view: View, seconds: number, focus: { me?: string; shouting?: string }): void }`. The cat is always a place with the key `cat`.

- [ ] **Step 1: Implement** from the prototype's drawing functions. The CLIPBOX towels go into `src/scenes/logo.ts` as `drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number): void`, 178 by 36 pixels, so the sign-in page can use them alone. Still things go on one canvas that is drawn once, and only moving things are drawn each time. The sign over the hot tub stays blank without `tubSign`.
- [ ] **Step 2: Look at it.** On a scratch page with the made-up characters, compare with the approved prototype at 1440 by 900, 390 by 844 and 844 by 390, over a full round. Check the volleyball hands, the pool steps in the middle, who is in front of whom, the sign, the climber and reduced motion.
- [ ] **Step 3: Measure.** Drawing one frame with 20 people takes under 8 ms (middle of 200) in Chromium with the processor slowed 4 times.
- [ ] **Step 4:** Run `npm run typecheck && npm run lint && npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(scenes): draw the villa`

### Task 11: The sign-in page and the villa

**Files:** Create `src/client/route.ts`, `src/client/Logo.tsx`, `src/client/villa/*`, `src/client/people/Portrait.tsx`. Modify `App.tsx`, `api.ts` (`PATCH`), `auth/JoinPage.tsx`, `SignInPage.tsx`, `messages.ts`, `styles.css`. Delete `auth/HelloPage.tsx`. Test: `src/client/route.test.ts`, `src/client/villa/sayings.test.ts`, `tests/e2e/villa.spec.ts`, `tests/e2e/login.spec.ts`.

**Interfaces (produces):**
- `type Route = 'villa' | 'join' | 'me' | 'friends'` for `/`, `/join`, `/me`, `/friends`. `useRoute(): [Route, (to: Route) => void]` with the back button working. Anything else is the villa. Without a session every page but `/join` shows the sign-in form.
- `<Logo />`, a canvas with the towels and the accessible name "ClipBox".
- `sayingsFor(place: Place, lines: string[]): string[]` and `activityLabel(activity: Activity): string`, such as "playing water polo".
- `<Portrait look={look} label={string} />`

What it does:
- **Signed out:** the CLIPBOX towels in the middle with all characters around them, on the app's blue sky with pixel clouds. Nothing from the villa. Tapping a character makes it ask "And you are...?" A name field opens, and any name leads to "Hi {typed name}! Prove it." with email and password. A small link "Skip the game" goes straight to the form, which also opens by itself when the characters cannot be loaded.
- **After signing in:** the tapped look is compared with the friend's own. The right one says "I made it!" in the villa. Another one says "Nice try, but you're not that one."
- **Opening an invitation:** the same crew with "Find yourself". Another character: "That's not who this link is for. If you can't find yourself, ask for your own link." The right one with another name: "Hmm, I know you by another name. It starts with {hint}." Both right: "There you are!" and the password form. A character with a starter look is shown at once with "Is that you, {name}?" and "That's not me".
- **Signed in:** the villa. A bubble every 3.2 seconds from somebody on screen. Tapping a character shows their name and a line. A line ending in `!!!` is shouted, in red for a `shouter`. A small arrow marks you. Buttons: "My character", and "Friends" for the owner. "Trips" comes with step 3 and is not shown yet.
- "See everything" and "Look closer", dragging or swiping on a phone, "Go to the house" and "Go to the pool". Tapping the hot tub shows its sign word in big letters if there is one.
- **Who's here:** a button opens a list with names and what each is doing.
- **Loading fails:** the villa without people, a message and "Try again".
- After every page change, the keyboard focus goes to the new page's heading.

- [ ] **Step 1: Write the failing tests:** unit tests for `route.ts` and `sayings.ts` (own lines come along with the activity's; the tub adds none of its own); browser tests: a visitor sees the logo and all characters, none of the made-up names is anywhere in the page or its answers, and no villa file was loaded; any name leads to the form without a word about being right; tapping another character is only mentioned after signing in; an invitation refuses another character and keeps working; characters can be tapped with the keyboard, and each has a label such as "Character 3"; joining lands in the villa with "My character"; the list names all characters, also those without an account; a failed load can be retried; no sideways page scrolling at 360 px.
- [ ] **Step 2:** Run `npx vitest run --project shared` and `npm run e2e`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** The villa and its pages load with `React.lazy` after signing in. The canvas draws from `requestAnimationFrame`, at most 12 times a second, and stops when the page is hidden. Characters are real buttons over the canvas.
- [ ] **Step 4:** Run both again. Expected: PASS.
- [ ] **Step 5: Look at it** at 360, 390 and 1440 px and with text at 200%.
- [ ] **Step 6: Commit** `feat(villa): open the villa after signing in`

### Task 12: My character

**Files:** Create `src/client/people/MyCharacterPage.tsx`, `CharacterForm.tsx`, `ChangePassword.tsx`. Modify `App.tsx`, `auth/PasswordFields.tsx`, `messages.ts`. Test: `tests/e2e/my-character.spec.ts`.

**Interfaces**
- Consumes: `GET` and `PATCH /api/me`, `POST /api/me/password`, `Portrait`, `PasswordFields`, `deriveKey`.
- Produces: `<CharacterForm person onSave />`, used again in Task 13.

What it does: the portrait, "Name or nickname", "My lines, one on each line" with the hint "End a line with !!! and your character shouts it.", "Save", "Change my password" and "Sign out". The password part asks for "Your password now", then the new one twice with "Suggest one", and afterwards says "Done. Your other devices are signed out." It includes the email as a hidden username, so password managers update the right entry.

- [ ] **Step 1: Write the failing browser tests:** a saved name shows in the villa and after a reload; a 25-character name says what is wrong and keeps the text; an Arabic name, 60 emoji and a 60-letter word stay inside a 360 px screen, in the form and in the bubble; a session that ends while typing leads to signing in and back to the same text; changing the password signs out a second browser and keeps this one; a wrong current password says so and keeps the new one typed.
- [ ] **Step 2:** Run `npm run e2e`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** A `signed-out` answer shows the sign-in form over the page without closing the page underneath. Names and lines use `dir="auto"`.
- [ ] **Step 4:** Run `npm run e2e && npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(people): add the my character page`

### Task 13: The Friends page

**Files:** Create `src/client/people/FriendsPage.tsx`, `FriendRow.tsx`, `InviteForm.tsx`, `NewLink.tsx`. Modify `App.tsx`, `messages.ts`, `README.md`. Test: `tests/e2e/friends.spec.ts`.

**Interfaces**
- Consumes: Task 5's addresses, `CharacterForm`, `Portrait`.

What it does:
- A list of all characters with portrait, name and state: "No account yet", "Has an open link", "Needs a new link" or "Joined", with the email if there is one.
- **"Invite"** on a character without an account asks for an email. The answer shows the link once, with "Copy link" and, on phones that have it, "Share". Below it: "Send this in a private chat. Whoever opens it first can take the account. It works once, for 24 hours."
- An email that already has an account moves it here: "Done. {name} is their character now." The owner takes their own character this way too.
- "New link", "Edit" and "Remove account" on a character with an account. "Remove account" asks "Remove {name}'s account? They can't sign in any more. The character stays." with "Remove" and "Keep". The owner's own row has only "Edit".
- "Add someone new" makes a character with a starter look. "Delete" on a character without an account asks first.
- Friends who open `/friends` see the villa.

- [ ] **Step 1: Write the failing browser tests:** inviting a character works, and the link opens as that character in a second browser; removing an account asks first, signs that friend out and leaves the character in the villa; "Keep" changes nothing; the owner moves to another character; a friend who opens `/friends` sees the villa; everything works with the keyboard alone.
- [ ] **Step 2:** Run `npm run e2e`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** The link stays in memory only, never in storage or the address bar.
- [ ] **Step 4:** Run `npm run e2e && npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(friends): add the friends page`

### Task 14: Review, then online

**Needs the developer:** their OK to release and to upload the real characters, and a look on their phones.

- [ ] **Step 1:** One fresh reviewer checks the whole branch, with the Review Focus above. Fix what matters test-first.
- [ ] **Step 2:** Run `npm run release`. Expected: a backup file, the migration, a new version. Existing accounts still sign in.
- [ ] **Step 3: Check the live site.** `GET /api/villa` without a cookie answers 401 and nothing else. While `npx wrangler tail --format json` records, ask for the villa 100 times as a made-up friend, then remove that friend. Expected: no failed request. Write the middle and highest computing time into the design.
- [ ] **Step 4:** With the developer's OK, run `npm run characters -- "../clipbox data/characters.json" --remote`. Then the developer connects their own account to their character on the Friends page, and anyone who joined before.
- [ ] **Step 5: Real phones.** The developer opens the villa on an iPhone and an Android phone, saves a line, changes their password, and invites a made-up friend and removes them again.
- [ ] **Step 6: Commit** `docs(app): record the villa's online check`

## Pull requests

1. Tasks 1 to 7: server, backup and character loading.
2. Tasks 8 to 10: the villa's drawing code.
3. Tasks 11 to 13: the pages.
4. Task 14: the online check.

## Not in this plan

Trips, the calendar and dates. Choosing clothes or hair on the website: a look comes from the private file, or is a starter look. Changing a friend's email: remove the account and invite the same character again. The drawing tool, although the villa's layout is already kept as data for it.
