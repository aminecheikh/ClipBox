import { env } from 'cloudflare:test';
import { beforeEach, expect, test } from 'vitest';
import { sha256Hex } from '../../src/server/auth/secrets.ts';
import { starterLook } from '../../src/shared/look.ts';
import type { Friend } from '../../src/shared/schemas.ts';
import { call, join, OTHER_KEY, signIn, useLink, whoAmI } from './api.ts';
import { addCharacter, invite, MAYA, rows } from './helpers.ts';

const ID = '3f0c8a52-6c1d-4e7b-9a34-5b2d7c1e9f60';
const OTHER_ID = '9b7e1d04-2f5a-4c38-8d61-0a4c3e8b7f12';
const NOBODY_ID = 'c5a2f6e8-7b19-4d03-a8e4-6f1b9d2c0a75';
const OWNER = { email: 'owner@example.test', name: 'Ola', role: 'owner' } as const;
const NOOR = 'noor@example.test';
const ZOE = 'zoe@example.test';
const LOOK = starterLook('n');

let owner: string | null = null;

/** A request by the owner. */
const ask = (method: string, path: string, body?: unknown) =>
  call(method, `/friends${path}`, { cookie: owner, body });
const giveAccount = (id: string, email: string, from?: string) =>
  ask('POST', `/${id}/account`, { email, from });
const tokenOf = ({ data }: { data: unknown }) => (data as { token: string }).token;
const count = async (table: 'characters' | 'people' | 'links') =>
  (await rows<{ count: number }>(`SELECT count(*) AS count FROM ${table}`))[0]?.count;
const accountOf = async (id: string) =>
  (
    await rows<{ account: string | null }>(
      `SELECT people.email AS account FROM characters LEFT JOIN people ON people.id = person_id
     WHERE characters.id = '${id}'`,
    )
  )[0]?.account;
const friendsById = async () => {
  const { friends } = (await ask('GET', '')).data as { friends: Friend[] };
  return Object.fromEntries(friends.map((friend) => [friend.id, friend]));
};
const ownCharacter = async () =>
  ((await call('GET', '/me', { cookie: owner })).data as { id: string }).id;
/** Every account has exactly one character. */
const expectOneCharacterEach = async () =>
  expect(
    await rows(
      `SELECT email FROM people
       WHERE (SELECT count(*) FROM characters WHERE person_id = people.id) <> 1`,
    ),
  ).toEqual([]);

beforeEach(async () => {
  owner = (await useLink(await invite(OWNER))).cookie;
  await addCharacter(ID, 'Noor', LOOK);
});

test('test_friends_when_asked_by_a_friend_or_visitor_refuses_everything', async () => {
  const { cookie } = await join(MAYA);
  const requests = [
    ['GET', ''],
    ['POST', ''],
    ['PATCH', `/${ID}`],
    ['DELETE', `/${ID}`],
    ['POST', `/${ID}/account`],
    ['POST', `/${ID}/link`],
    ['DELETE', `/${ID}/account`],
  ] as const;
  for (const [method, path] of requests) {
    const friend = await call(method, `/friends${path}`, { cookie });
    expect([friend.status, friend.data]).toEqual([403, { error: 'forbidden' }]);
    const visitor = await call(method, `/friends${path}`);
    expect([visitor.status, visitor.data]).toEqual([401, { error: 'signed-out' }]);
  }
  expect(await count('characters')).toBe(3);
});

test('test_friends_when_owner_loses_the_role_refuses_at_once', async () => {
  await env.DB.prepare(`UPDATE people SET role = 'friend'`).run();
  expect((await ask('GET', '')).status).toBe(403);
});

