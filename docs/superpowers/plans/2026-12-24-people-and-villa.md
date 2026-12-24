# People and the Villa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The first screen is the living villa with everyone's character. Friends change their own name, lines and password, and the owner invites and removes people on the website.

**Architecture:** The server adds profiles, a villa address and an owner-only friends address to the existing Worker and D1 database. The villa is plain canvas code in `src/scenes/`: pure functions decide who is where at a given moment, and separate code draws it. React pages put buttons, speech bubbles and forms on top.

**Tech Stack:** As in step 1 (TypeScript 6, React 19, Vite 8, Hono 5, Zod 4, Workers, D1, Vitest 5, Playwright), plus `@fontsource/jersey-15` 5.3.1 (OFL-1.1) for the pixel font.

**Spec:** `docs/superpowers/specs/2026-12-24-clipbox-app-design.md`. This plan covers step 2 of its "Order of work".

## Global Constraints

- The repo is public. No friend's name, email, joke or likeness in code, tests, commits or pull requests. The words on the hot tub sign, what someone shouts, and who climbs the roof are data in the database, never code.
- The approved prototype is in the developer's private folder. Redraw its scenery and movement as clean modules. Leave behind its list of people, everything written for one person, the hot tub's sayings, the sign letters and every name check. Do not copy the file into the repo.
- Visitors get looks only, in a random order. No names, lines, sign words, emails or ids.
- The villa shows people who have picked a password. At most 20 people have accounts.
- A name has 1 to 24 characters. A person has at most 8 lines of at most 60 characters. Names and lines may be in any script.
- Everything from step 1 stays true: password rules, links, sessions, prepared statements only in `store` files, exact versions, functions under 50 lines, `now: number` where time matters.
- 10 ms of computing per request. The villa address uses one database call.
- The scene redraws at most 12 times a second and stops while the tab is hidden.
- Reduced motion: nobody walks, bobs, drifts or splashes.
- Tap targets are at least 40 px, text fields use at least 16 px text, nothing but the villa itself scrolls sideways at 360 px.
- iPhones from iOS 15.4.
- Test names follow `test_<what>_<when>_<expected>`. Run `/verify` before each commit with code.

## Review Focus

1. A visitor's answer from the server contains something that identifies a friend: it never does, whatever the database holds (Task 3).
2. Two tabs or a slow phone save an old password change after a reset: the newer password stays (Task 4).
3. The owner's stolen session is used to lock the owner out: no link can be made for an owner, and the old password is needed for a new one (Tasks 4 and 5).
4. A name or line is Arabic, an emoji, or one word of 60 letters: it shows in full, inside the screen, on a phone (Task 11).
5. A session ends while somebody types their lines: the text is still there after signing in again (Task 11).

## Files

| File | Responsibility |
|------|----------------|
| `migrations/0002_characters.sql` | Look, lines and scene words |
| `src/shared/look.ts`, `profile.ts` | What a look, a name and a line may be, and the starter look |
| `src/server/people/store.ts`, `routes.ts` | Profiles: the villa's people, my character, the friends list |
| `src/server/people/words.store.ts` | Scene words |
| `src/server/auth/password.store.ts` | Replacing a password |
| `src/server/auth/links.store.ts` | Adds making a link |
| `src/scenes/pixels.ts` | Rectangles, discs, shades, repeatable randomness |
| `src/scenes/characters/` | `parts.ts` (look and pose to rectangles), `sprites.ts` (canvases), `cat.ts` |
| `src/scenes/villa/layout.ts` | Paths, spots and routines, as data |
| `src/scenes/villa/routes.ts`, `routine.ts`, `games.ts`, `view.ts` | Who is where, the ball, how the scene fits a screen |
| `src/scenes/villa/ground.ts`, `buildings.ts`, `garden.ts`, `surroundings.ts`, `moving.ts`, `scene.ts` | Drawing |
| `src/client/route.ts` | Which page is open |
| `src/client/villa/` | `VillaPage`, `VillaCanvas`, `Bubble`, `WhoIsHere`, `sayings.ts` |
| `src/client/people/` | `MyCharacterPage`, `CharacterForm`, `ChangePassword`, `FriendsPage`, `Portrait` |
| `scripts/backup.ts`, `looks-sql.ts`, `looks.ts`, `made-up-people.json` | Backup, loading characters, made-up people |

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

