import { env } from 'cloudflare:test';
import { expect, test } from 'vitest';
import { lookSchema, starterLook, type Look } from '../../src/shared/look.ts';
import type { CrewMember } from '../../src/shared/schemas.ts';
import { call, join, KEY, signIn, whoAmI } from './api.ts';
import { addCharacter, invite, MAYA, rows } from './helpers.ts';

const ID = '3f0c8a52-6c1d-4e7b-9a34-5b2d7c1e9f60';
const OTHER_ID = '9b7e1d04-2f5a-4c38-8d61-0a4c3e8b7f12';
const NOOR = 'noor@example.test';
const LOOK = starterLook('n');
const EXPIRED = [410, { error: 'link-expired' }];
const SECRETS = /noor|zoë|maya|ola|example|towel|bubbles|"id"/i;

const look = (token: string) => call('POST', '/links/look', { body: { token } });
const claim = (token: string, characterId: string, name: string) =>
  call('POST', '/links/claim', { body: { token, characterId, name } });
const use = (token: string, characterId: string) =>
  call('POST', '/links/use', { body: { token, key: KEY, characterId } });
const crewOf = ({ data }: { data: unknown }) => (data as { crew: CrewMember[] }).crew;

async function addNoorAndZoe(name = 'Noor') {
  await addCharacter(ID, name, LOOK);
  await addCharacter(OTHER_ID, 'Zoë', starterLook('z'));
  await env.DB.batch([
    env.DB.prepare(`UPDATE characters SET lines = '["who took my towel"]'`),
    env.DB.prepare(`INSERT INTO scene_words VALUES ('tub', 'BUBBLES')`),
  ]);
}

/** The owner connects Noor's character to an email. */
async function inviteNoor(name?: string): Promise<string> {
  await addNoorAndZoe(name);
  const owner = await join('owner@example.test');
  await env.DB.prepare(`UPDATE people SET role = 'owner'`).run();
  const { data } = await call('POST', `/friends/${ID}/account`, {
    cookie: owner.cookie,
    body: { email: NOOR },
  });
  return (data as { token: string }).token;
}

test('test_crew_when_visitor_asks_reveals_only_looks', async () => {
  await addNoorAndZoe();
  await join(MAYA);
  const { status, data } = await call('GET', '/crew');
  const anyLook = expect.any(Object) as Look;
  expect([status, data]).toEqual([200, { looks: [anyLook, anyLook, anyLook] }]);
  const { looks } = data as { looks: Look[] };
  expect(looks).toContainEqual(LOOK);
  expect(looks.every((one) => lookSchema.safeParse(one).success)).toBe(true);
  expect(JSON.stringify(data)).not.toMatch(SECRETS);
});

test('test_crew_when_nobody_is_there_yet_is_empty', async () => {
  expect((await call('GET', '/crew')).data).toEqual({ looks: [] });
});

test('test_crew_when_asked_often_changes_the_order', async () => {
  for (let i = 0; i < 6; i += 1) await addCharacter(`c${i}`, 'Kai', starterLook(`${i}`));
  const orders = new Set<string>();
  for (let i = 0; i < 30; i += 1) orders.add(JSON.stringify((await call('GET', '/crew')).data));
  expect(orders.size).toBeGreaterThan(5);
});

test('test_look_when_opened_three_times_shows_the_crew_without_names', async () => {
  const token = await inviteNoor();
  const orders = new Set<string>();
  for (let i = 0; i < 30; i += 1) {
    const looked = await look(token);
    expect(looked.status).toBe(200);
    expect(crewOf(looked)).toHaveLength(3);
    expect(crewOf(looked)).toContainEqual({ id: ID, look: LOOK });
    expect(crewOf(looked).every((one) => Object.keys(one).sort().join() === 'id,look')).toBe(true);
    expect(JSON.stringify(looked.data).replaceAll('"id"', '')).not.toMatch(SECRETS);
    orders.add(JSON.stringify(looked.data));
  }
  expect(orders.size).toBeGreaterThan(1);
  expect((await use(token, ID)).status).toBe(200);
});