test('test_friends_when_owner_asks_lists_everybody_with_their_state', async () => {
  await addCharacter(OTHER_ID, 'Zoë');
  const zoe = await giveAccount(OTHER_ID, ZOE);
  const own = await ownCharacter();
  expect(await friendsById()).toEqual({
    [ID]: { id: ID, name: 'Noor', look: LOOK, lines: [], account: null },
    [OTHER_ID]: {
      id: OTHER_ID,
      name: 'Zoë',
      look: starterLook(OTHER_ID),
      lines: [],
      account: { email: ZOE, role: 'friend', state: 'link-open' },
    },
    [own]: {
      id: own,
      name: 'Ola',
      look: starterLook(own),
      lines: [],
      account: { email: OWNER.email, role: 'owner', state: 'joined' },
    },
  });
  await env.DB.prepare('UPDATE links SET expires_at = 1').run();
  expect((await friendsById())[OTHER_ID]?.account?.state).toBe('no-link');
  await useLink(tokenOf(await ask('POST', `/${OTHER_ID}/link`)));
  expect((await friendsById())[OTHER_ID]?.account?.state).toBe('joined');
  await ask('POST', `/${OTHER_ID}/link`);
  expect((await friendsById())[OTHER_ID]?.account?.state).toBe('joined');
  expect(JSON.stringify(await friendsById())).not.toMatch(/salt|hash|person/i);
  expect(JSON.stringify(await friendsById())).not.toContain(tokenOf(zoe));
});

test('test_addFriend_when_name_is_good_makes_a_character_without_an_account', async () => {
  const { status, data } = await ask('POST', '', { name: '  مايا ' });
  expect(status).toBe(201);
  const { id } = data as { id: string };
  expect((await friendsById())[id]).toEqual({
    id,
    name: 'مايا',
    lines: [],
    look: starterLook(id),
    account: null,
  });
});

test.each([[{}], [{ name: ' ' }], [{ name: 'x'.repeat(25) }], [{ name: 'Maya', role: 'owner' }]])(
  'test_addFriend_when_given_%j_refuses',
  async (body) => {
    expect((await ask('POST', '', body)).data).toEqual({ error: 'bad-request' });
    expect(await count('characters')).toBe(2);
  },
);

test('test_addFriend_when_two_ask_for_the_last_place_only_one_gets_it', async () => {
  for (let i = 0; i < 17; i += 1) await addCharacter(`c${i}`, 'Kai');
  const answers = await Promise.all([
    ask('POST', '', { name: 'Mei' }),
    ask('POST', '', { name: 'Luz' }),
  ]);
  expect(answers.map(({ status }) => status).sort()).toEqual([201, 409]);
  const late = await ask('POST', '', { name: 'Teo' });
  expect([late.status, late.data]).toEqual([409, { error: 'full' }]);
  expect(await count('characters')).toBe(20);
});

test('test_editFriend_when_connected_changes_character_and_account_name', async () => {
  const noor = await useLink(tokenOf(await giveAccount(ID, NOOR)));
  const profile = { name: 'Captain', lines: ['ahoy'] };
  const { status, data } = await ask('PATCH', `/${ID}`, profile);
  expect([status, data]).toEqual([200, { id: ID, look: LOOK, ...profile }]);
  expect(await whoAmI(noor.cookie)).toMatchObject({ person: { name: 'Captain' } });
  expect(await whoAmI(owner)).toMatchObject({ person: { name: 'Ola' } });
});

test('test_editFriend_when_it_has_no_account_works_too', async () => {
  expect((await ask('PATCH', `/${ID}`, { name: 'Nour', lines: [] })).status).toBe(200);
  expect((await ask('PATCH', `/${ID}`, { name: 'Nour', lines: [], look: LOOK })).status).toBe(400);
  expect((await friendsById())[ID]).toMatchObject({ name: 'Nour', account: null });
});

test('test_deleteFriend_when_it_has_an_account_refuses', async () => {
  await giveAccount(ID, NOOR);
  const refused = await ask('DELETE', `/${ID}`);
  expect([refused.status, refused.data]).toEqual([409, { error: 'has-account' }]);
  expect(await accountOf(ID)).toBe(NOOR);
  await ask('DELETE', `/${ID}/account`);
  expect((await ask('DELETE', `/${ID}`)).status).toBe(204);
  expect(await count('characters')).toBe(1);
});

test('test_giveAccount_when_email_is_new_returns_a_link_to_that_character', async () => {
  const given = await giveAccount(ID, ' NOOR@example.test');
  expect(given.status).toBe(201);
  const noor = await useLink(tokenOf(given));
  expect(noor.data).toEqual({ person: { name: 'Noor', role: 'friend' } });
  expect((await call('GET', '/me', { cookie: noor.cookie })).data).toMatchObject({
    id: ID,
    email: NOOR,
    look: LOOK,
  });
});