### Task 3: The villa's people and my character

**Files:** Create `migrations/0002_characters.sql`, `src/server/people/words.store.ts`, `src/server/people/routes.ts`. Modify `people/store.ts`, `auth/routes.ts`, `server/index.ts`, `shared/schemas.ts`, `client/auth/messages.ts`. Test: `tests/server/villa.test.ts`, `tests/server/my-character.test.ts`.

**Interfaces**
- Consumes: `Look`, `starterLook`, `profileInput` (Task 2), `requireSession`.
- Produces:
  - `GET /api/villa` → `Villa = { me: { id: string; role: Person['role'] } | null; people: VillaPerson[]; words: { tub: string | null } }`, where `VillaPerson = { look: Look; id?: string; name?: string; lines?: string[] }`. The last three are present only when signed in.
  - `GET /api/me` → `{ name, email, role, look, lines }`. `PATCH /api/me` with `profileInput` → the same shape.
  - `POST /api/links/look` also returns `look`.
  - `saveProfile(db, id: string, profile: { name: string; lines: string[] }): Promise<boolean>`
  - `ErrorCode` gains `'signed-out'` (401 from `requireSession`, which returned `'forbidden'` before) and `'full'` (409).

- [ ] **Step 1: Write the migration**

```sql
ALTER TABLE people ADD COLUMN look TEXT;
ALTER TABLE people ADD COLUMN lines TEXT NOT NULL DEFAULT '[]';
CREATE TABLE scene_words (
  place TEXT PRIMARY KEY,
  words TEXT NOT NULL
) STRICT;
```

- [ ] **Step 2: Write the failing tests**

```ts
test('test_villa_when_visitor_looks_reveals_only_looks', async () => {
  await join(MAYA); // helper from step 1, name Maya
  await env.DB.batch([
    env.DB.prepare(`UPDATE people SET lines = '["Noor owes me a towel"]'`),
    env.DB.prepare(`INSERT INTO scene_words VALUES ('tub', 'BUBBLES')`),
  ]);
  const { data } = await call('GET', '/villa');
  expect(data).toEqual({ me: null, people: [{ look: expect.any(Object) }], words: { tub: null } });
  expect(JSON.stringify(data)).not.toMatch(/maya|noor|bubbles|example/i);
});
test('test_villa_when_signed_in_returns_names_lines_and_words', async () => {
  const { cookie } = await join(MAYA);
  const { data } = await call('GET', '/villa', { cookie });
  const id = expect.any(String) as string;
  expect(data).toEqual({ me: { id, role: 'friend' }, words: { tub: null },
    people: [{ id, name: 'Maya', lines: [], look: expect.any(Object) }] });
});
test('test_villa_when_friend_has_not_joined_leaves_them_out', async () => {
  await invite({ email: 'noor@example.test', name: 'Noor' });
  expect((await call('GET', '/villa')).data).toMatchObject({ people: [] });
});
test('test_saveMe_when_valid_changes_only_me', async () => {
  const maya = await join(MAYA);
  await join('noor@example.test');
  const saved = await call('PATCH', '/me', { cookie: maya.cookie, body: { name: 'Captain', lines: ['ahoy'] } });
  expect([saved.status, saved.data]).toMatchObject([200, { name: 'Captain', lines: ['ahoy'], email: MAYA }]);
  expect(await rows(`SELECT count(*) AS count FROM people WHERE name = 'Captain'`)).toEqual([{ count: 1 }]);
});
```

