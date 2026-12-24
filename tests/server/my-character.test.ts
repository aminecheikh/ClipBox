import { expect, test } from 'vitest';
import { starterLook, type Look } from '../../src/shared/look.ts';
import { call, join, whoAmI } from './api.ts';
import { MAYA, rows } from './helpers.ts';

const NOOR = 'noor@example.test';
const OTHER_ID = '9b7e1d04-2f5a-4c38-8d61-0a4c3e8b7f12';
const idOf = async (cookie: string | null) =>
  ((await call('GET', '/me', { cookie })).data as { id: string }).id;
const everything = async () => [
  await rows('SELECT * FROM characters'),
  await rows('SELECT * FROM people'),
];

test('test_me_when_signed_in_returns_my_character_and_email', async () => {
  const { cookie } = await join(MAYA);
  const { status, data } = await call('GET', '/me', { cookie });
  expect(status).toBe(200);
  expect(data).toEqual({
    id: expect.any(String) as string,
    name: 'Maya',
    lines: [],
    look: expect.any(Object) as Look,
    email: MAYA,
    role: 'friend',
  });
});

test('test_saveMe_when_valid_changes_only_me', async () => {
  const maya = await join(MAYA);
  const noor = await join(NOOR);
  const saved = await call('PATCH', '/me', {
    cookie: maya.cookie,
    body: { id: await idOf(maya.cookie), name: 'Captain', lines: ['ahoy'] },
  });
  expect([saved.status, saved.data]).toMatchObject([
    200,
    { name: 'Captain', lines: ['ahoy'], email: MAYA, role: 'friend' },
  ]);
  expect((await call('GET', '/me', { cookie: maya.cookie })).data).toEqual(saved.data);
  expect(await whoAmI(maya.cookie)).toMatchObject({ person: { name: 'Captain' } });
  expect(await whoAmI(noor.cookie)).toMatchObject({ person: { name: 'Maya' } });
  expect(await rows(`SELECT count(*) AS count FROM characters WHERE name = 'Captain'`)).toEqual([
    { count: 1 },
  ]);
});

test.each([
  [{ name: 'Captain', lines: [], role: 'owner' }],
  [{ name: 'Captain', lines: [], look: starterLook('a') }],
  [{ name: 'Captain', lines: [], id: 'c1' }],
  [{ name: 'Captain' }],
  [{ name: 'Captain', lines: [], id: undefined }],
  [{ name: 'x'.repeat(25), lines: [] }],
])('test_saveMe_when_given_%j_refuses_and_changes_nothing', async (body) => {
  const { cookie } = await join(MAYA);
  const before = await everything();
  const { status, data } = await call('PATCH', '/me', {
    cookie,
    body: { id: await idOf(cookie), ...body },
  });
  expect([status, data]).toEqual([400, { error: 'bad-request' }]);
  expect(await everything()).toEqual(before);
});

test('test_saveMe_when_signed_out_changes_nothing', async () => {
  await join(MAYA);
  const before = await everything();
  const body = { id: OTHER_ID, name: 'Captain', lines: [] };
  const { status, data } = await call('PATCH', '/me', { body });
  expect([status, data]).toEqual([401, { error: 'signed-out' }]);
  expect(await everything()).toEqual(before);
});

test('test_saveMe_when_text_has_quotes_stores_it_as_typed', async () => {
  const { cookie } = await join(MAYA);
  const profile = { name: `سلام'); --`, lines: [`"'; ?1 \\ 🦆`] };
  const body = { id: await idOf(cookie), ...profile };
  expect((await call('PATCH', '/me', { cookie, body })).data).toMatchObject(profile);
});

test('test_saveMe_when_the_page_shows_another_character_changes_nothing', async () => {
  const maya = await join(MAYA);
  const noor = await join(NOOR);
  const before = await everything();
  const { status, data } = await call('PATCH', '/me', {
    cookie: noor.cookie,
    body: { id: await idOf(maya.cookie), name: 'Captain', lines: ['ahoy'] },
  });
  expect([status, data]).toEqual([409, { error: 'other-character' }]);
  expect(await everything()).toEqual(before);
});