test('test_giveAccount_when_done_stores_only_the_hash_of_the_token', async () => {
  const token = tokenOf(await giveAccount(ID, NOOR));
  const links = await rows<{ token_hash: string }>('SELECT * FROM links WHERE used_at IS NULL');
  expect(links.map((link) => link.token_hash)).toEqual([await sha256Hex(token)]);
  expect(JSON.stringify(links)).not.toContain(token);
});

test('test_giveAccount_when_email_is_known_moves_the_account', async () => {
  const moved = await giveAccount(ID, OWNER.email, await ownCharacter());
  expect([moved.status, moved.data]).toEqual([200, { token: null }]);
  expect((await call('GET', '/me', { cookie: owner })).data).toMatchObject({
    id: ID,
    name: 'Noor',
    role: 'owner',
  });
  expect(await whoAmI(owner)).toEqual({ person: { name: 'Noor', role: 'owner' } });
  expect(await count('characters')).toBe(1);
});

test('test_giveAccount_when_email_is_known_first_says_what_would_be_lost', async () => {
  const own = await ownCharacter();
  await ask('PATCH', `/${own}`, { name: 'Ola', lines: ['my towel'] });
  const known = { id: own, name: 'Ola', lines: ['my towel'], hasOwnLook: false };
  for (const from of [undefined, OTHER_ID]) {
    const { status, data } = await giveAccount(ID, OWNER.email, from);
    expect([status, data]).toEqual([200, { known }]);
  }
  expect([await accountOf(ID), await accountOf(own)]).toEqual([null, OWNER.email]);
  expect((await friendsById())[own]).toMatchObject({ name: 'Ola', lines: ['my towel'] });
});

test('test_giveAccount_when_the_known_one_has_a_look_says_it_would_stay', async () => {
  await addCharacter(OTHER_ID, 'Zoë', starterLook('z'));
  await giveAccount(ID, NOOR);
  expect((await giveAccount(OTHER_ID, NOOR)).data).toEqual({
    known: { id: ID, name: 'Noor', lines: [], hasOwnLook: true },
  });
  expect([await accountOf(ID), await accountOf(OTHER_ID)]).toEqual([NOOR, null]);
});

test('test_giveAccount_when_the_old_character_has_a_look_it_stays_and_waits', async () => {
  await addCharacter(OTHER_ID, 'Zoë', starterLook('z'));
  await giveAccount(ID, NOOR);
  expect((await giveAccount(OTHER_ID, NOOR, ID)).data).toEqual({ token: null });
  expect([await accountOf(ID), await accountOf(OTHER_ID)]).toEqual([null, NOOR]);
  expect((await friendsById())[ID]).toMatchObject({ name: 'Noor', account: null });
});

test('test_giveAccount_when_character_is_taken_changes_nothing', async () => {
  await giveAccount(ID, NOOR);
  for (const email of [ZOE, NOOR, OWNER.email]) {
    const { status, data } = await giveAccount(ID, email);
    expect([status, data]).toEqual([409, { error: 'has-account' }]);
  }
  expect(await accountOf(ID)).toBe(NOOR);
  expect([await count('characters'), await count('people')]).toEqual([2, 2]);
  await expectOneCharacterEach();
});

test('test_giveAccount_when_two_emails_arrive_at_once_only_one_gets_it', async () => {
  const answers = await Promise.all([giveAccount(ID, NOOR), giveAccount(ID, ZOE)]);
  expect(answers.map(({ status }) => status).sort()).toEqual([201, 409]);
  expect(await accountOf(ID)).toBe(answers[0].status === 201 ? NOOR : ZOE);
  expect(await count('people')).toBe(2);
  await expectOneCharacterEach();
});

test('test_giveAccount_when_one_email_goes_to_two_characters_at_once_gets_one', async () => {
  await addCharacter(OTHER_ID, 'Zoë', starterLook('z'));
  await Promise.all([giveAccount(ID, NOOR), giveAccount(OTHER_ID, NOOR)]);
  expect([await accountOf(ID), await accountOf(OTHER_ID)].sort()).toEqual([NOOR, null].sort());
  await expectOneCharacterEach();
});