Also: `/me` without a session gives 401 `signed-out`; an unknown field such as `role` or `look` gives 400 and changes nothing; the visitors' order differs between 30 requests with 5 people of different looks; a person whose `look` is `NULL` gets `starterLook(id)`.

- [ ] **Step 3:** Run `npx vitest run --project server`. Expected: the new tests FAIL.
- [ ] **Step 4: Implement.** One statement reads people with a password, a second reads the words, sent as one batch. Shuffle visitors' people with `crypto.getRandomValues`. Build the visitor's answer from the look alone, instead of removing fields from the full one.
- [ ] **Step 5:** Run `npm run types && npm test`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(people): serve the villa and my character`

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

**Files:** Modify `people/store.ts`, `people/routes.ts`, `auth/links.store.ts`, `auth/routes.ts`, `shared/schemas.ts`, `scripts/invite-sql.ts`. Test: `tests/server/friends.test.ts`.

**Interfaces (produces):**
- `requireOwner: MiddlewareHandler<SignedInApp>`, 403 `forbidden` for friends. It reads the role from the database on every request.
- `GET /api/friends` → `{ friends: Friend[] }`, `Friend = { id, name, email, role, look, lines, state: 'joined' | 'link-open' | 'no-link' }`, by name. Someone who joined stays `joined` while a new link is open.
- `POST /api/friends` with `{ name, email }` → 201 `{ id, token }`. A known email gives 409 `known`. The 21st account gives 409 `full`.
- `POST /api/friends/:id/link` → 201 `{ token }`. Older links stop working, a running wait ends.
- `PATCH /api/friends/:id` with `profileInput` → 200. `DELETE /api/friends/:id` → 204.
- `makeLink(db, person: { id; email }, now: number): Promise<string>`. `ErrorCode` gains `'known'`.

- [ ] **Step 1: Write the failing tests**

```ts
const OWNER = { email: 'owner@example.test', name: 'Ola', role: 'owner' } as const;
const joinOwner = async () => useLink(await invite(OWNER));

test('test_friends_when_asked_by_a_friend_or_visitor_refuses_everything', async () => {
  const { cookie } = await join(MAYA);
  const [maya] = await rows<{ id: string }>('SELECT id FROM people');
  const requests = [['GET', '/friends'], ['POST', '/friends'], ['POST', `/friends/${maya!.id}/link`],
    ['PATCH', `/friends/${maya!.id}`], ['DELETE', `/friends/${maya!.id}`]] as const;
  for (const [method, path] of requests) {
    expect((await call(method, path, { cookie })).data).toEqual({ error: 'forbidden' });
    expect((await call(method, path)).data).toEqual({ error: 'signed-out' });
  }
  expect(await rows('SELECT count(*) AS count FROM people')).toEqual([{ count: 1 }]);
});
test('test_addFriend_when_new_returns_a_working_link', async () => {
  const { cookie } = await joinOwner();
  const added = await call('POST', '/friends', { cookie, body: { name: 'Maya', email: ' MAYA@example.test' } });
  expect(added.status).toBe(201);
  expect((await useLink((added.data as { token: string }).token)).data).toEqual({ person: { name: 'Maya', role: 'friend' } });
});
test('test_removeFriend_when_signed_in_elsewhere_ends_everything', async () => {
  const owner = await joinOwner();
  const maya = await join(MAYA);
  const [row] = await rows<{ id: string }>(`SELECT id FROM people WHERE role = 'friend'`);
  expect((await call('DELETE', `/friends/${row!.id}`, { cookie: owner.cookie })).status).toBe(204);
  expect(await whoAmI(maya.cookie)).toEqual({ person: null });
  expect((await signIn(MAYA)).status).toBe(401);
  const left = `SELECT (SELECT count(*) FROM people) AS people, (SELECT count(*) FROM links) AS links,
    (SELECT count(*) FROM sessions) AS sessions`;
  expect(await rows(left)).toEqual([{ people: 1, links: 1, sessions: 1 }]); // only the owner's
});
test('test_owner_when_target_is_an_owner_cannot_remove_or_link', async () => {
  const { cookie } = await joinOwner();
  const [row] = await rows<{ id: string }>('SELECT id FROM people');
  expect((await call('DELETE', `/friends/${row!.id}`, { cookie })).status).toBe(403);
  expect((await call('POST', `/friends/${row!.id}/link`, { cookie })).status).toBe(403);
  expect(await whoAmI(cookie)).toMatchObject({ person: { role: 'owner' } });
});
```

Also: a known email answers `known` and leaves its link, name and password alone; the 21st person answers `full`, also when two are added at once; an unknown id gives 404, an id that is not a UUID 400; the token's plain text is not in the database; `state` for each of the three cases.

- [ ] **Step 2:** Run `npx vitest run --project server`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** The insert itself checks the count and the email, so two at once cannot both pass. An owner who loses the password uses the terminal command, as today. `scripts/invite-sql.ts` keeps working for that and for the first owner.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(people): let the owner add, link and remove friends`

