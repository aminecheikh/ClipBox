import { env } from 'cloudflare:test';
import { expect, test } from 'vitest';
import { replacePassword } from '../../src/server/auth/password.store.ts';
import { call, join, KEY, OTHER_KEY, signIn, useLink, whoAmI } from './api.ts';
import { invite, MAYA, rows } from './helpers.ts';

const THIRD_KEY = 'ef'.repeat(32);
const MAYA_IS_IN = { person: { name: 'Maya' } };

const change = (cookie: string | null, key = KEY, newKey = OTHER_KEY) =>
  call('POST', '/me/password', { cookie, body: { key, newKey } });

test('test_changePassword_when_old_is_right_keeps_this_device_and_ends_others', async () => {
  const here = await join(MAYA);
  const elsewhere = await signIn(MAYA);
  expect((await change(here.cookie)).status).toBe(204);
  expect(await whoAmI(here.cookie)).toMatchObject(MAYA_IS_IN);
  expect(await whoAmI(elsewhere.cookie)).toEqual({ person: null });
  expect((await signIn(MAYA)).status).toBe(401);
  expect((await signIn(MAYA, OTHER_KEY)).status).toBe(200);
});

test('test_changePassword_when_done_leaves_other_people_alone', async () => {
  const maya = await join(MAYA);
  const noor = await join('noor@example.test');
  const token = await invite({ email: 'ola@example.test', name: 'Ola' });
  expect((await change(maya.cookie)).status).toBe(204);
  expect(await whoAmI(noor.cookie)).toMatchObject(MAYA_IS_IN);
  expect((await signIn('noor@example.test')).status).toBe(200);
  expect((await useLink(token)).status).toBe(200);
});

test('test_changePassword_when_old_is_wrong_changes_nothing_and_counts', async () => {
  const { cookie } = await join(MAYA);
  for (let i = 0; i < 5; i += 1) {
    const { status, data } = await change(cookie, OTHER_KEY);
    expect([status, data]).toEqual([401, { error: 'wrong-sign-in' }]);
  }
  const blocked = await change(cookie);
  expect([blocked.status, blocked.data]).toEqual([429, { error: 'wait', waitSeconds: 60 }]);
  expect(await whoAmI(cookie)).toMatchObject(MAYA_IS_IN);
});

test('test_changePassword_when_right_after_four_wrong_clears_the_count', async () => {
  const { cookie } = await join(MAYA);
  for (let i = 0; i < 4; i += 1) await change(cookie, OTHER_KEY);
  expect((await change(cookie)).status).toBe(204);
  expect(await rows('SELECT * FROM sign_in_attempts')).toEqual([]);
});

test('test_changePassword_when_signed_out_says_so', async () => {
  await join(MAYA);
  const { status, data } = await change(null);
  expect([status, data]).toEqual([401, { error: 'signed-out' }]);
  expect((await signIn(MAYA)).status).toBe(200);
});

test.each([[{ key: KEY }], [{ key: KEY, newKey: 'short' }], [{ key: KEY, newKey: KEY, id: 'x' }]])(
  'test_changePassword_when_given_%j_refuses',
  async (body) => {
    const { cookie } = await join(MAYA);
    const { status, data } = await call('POST', '/me/password', { cookie, body });
    expect([status, data]).toEqual([400, { error: 'bad-request' }]);
  },
);

test('test_changePassword_when_an_unused_link_is_open_ends_it', async () => {
  const { cookie } = await join(MAYA);
  const token = await invite();
  expect((await change(cookie)).status).toBe(204);
  expect((await useLink(token, THIRD_KEY)).status).toBe(410);
  expect((await signIn(MAYA, OTHER_KEY)).status).toBe(200);
});

test('test_changePassword_when_sent_twice_at_once_only_one_wins', async () => {
  const { cookie } = await join(MAYA);
  const answers = await Promise.all([
    change(cookie, KEY, OTHER_KEY),
    change(cookie, KEY, THIRD_KEY),
  ]);
  expect(answers.map(({ status }) => status).sort()).toEqual([204, 401]);
  const winner = answers[0].status === 204 ? OTHER_KEY : THIRD_KEY;
  expect((await signIn(MAYA, winner)).status).toBe(200);
});

test('test_changePassword_when_done_stores_neither_key', async () => {
  const { cookie } = await join(MAYA);
  await change(cookie);
  const stored = JSON.stringify([
    await rows('SELECT * FROM people'),
    await rows('SELECT * FROM links'),
    await rows('SELECT * FROM sessions'),
    await rows('SELECT * FROM sign_in_attempts'),
  ]);
  expect(stored).not.toContain(KEY);
  expect(stored).not.toContain(OTHER_KEY);
});

test('test_replacePassword_when_password_changed_meanwhile_changes_nothing', async () => {
  const { cookie } = await join(MAYA);
  const token = await invite();
  const [person] = await rows<{ id: string }>('SELECT id FROM people');
  const isReplaced = await replacePassword(env.DB, {
    personId: person?.id ?? '',
    sessionTokenHash: 'x',
    oldHash: 'not the current hash',
    salt: 's',
    keyHash: 'k',
  });
  expect(isReplaced).toBe(false);
  expect((await signIn(MAYA)).status).toBe(200);
  expect(await whoAmI(cookie)).toMatchObject(MAYA_IS_IN);
  expect((await useLink(token)).status).toBe(200);
});

test('test_changePassword_when_sent_again_after_a_lost_answer_says_it_worked', async () => {
  const { cookie } = await join(MAYA);
  expect((await change(cookie)).status).toBe(204);
  expect((await change(cookie)).status).toBe(204);
  expect((await signIn(MAYA, OTHER_KEY)).status).toBe(200);
  expect((await change(cookie, KEY, THIRD_KEY)).status).toBe(401);
});