test('test_giveAccount_when_account_is_removed_at_once_leaves_nobody_without_a_character', async () => {
  await addCharacter(OTHER_ID, 'Zoë', starterLook('z'));
  await giveAccount(ID, NOOR);
  await Promise.all([giveAccount(OTHER_ID, NOOR, ID), ask('DELETE', `/${ID}/account`)]);
  expect(await count('characters')).toBe(3);
  await expectOneCharacterEach();
});

test('test_giveAccount_when_email_is_wrong_refuses', async () => {
  const { status, data } = await giveAccount(ID, 'noor@example');
  expect([status, data]).toEqual([400, { error: 'bad-request' }]);
  expect(await count('people')).toBe(1);
});

test('test_newLink_when_made_replaces_the_old_one_and_ends_the_wait', async () => {
  const old = tokenOf(await giveAccount(ID, NOOR));
  for (let i = 0; i < 5; i += 1) await signIn(NOOR);
  expect((await signIn(NOOR)).status).toBe(429);
  const made = await ask('POST', `/${ID}/link`);
  expect(made.status).toBe(201);
  expect((await useLink(old)).status).toBe(410);
  expect((await useLink(tokenOf(made), OTHER_KEY)).status).toBe(200);
  expect((await signIn(NOOR, OTHER_KEY)).status).toBe(200);
});

test('test_newLink_when_made_does_not_sign_anybody_out', async () => {
  const noor = await useLink(tokenOf(await giveAccount(ID, NOOR)));
  await ask('POST', `/${ID}/link`);
  expect(await whoAmI(noor.cookie)).toMatchObject({ person: { name: 'Noor' } });
  expect((await signIn(NOOR)).status).toBe(200);
});

test('test_newLink_when_there_is_no_account_says_not_found', async () => {
  const { status, data } = await ask('POST', `/${ID}/link`);
  expect([status, data]).toEqual([404, { error: 'not-found' }]);
});

test('test_removeAccount_when_signed_in_elsewhere_ends_it_and_keeps_the_character', async () => {
  const noor = await useLink(tokenOf(await giveAccount(ID, NOOR)));
  const token = tokenOf(await ask('POST', `/${ID}/link`));
  expect((await ask('DELETE', `/${ID}/account`)).status).toBe(204);
  expect(await whoAmI(noor.cookie)).toEqual({ person: null });
  expect((await signIn(NOOR)).status).toBe(401);
  expect((await useLink(token)).status).toBe(410);
  expect(await rows(`SELECT name, person_id FROM characters WHERE id = '${ID}'`)).toEqual([
    { name: 'Noor', person_id: null },
  ]);
  expect((await ask('DELETE', `/${ID}/account`)).status).toBe(204);
});

test('test_owner_when_target_is_an_owner_cannot_remove_or_link', async () => {
  const own = await ownCharacter();
  for (const [method, path] of [
    ['DELETE', 'account'],
    ['POST', 'link'],
  ] as const) {
    const { status, data } = await ask(method, `/${own}/${path}`);
    expect([status, data]).toEqual([403, { error: 'forbidden' }]);
  }
  expect(await whoAmI(owner)).toMatchObject({ person: { role: 'owner' } });
  expect(await rows('SELECT * FROM links WHERE used_at IS NULL')).toEqual([]);
});

test.each([
  ['PATCH', '', { name: 'Kai', lines: [] }],
  ['DELETE', '', {}],
  ['POST', '/account', { email: ZOE }],
  ['POST', '/link', {}],
  ['DELETE', '/account', {}],
])('test_friends_when_%s_%s_has_a_wrong_id_refuses', async (method, path, body) => {
  const unknown = await ask(method, `/${NOBODY_ID}${path}`, body);
  expect([unknown.status, unknown.data]).toEqual([404, { error: 'not-found' }]);
  const broken = await ask(method, `/not-an-id${path}`, body);
  expect([broken.status, broken.data]).toEqual([400, { error: 'bad-request' }]);
  expect([await count('characters'), await count('people')]).toEqual([2, 1]);
});