### Task 6: Loading the real characters

**Files:** Create `scripts/looks-sql.ts`, `scripts/looks.ts`, `scripts/made-up-people.json`. Modify `package.json`, `CLAUDE.md`, `README.md`, `tests/e2e/invite.ts`. Test: `tests/server/looks.test.ts`.

**Interfaces (produces):**
- File format: `{ people: [{ email, isApproved: boolean, look: Look, lines: string[] }], words: { tub?: string } }`. `words.tub` is at most 10 letters from A to Z.
- `buildLooks(file: unknown): { statements: string[]; approved: number; waiting: number }`. Throws a message naming the entry number and field, never an email.
- `npm run looks -- <file>` for the local database, with `--remote` for the real one.

The developer's file lives in `../clipbox data/characters.json`, outside the repo and apart from the photos.

- [ ] **Step 1: Write the failing tests:** an approved person gets their look; a person with `isApproved: false` is counted and gets nothing; lines are set only while the person has none, so nobody's own text is overwritten; an email nobody has changes nothing; a quote or `;` inside a line is stored as typed; a look that breaks `lookSchema` stops everything before any statement; `made-up-people.json` is valid and has 13 people at `example.test`.
- [ ] **Step 2:** Run `npx vitest run --project server tests/server/looks.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Share `sqlText` with `invite-sql.ts`. The command prints counts only. Extend the SQL exception in `CLAUDE.md` to both `scripts/*-sql.ts` files. The browser tests load the made-up people, one of them a climber and one a shouter.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(people): load characters from a private file`

### Task 7: Drawing characters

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
- [ ] **Step 5:** Draw all poses of the made-up people on a scratch page at 6 times the size and look at them next to the prototype. Expected: the same drawing style, no stray pixels.
- [ ] **Step 6: Commit** `feat(scenes): draw characters from their look`

### Task 8: Who is where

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

### Task 9: Drawing the villa

**Files:** Create `ground.ts`, `buildings.ts`, `garden.ts`, `surroundings.ts`, `moving.ts`, `scene.ts` in `src/scenes/villa/`.

**Interfaces**
- Consumes: Tasks 7 and 8.
- Produces: `createVillaScene(input: { people: { key: string; look: Look }[]; tubSign: string | null; isStill: boolean }): VillaScene`, with `VillaScene = { placesAt(seconds): Place[]; draw(ctx: CanvasRenderingContext2D, view: View, seconds: number, focus: { me?: string; shouting?: string }): void }`. The cat is always a place with the key `cat`.

- [ ] **Step 1: Implement** from the prototype's drawing functions. Still things go on one canvas that is drawn once, and only moving things are drawn each time. The sign over the hot tub stays blank without `tubSign`.
- [ ] **Step 2: Look at it.** On a scratch page with the made-up people, compare with the approved prototype at 1440 by 900, 390 by 844 and 844 by 390, over a full round. Check the volleyball hands, the pool steps in the middle, who is in front of whom, the sign, the climber and reduced motion.
- [ ] **Step 3: Measure.** Drawing one frame with 20 people takes under 8 ms (middle of 200) in Chromium with the processor slowed 4 times.
- [ ] **Step 4:** Run `npm run typecheck && npm run lint && npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(scenes): draw the villa`

### Task 10: The first screen

**Files:** Create `src/client/route.ts`, `src/client/villa/*`, `src/client/people/Portrait.tsx`. Modify `App.tsx`, `api.ts` (`PATCH`), `auth/JoinPage.tsx`, `SignInPage.tsx`, `messages.ts`, `styles.css`. Delete `auth/HelloPage.tsx`. Test: `src/client/route.test.ts`, `src/client/villa/sayings.test.ts`, `tests/e2e/villa.spec.ts`, `tests/e2e/login.spec.ts`.

**Interfaces (produces):**
- `type Route = 'villa' | 'sign-in' | 'join' | 'me' | 'friends'` for `/`, `/sign-in`, `/join`, `/me`, `/friends`. `useRoute(): [Route, (to: Route) => void]` with the back button working. Anything else shows the villa.
- `sayingsFor(place: Place, lines: string[]): string[]` and `activityLabel(activity: Activity): string`, such as "playing water polo".
- `<Portrait look={look} label={string} />`

What it does:
- **Visitor:** the villa, "Come in", and a hidden text "9 friends are at the villa". No bubbles. Tapping anyone opens the sign-in page.
- **Signed in:** a bubble every 3.2 seconds from somebody on screen. Tapping a person shows their name and a line. A line ending in `!!!` is shouted, in red for a `shouter`. A small arrow marks you. Buttons: "My character", and "Friends" for the owner. "Trips" comes with step 3 and is not shown yet.
- **Everyone:** "See everything" and "Look closer", dragging or swiping on a phone, "Go to the house" and "Go to the pool". Tapping the hot tub shows its sign word in big letters if there is one.
- **Who is here:** a "Who's here" button opens a list with names and what each is doing.
- **Joining:** the page shows the friend's character. "That's not me" explains: "This link is for {name}. Please don't use it, and ask for your own."
- **Loading fails:** the villa without people, a message and "Try again".
- After every page change, the keyboard focus goes to the new page's heading.

- [ ] **Step 1: Write the failing tests:** unit tests for `route.ts` and `sayings.ts` (own lines come along with the activity's; the tub adds none of its own); browser tests: a visitor sees "Come in" and none of the made-up names anywhere in the page; joining lands in the villa with "My character"; the list names everyone; "That's not me" leaves the link usable; the back button closes the sign-in page; a failed load can be retried; no sideways page scrolling at 360 px.
- [ ] **Step 2:** Run `npx vitest run --project shared` and `npm run e2e`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** The canvas draws from `requestAnimationFrame`, at most 12 times a second, and stops when the page is hidden. People are real buttons over the canvas.
- [ ] **Step 4:** Run both again. Expected: PASS.
- [ ] **Step 5: Look at it** at 360, 390 and 1440 px and with text at 200%.
- [ ] **Step 6: Commit** `feat(villa): open the app at the villa`

### Task 11: My character

**Files:** Create `src/client/people/MyCharacterPage.tsx`, `CharacterForm.tsx`, `ChangePassword.tsx`. Modify `App.tsx`, `auth/PasswordFields.tsx`, `messages.ts`. Test: `tests/e2e/my-character.spec.ts`.

**Interfaces**
- Consumes: `GET` and `PATCH /api/me`, `POST /api/me/password`, `Portrait`, `PasswordFields`, `deriveKey`.
- Produces: `<CharacterForm person onSave />`, used again in Task 12.

What it does: the portrait, "Name or nickname", "My lines, one on each line" with the hint "End a line with !!! and your character shouts it.", "Save", "Change my password" and "Sign out". The password part asks for "Your password now", then the new one twice with "Suggest one", and afterwards says "Done. Your other devices are signed out." It includes the email as a hidden username, so password managers update the right entry.

- [ ] **Step 1: Write the failing browser tests:** a saved name shows in the villa and after a reload; a 25-character name says what is wrong and keeps the text; an Arabic name, 60 emoji and a 60-letter word stay inside a 360 px screen, in the form and in the bubble; a session that ends while typing leads to signing in and back to the same text; changing the password signs out a second browser and keeps this one; a wrong current password says so and keeps the new one typed.
- [ ] **Step 2:** Run `npm run e2e`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** A `signed-out` answer shows the sign-in form over the page without closing the page underneath. Names and lines use `dir="auto"`.
- [ ] **Step 4:** Run `npm run e2e && npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(people): add the my character page`

### Task 12: The Friends page

**Files:** Create `src/client/people/FriendsPage.tsx`, `FriendRow.tsx`, `AddFriend.tsx`, `NewLink.tsx`. Modify `App.tsx`, `messages.ts`, `README.md`. Test: `tests/e2e/friends.spec.ts`.

**Interfaces**
- Consumes: Task 5's addresses, `CharacterForm`, `Portrait`.

What it does:
- A list with portrait, name, email and state: "At the villa", "Has an open link" or "Needs a link".
- "Add a friend" asks for a name and an email. The answer shows the link once, with "Copy link" and, on phones that have it, "Share". Below it: "Send this in a private chat. Whoever opens it first can take the account. It works once, for 24 hours."
- "New link", "Edit" and "Remove" for each friend. "Remove" asks "Remove {name}? Their character and account will be gone for good." with "Remove" and "Keep". The owner's own row has only "Edit".
- Friends and visitors who open `/friends` see the villa.

- [ ] **Step 1: Write the failing browser tests:** the owner adds a friend, and the link works in a second browser; removing asks first, and that friend's next visit shows the sign-in page; "Keep" changes nothing; a known email says "They're already here. Use New link."; a friend who opens `/friends` sees the villa; everything works with the keyboard alone.
- [ ] **Step 2:** Run `npm run e2e`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** The link stays in memory only, never in storage or the address bar.
- [ ] **Step 4:** Run `npm run e2e && npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(people): add the friends page`

### Task 13: Review, then online

**Needs the developer:** their OK to release, the emails and approvals in `../clipbox data/characters.json`, and a look on their phones.

- [ ] **Step 1:** One fresh reviewer checks the whole branch, with the Review Focus above. Fix what matters test-first.
- [ ] **Step 2:** Run `npm run release`. Expected: a backup file, the migration, a new version. Existing accounts still sign in.
- [ ] **Step 3: Check the live site.** `GET /api/villa` without a cookie has looks only. While `npx wrangler tail --format json` records, open the villa 100 times. Expected: no failed request. Write the middle and highest computing time into the design.
- [ ] **Step 4:** With the developer's OK, run `npm run looks -- "../clipbox data/characters.json" --remote`. Only people marked as approved get their real character. Everyone else has a starter character.
- [ ] **Step 5: Real phones.** The developer opens the villa on an iPhone and an Android phone, saves a line, changes their password, and adds and removes a made-up friend on the Friends page.
- [ ] **Step 6: Commit** `docs(app): record the villa's online check`

## Pull requests

1. Tasks 1 to 6: server, backup and character loading.
2. Tasks 7 to 9: the villa's drawing code.
3. Tasks 10 to 12: the pages.
4. Task 13: the online check.

## Not in this plan

Trips, the calendar and dates. Choosing clothes or hair on the website: a look comes from the private file, or is a starter look. Changing a friend's email: remove them and add them again. The drawing tool, although the villa's layout is already kept as data for it.