test('test_look_when_the_look_is_a_starter_one_says_who_is_invited', async () => {
  const token = await invite();
  const [maya] = await rows<{ id: string }>('SELECT id FROM characters');
  const { status, data } = await look(token);
  const id = maya?.id ?? '';
  expect([status, data]).toEqual([
    200,
    { invited: { characterId: id, name: 'Maya', email: MAYA, look: starterLook(id) } },
  ]);
});

test('test_claim_when_character_is_someone_else_keeps_name_and_link_secret', async () => {
  const token = await inviteNoor();
  for (const name of ['Noor', 'Zoë']) {
    const wrong = await claim(token, OTHER_ID, name);
    expect([wrong.status, wrong.data]).toEqual([409, { error: 'not-you' }]);
  }
  const used = await use(token, OTHER_ID);
  expect([used.status, used.data]).toEqual([409, { error: 'not-you' }]);
  expect(used.cookie).toBeNull();
  expect((await signIn(NOOR)).status).toBe(401);
  const right = await claim(token, ID, ' noor ');
  expect([right.status, right.data]).toEqual([
    200,
    { invited: { characterId: ID, name: 'Noor', email: NOOR, look: LOOK } },
  ]);
  const joined = await use(token, ID);
  expect(await whoAmI(joined.cookie)).toEqual({ person: { name: 'Noor', role: 'friend' } });
});

test.each([
  ['Noor', 'Nora', 'N'],
  ['زينب', 'Zeynep', 'ز'],
  ['👩‍🚀 Ada', 'Ada', '👩‍🚀'],
  ['Noor', '', 'N'],
])('test_claim_when_name_is_%s_and_%s_is_typed_gives_a_hint', async (name, typed, hint) => {
  const token = await inviteNoor(name);
  const { status, data } = await claim(token, ID, typed);
  expect([status, data]).toEqual([409, { error: 'other-name', hint }]);
  expect((await use(token, ID)).status).toBe(200);
});

test('test_claim_when_accents_are_missing_accepts', async () => {
  const token = await inviteNoor('Łucía Lou');
  expect((await claim(token, ID, 'lucia')).data).toMatchObject({ invited: { name: 'Łucía Lou' } });
});

test('test_links_when_token_is_worn_out_answer_the_same_everywhere', async () => {
  const token = await inviteNoor();
  await use(token, ID);
  for (const worn of [token, 'x'.repeat(43)]) {
    const answers = [
      await look(worn),
      await claim(worn, ID, 'Noor'),
      await claim(worn, OTHER_ID, 'Noor'),
      await use(worn, ID),
      await use(worn, OTHER_ID),
    ];
    for (const { status, data } of answers) expect([status, data]).toEqual(EXPIRED);
  }
});

test.each([
  ['/links/claim', { characterId: ID }],
  ['/links/claim', { characterId: 'not-an-id', name: 'Noor' }],
  ['/links/claim', { characterId: ID, name: 'x'.repeat(201) }],
  ['/links/use', { key: KEY }],
  ['/links/use', { key: KEY, characterId: 'not-an-id' }],
])('test_links_when_%s_gets_%j_refuses', async (path, body) => {
  const token = await inviteNoor();
  const { status, data } = await call('POST', path, { body: { token, ...body } });
  expect([status, data]).toEqual([400, { error: 'bad-request' }]);
});

test('test_crew_when_somebody_has_a_habit_keeps_it_private', async () => {
  const token = await inviteNoor();
  const dressed = JSON.stringify({ ...LOOK, habit: 'shouter' });
  await env.DB.prepare('UPDATE characters SET look = ? WHERE id = ?').bind(dressed, ID).run();
  const visitor = (await call('GET', '/crew')).data as { looks: Look[] };
  expect(visitor.looks).toContainEqual(LOOK);
  expect(crewOf(await look(token))).toContainEqual({ id: ID, look: LOOK });
  const answers = [visitor, (await look(token)).data, (await claim(token, OTHER_ID, 'Noor')).data];
  expect(JSON.stringify(answers)).not.toMatch(/habit|shouter/);
});
